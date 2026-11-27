import {useCallback,useEffect,useRef,useState} from 'react';
import {BackHandler,KeyboardAvoidingView,Linking,Platform,Pressable,ScrollView,StyleSheet,Text,View,type ScrollViewInstance} from 'react-native';
import {File,Paths} from 'expo-file-system';
import Ionicons from '@expo/vector-icons/Ionicons';

import {AccountApi,AccountApiError,type AccountBasics,type AccountSnapshot,type CheckIn} from './account-api';
import {COUNTRIES} from './countries';
import {layout,typography,type Theme} from './theme';
import {Action,ActionMenu,Card,Copy,ListRow,StatusBanner,ui} from './components/native-ui';
import {useSkeleton} from './components/motion';
import {RowsSkeleton} from './components/Skeletons';
import {GoogleButton} from './components/GoogleButton';
import {TextField} from './components/TextField';
import {type AuthProvider} from './auth-form';
import {useFeedback} from './feedback';
import {LOCALES,t,useLocale,type Appearance,type Locale} from './i18n';
type Section='menu'|'basics'|'privacy'|'terms'|'checkins';
type Danger='reset'|'history'|'delete';
type Picker='country'|'language';
const appearanceOptions:readonly Appearance[]=['system','light','dark'];
const LANGUAGES=['English','Spanish','French','German','Portuguese','Italian','Dutch','Hindi','Arabic','Chinese','Japanese','Korean','Turkish','Polish','Swedish','Indonesian','Vietnamese','Thai','Russian','Ukrainian'];
const LANGUAGE_NAMES:Record<string,string>={en:'English',es:'Spanish',fr:'French',de:'German',pt:'Portuguese',it:'Italian',nl:'Dutch',hi:'Hindi',ar:'Arabic',zh:'Chinese',ja:'Japanese',ko:'Korean',tr:'Turkish',pl:'Polish',sv:'Swedish',id:'Indonesian',vi:'Vietnamese',th:'Thai',ru:'Russian',uk:'Ukrainian'};
const clean=(value:string|null)=>value?.trim()||null;
function languageName(value:string|null){
 if(!value)return null;
 const key=value.trim().toLowerCase();
 return LANGUAGE_NAMES[key]??value.trim();
}
function normalized(value:AccountBasics):AccountBasics{
 return {full_name:clean(value.full_name),country:clean(value.country),language:languageName(value.language),occupation:clean(value.occupation)};
}
const sameBasics=(a:AccountBasics,b:AccountBasics)=>JSON.stringify(normalized(a))===JSON.stringify(normalized(b));
const emptyBasics:AccountBasics={full_name:null,country:null,language:null,occupation:null};
const dangerCopy:Record<Danger,{title:string;body:string;confirm:string;keyword:string}>={
 reset:{title:'Forget patterns?',body:'Nudge will stop using older learning.',confirm:'Forget patterns',keyword:'FORGET'},
 history:{title:'Delete history?',body:'Decisions, options and reflections are removed.',confirm:'Delete history',keyword:'DELETE HISTORY'},
 delete:{title:'Delete account?',body:'Your account and saved data are removed.',confirm:'Delete account',keyword:'DELETE'},
};
export interface AccountToolsProps{theme:Theme;api:AccountApi;onSignOut:()=>Promise<void>;onReauthenticate?:()=>Promise<void>;provider?:AuthProvider;onReauthenticateWithPassword?:(password:string)=>Promise<void>;onDataChanged?:()=>Promise<void>|void;onTermsAccepted?:()=>Promise<void>|void;onDecision?:(id:string)=>void;onExit?:()=>void;onPrivacyPage?:()=>void;onExitPage?:()=>void;onHeader?:(header:{title:string;back:()=>void}|null)=>void;checksDue?:number;onChecksChanged?:(count:number)=>void;appearance:Appearance;onAppearance:(appearance:Appearance)=>void;locale:Locale;onLocale:(locale:Locale)=>void}
/** Owns its own scroll and pinned footer so Edit profile can keep Save on screen. */
export function AccountTools({theme,api,onSignOut,onReauthenticate,provider='other',onReauthenticateWithPassword,onDataChanged,onTermsAccepted,onDecision,onExit,onPrivacyPage,onExitPage,onHeader,checksDue=0,onChecksChanged,appearance,onAppearance,locale,onLocale}:AccountToolsProps){
 useLocale();
 const feedback=useFeedback();
 const [section,setSection]=useState<Section>('menu'),[data,setData]=useState<AccountSnapshot|null>(null),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[uncertain,setUncertain]=useState(false),[reauth,setReauth]=useState(false),[openingGoogle,setOpeningGoogle]=useState(false),[reauthPassword,setReauthPassword]=useState(''),[reauthBusy,setReauthBusy]=useState(false);
 const [basics,setBasics]=useState<AccountBasics>(emptyBasics),[savedBasics,setSavedBasics]=useState<AccountBasics>(emptyBasics);
 const [danger,setDanger]=useState<Danger|null>(null),[confirmation,setConfirmation]=useState(''),[eligible,setEligible]=useState(false),[accepted,setAccepted]=useState(false);
 const [checkins,setCheckins]=useState<CheckIn[]>([]),[checksLoaded,setChecksLoaded]=useState(false);
 const [signOutOpen,setSignOutOpen]=useState(false),[discardOpen,setDiscardOpen]=useState(false),[picker,setPicker]=useState<Picker|null>(null),[pickerQuery,setPickerQuery]=useState('');
 const [appearanceOpen,setAppearanceOpen]=useState(false),[appLanguageOpen,setAppLanguageOpen]=useState(false);
 const mounted=useRef(true),locked=useRef(false),version=useRef(0),googleLock=useRef(false),reauthLock=useRef(false),scroll=useRef<ScrollViewInstance>(null),fieldY=useRef<Record<string,number>>({});
 const disabled=busy||loading||uncertain;
 const dirty=!sameBasics(basics,savedBasics);
 const displayCountry=basics.country??'';
 const displayLanguage=languageName(basics.language)??'';
 const allOptions=picker==='country'?COUNTRIES:picker==='language'?LANGUAGES:[];
 const query=pickerQuery.trim().toLowerCase();
 const pickerOptions=query?allOptions.filter(option=>option.toLowerCase().includes(query)):allOptions;
 const pickerCurrent=picker==='country'?displayCountry:displayLanguage;
 const sortedChecks=[...checkins].sort((a,b)=>(a.read_at?1:0)-(b.read_at?1:0)||b.created_at.localeCompare(a.created_at));
 const requestBack=useCallback(()=>{
  if(section==='basics'&&dirty){setDiscardOpen(true);return;}
  setSection('menu');setDanger(null);
 },[section,dirty]);
 useEffect(()=>{mounted.current=true;try{const old=new File(Paths.cache,'nudge-export.json');if(old.exists)old.delete();}catch{/* Clear a legacy private export on the next app launch. */}void reload();return()=>{mounted.current=false;version.current++;};},[api]);
 useEffect(()=>{const listener=BackHandler.addEventListener('hardwareBackPress',()=>{
  if(busy)return true;
  if(danger){setDanger(null);setConfirmation('');return true;}
  if(section!=='menu'){requestBack();return true;}
  if(onExit){onExit();return true;}
  return false;
 });return()=>listener.remove();},[busy,danger,section,onExit,requestBack]);
 // The shell draws the back arrow, so it needs this section's title and the way back to the menu.
 useEffect(()=>{
  if(!onHeader)return;
  onHeader(section==='menu'?null:{title:section==='basics'?'Edit profile':section==='privacy'?'Privacy & data':section==='terms'?'Terms':'Check-ins',back:requestBack});
 },[section,onHeader,requestBack]);
 function report(reason:unknown){if(!mounted.current)return;setError(reason instanceof AccountApiError?reason.message:'Could not finish this account step. Reload before trying again.');setReauth(reason instanceof AccountApiError&&reason.code==='reauthenticate');}
 async function load(){
  const epoch=++version.current,result=await api.profile();
  if(!mounted.current||epoch!==version.current)return null;
  setData(result);
  const next={full_name:result.profile.full_name,country:result.profile.country,language:result.profile.language,occupation:result.profile.occupation};
  setBasics(next);setSavedBasics(next);
  return result;
 }
 async function reload(){if(locked.current)return;locked.current=true;setLoading(true);setError('');setNotice('');try{await load();if(mounted.current){setUncertain(false);setDanger(null);setConfirmation('');setReauth(false);setSignOutOpen(false);setDiscardOpen(false);setPicker(null);}}catch(reason){report(reason);}finally{locked.current=false;if(mounted.current)setLoading(false);}}
 async function mutate(run:()=>Promise<unknown>,message:string,options:{privacy?:boolean;deleted?:boolean;terms?:boolean}={}){
  if(locked.current||disabled)return;locked.current=true;setBusy(true);setError('');setNotice('');setReauth(false);
  try{
   await run();if(!mounted.current)return;
   if(options.deleted){setNotice('Account deleted.');await onSignOut();return;}
   setDanger(null);setConfirmation('');setNotice(message);
   // The write succeeded. Never present a failed refresh as a failed write.
   try{if(options.privacy)await onDataChanged?.();if(options.terms)await onTermsAccepted?.();await load();}catch{if(mounted.current){setUncertain(true);setNotice(message+' Reload to see the latest account.');}}
  }catch(reason){if(mounted.current){report(reason);if(!(reason instanceof AccountApiError)||reason.status===0||reason.status>=500)setUncertain(true);}}
  finally{locked.current=false;if(mounted.current)setBusy(false);}
 }
 async function loadChecks(){
  if(locked.current)return;locked.current=true;setBusy(true);setError('');setSection('checkins');
  try{const result=await api.checkins();if(mounted.current){setCheckins(result.checkins);setChecksLoaded(true);onChecksChanged?.(result.checkins.filter(check=>!check.read_at).length);}}catch(reason){report(reason);}finally{locked.current=false;if(mounted.current)setBusy(false);}
 }
 async function dismiss(id:string|'all'){
  if(locked.current||disabled)return;locked.current=true;setBusy(true);setError('');
  try{
   await api.dismiss(id);
   if(mounted.current){
    const next=checkins.map(row=>id==='all'||row.id===id?{...row,read_at:row.read_at??new Date().toISOString()}:row);
    setCheckins(next);onChecksChanged?.(next.filter(row=>!row.read_at).length);
   }
  }
  catch(reason){report(reason);if(mounted.current)setNotice('Refresh check-ins to confirm their status.');}finally{locked.current=false;if(mounted.current)setBusy(false);}
 }
 async function openPolicy(path:string){try{await Linking.openURL('https://projectnudge.vercel.app'+path);}catch{if(mounted.current)setError('Could not open your browser. Try again.');}}
 async function reconnectGoogle(){
  if(googleLock.current||!onReauthenticate)return;
  googleLock.current=true;setOpeningGoogle(true);
  try{await onReauthenticate();}catch(reason){report(reason);}
  finally{googleLock.current=false;if(mounted.current)setOpeningGoogle(false);}
 }
 async function reconnectEmail(){
  if(reauthLock.current||!onReauthenticateWithPassword||!reauthPassword)return;
  reauthLock.current=true;setReauthBusy(true);
  try{await onReauthenticateWithPassword(reauthPassword);if(mounted.current){setReauthPassword('');await reload();}}
  catch(reason){if(mounted.current){setError(reason instanceof Error?reason.message:'Could not confirm your password. Try again.');setReauth(true);}}
  finally{reauthLock.current=false;if(mounted.current)setReauthBusy(false);}
 }
 function chooseDanger(next:Danger){setDanger(next);setConfirmation('');setError('');}
 function openPicker(kind:Picker){setPickerQuery('');setPicker(kind);}
 function chooseCountry(value:string){setBasics(current=>({...current,country:value}));setPicker(null);}
 function chooseLanguage(value:string){setBasics(current=>({...current,language:value}));setPicker(null);}
 function saveBasics(){if(disabled||!dirty)return;void mutate(()=>api.basics(normalized(basics)),'Profile saved.');}
 function discardChanges(){setBasics(savedBasics);setDiscardOpen(false);setSection('menu');}
 async function confirmSignOut(){setSignOutOpen(false);try{await onSignOut();}catch(reason){report(reason);}}
 function scrollToField(key:string){
  const y=fieldY.current[key];
  if(y===undefined)return;
  setTimeout(()=>scroll.current?.scrollTo({y:Math.max(0,y-12),animated:true}),180);
 }
 const showSettings=useSkeleton(loading),showChecks=useSkeleton(busy&&!checksLoaded);
 return <View style={styles.shell}>
  <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':'height'} style={styles.shell}>
   <ScrollView ref={scroll} style={styles.shell} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
    <View style={styles.content}>
     {showSettings&&<RowsSkeleton theme={theme} count={8}/>}
     {!!notice&&<StatusBanner theme={theme}>{notice}</StatusBanner>}
     {!!error&&<Card theme={theme}><StatusBanner theme={theme} tone="danger">{error}</StatusBanner>
      {reauth&&provider==='email'&&onReauthenticateWithPassword?<View style={ui.smallStack}>
       <Copy theme={theme} kind="caption">Confirm your password to continue with this account.</Copy>
       <TextField label="Password" value={reauthPassword} onChange={setReauthPassword} theme={theme} secure disabled={busy||reauthBusy} autoComplete="password" textContentType="password" placeholder="Your password" returnKeyType="done" onSubmitEditing={()=>void reconnectEmail()}/>
       <Action primary label="Confirm and continue" theme={theme} busy={reauthBusy} disabled={busy||reauthBusy||!reauthPassword} onPress={()=>void reconnectEmail()}/>
      </View>:reauth&&onReauthenticate?<GoogleButton label={t('account.googleAgain')} disabled={busy} busy={openingGoogle} onPress={()=>void reconnectGoogle()}/>:null}
      <Action label="Reload account" theme={theme} disabled={busy} onPress={()=>void reload()}/></Card>}
     {uncertain&&!error&&<Action label="Reload account before continuing" theme={theme} disabled={busy} onPress={()=>void reload()}/>}
     {section==='menu'&&!showSettings&&<>
      <Copy theme={theme} kind="caption">{t('account.profile')}</Copy>
      <Card theme={theme} style={styles.rowCard}>
       <ListRow compact icon="person-circle-outline" label={t('account.editProfile')} description={t('account.editProfileDesc')} theme={theme} disabled={disabled} onPress={()=>setSection('basics')}/>
      </Card>
      <Copy theme={theme} kind="caption">{t('account.app')}</Copy>
      <Card theme={theme} style={styles.rowCard}>
       <ListRow compact divider icon="contrast-outline" label={t('account.appearance')} value={t(`appearance.${appearance}`)} theme={theme} disabled={disabled} onPress={()=>setAppearanceOpen(true)}/>
       <ListRow compact divider icon="language-outline" label={t('account.language')} value={LOCALES.find(option=>option.id===locale)?.native} theme={theme} disabled={disabled} onPress={()=>setAppLanguageOpen(true)}/>
       <ListRow compact divider icon="volume-high-outline" label={t('account.sounds')} theme={theme} disabled={disabled} toggle={{value:feedback.preferences.sound,onChange:value=>void feedback.setPreference('sound',value)}}/>
       <ListRow compact icon="notifications-outline" label={t('account.checkins')} value={checksDue>0?t('account.due',{count:checksDue}):t('account.noneDue')} dot={checksDue>0?'due':undefined} theme={theme} disabled={disabled} onPress={()=>void loadChecks()}/>
      </Card>
      <Copy theme={theme} kind="caption">{t('account.privacy')}</Copy>
      <Card theme={theme} style={styles.rowCard}>
       <ListRow compact divider icon="shield-checkmark-outline" label={t('account.privacyData')} theme={theme} disabled={disabled} onPress={()=>setSection('privacy')}/>
       <ListRow compact divider icon="document-text-outline" label={t('account.policy')} theme={theme} disabled={disabled} onPress={onPrivacyPage??(()=>void openPolicy('/privacy'))}/>
       <ListRow compact icon="reader-outline" label={t('account.terms')} status={data&&data.profile.terms_version!==data.policyVersion?{tone:'pending',text:t('account.review')}:undefined} theme={theme} disabled={disabled} onPress={()=>setSection('terms')}/>
      </Card>
      <Copy theme={theme} kind="caption">{t('account.session')}</Copy>
      <Card theme={theme} style={styles.rowCard}>
       <ListRow compact divider icon="log-out-outline" label={t('account.signOut')} theme={theme} disabled={disabled} onPress={()=>setSignOutOpen(true)}/>
       <ListRow compact icon="exit-outline" label={t('account.leave')} tone="danger" theme={theme} disabled={disabled||!onExitPage} onPress={()=>onExitPage?.()}/>
      </Card>
      {!!feedback.error&&<Copy theme={theme} live>{feedback.error}</Copy>}
     </>}
     {section==='basics'&&data&&!showSettings&&<Card theme={theme} style={styles.formCard}>
      <View onLayout={event=>{fieldY.current.name=event.nativeEvent.layout.y;}}>
       <TextField label="Name" value={basics.full_name??''} onChange={value=>setBasics(current=>({...current,full_name:value}))} maxLength={80} placeholder="Your name" disabled={disabled} theme={theme} onFocus={()=>scrollToField('name')} returnKeyType="next"/>
      </View>
      <View onLayout={event=>{fieldY.current.country=event.nativeEvent.layout.y;}}>
       <ListRow compact icon="globe-outline" label="Country" value={displayCountry||'Not set'} theme={theme} disabled={disabled} onPress={()=>openPicker('country')}/>
      </View>
      <View onLayout={event=>{fieldY.current.language=event.nativeEvent.layout.y;}}>
       <ListRow compact icon="language-outline" label="Language" value={displayLanguage||'Not set'} theme={theme} disabled={disabled} onPress={()=>openPicker('language')}/>
      </View>
      <View onLayout={event=>{fieldY.current.occupation=event.nativeEvent.layout.y;}}>
       <TextField label="Occupation" value={basics.occupation??''} onChange={value=>setBasics(current=>({...current,occupation:value}))} maxLength={80} placeholder="What you spend your days on" disabled={disabled} theme={theme} onFocus={()=>scrollToField('occupation')} returnKeyType="done"/>
      </View>
     </Card>}
     {section==='privacy'&&data&&<>
      {(data.aiAvailable||data.profile.ai_enabled)&&<Card theme={theme} style={styles.formCard}>
       <Copy theme={theme} kind="title">AI assistance</Copy>
       <Copy theme={theme} kind="muted">AI can process questions, notes and decision summaries.</Copy>
       {data.profile.terms_version!==data.policyVersion&&<Action label="Review terms" theme={theme} disabled={disabled} onPress={()=>setSection('terms')}/>}
       <Action label={data.profile.ai_enabled?'Turn off AI':'Turn on AI'} theme={theme} disabled={disabled||!data.profile.ai_enabled&&(!data.aiAvailable||data.profile.terms_version!==data.policyVersion)} selected={data.profile.ai_enabled} onPress={()=>void mutate(()=>api.ai(!data.profile.ai_enabled),data.profile.ai_enabled?'AI assistance turned off. Saved comparison settings and explanations were cleared.':'AI assistance turned on.',{privacy:true})}/>
      </Card>}
      <Action label="Privacy policy" hint="Opens in your browser" theme={theme} onPress={()=>void openPolicy('/privacy')}/>
      <Card theme={theme} style={styles.rowCard}>
       <ListRow compact divider icon="refresh-outline" label="Forget learned patterns" theme={theme} disabled={disabled} onPress={()=>chooseDanger('reset')}/>
       <ListRow compact divider icon="trash-outline" label="Delete decision history" theme={theme} disabled={disabled} onPress={()=>chooseDanger('history')}/>
       <ListRow compact icon="person-remove-outline" label="Delete account" tone="danger" theme={theme} disabled={disabled} onPress={()=>chooseDanger('delete')}/>
      </Card>
     </>}
     {section==='terms'&&data&&<Card theme={theme} style={styles.formCard}>
      <Copy theme={theme} kind="title">Your agreement</Copy>
      <Copy theme={theme} kind="muted">You must be {data.minimumAge}+ and accept the Terms to use Nudge.</Copy>
      <Action label="Read Terms" hint="Opens in your browser" theme={theme} onPress={()=>void openPolicy('/terms')}/>
      <Action label="Read Privacy policy" hint="Opens in your browser" theme={theme} onPress={()=>void openPolicy('/privacy')}/>
      <Action label={`Age ${data.minimumAge}+`} theme={theme} selected={eligible} disabled={disabled} onPress={()=>setEligible(!eligible)}/>
      <Action label="Accept terms" theme={theme} selected={accepted} disabled={disabled} onPress={()=>setAccepted(!accepted)}/>
      <Action label="Save agreement" theme={theme} primary disabled={disabled||!eligible||!accepted} onPress={()=>void mutate(()=>api.terms(data.policyVersion,true,true),'Your agreement is saved.',{terms:true})}/>
     </Card>}
     {section==='checkins'&&<View style={ui.smallStack}>
      {showChecks&&<RowsSkeleton theme={theme} count={4}/>}
      {checksLoaded&&!showChecks&&!checkins.length&&<Card theme={theme}><Copy theme={theme} kind="muted">No check-ins yet.</Copy><Action label="Refresh" theme={theme} disabled={busy} onPress={()=>void loadChecks()}/></Card>}
      {!showChecks&&!!checkins.length&&<Card theme={theme} style={styles.rowCard}>
       {sortedChecks.map((check,index)=><ListRow key={check.id} compact divider={index<sortedChecks.length-1} icon={check.read_at?'checkmark-circle-outline':'notifications-outline'} label={check.title} value={check.read_at?'Done':'Due'} dot={check.read_at?'done':'due'} theme={theme} disabled={disabled}
        onPress={check.payload.decision_id&&onDecision?()=>onDecision(check.payload.decision_id!):undefined}/>)}
      </Card>}
      {checkins.some(check=>!check.read_at)&&<Action label="Dismiss all" theme={theme} disabled={disabled} onPress={()=>void dismiss('all')}/>}
      {!!checkins.length&&<Action label="Refresh" theme={theme} disabled={busy} onPress={()=>void loadChecks()}/>}
     </View>}
    </View>
   </ScrollView>
   {section==='basics'&&data&&<View style={[styles.footer,{backgroundColor:theme.surface,borderColor:theme.line}]}>
    <View style={styles.footerContent}><Action label="Save" theme={theme} primary busy={busy} disabled={disabled||!dirty} onPress={saveBasics}/></View>
   </View>}
  </KeyboardAvoidingView>
  <ActionMenu visible={signOutOpen} title="Sign out?" theme={theme} onClose={()=>setSignOutOpen(false)}
   footer={<><Action label="Sign out" theme={theme} primary disabled={busy} onPress={()=>void confirmSignOut()}/><Action label="Stay signed in" theme={theme} variant="quiet" disabled={busy} onPress={()=>setSignOutOpen(false)}/></>}>
   <Copy theme={theme} kind="muted">Notifications stop on this device.</Copy>
  </ActionMenu>
  <ActionMenu visible={discardOpen} title="Discard changes?" theme={theme} onClose={()=>setDiscardOpen(false)}
   footer={<><Action label="Discard" theme={theme} variant="danger" onPress={discardChanges}/><Action label="Keep editing" theme={theme} variant="quiet" onPress={()=>setDiscardOpen(false)}/></>}>
   <Copy theme={theme} kind="muted">Your edits will not be saved.</Copy>
  </ActionMenu>
  <ActionMenu visible={!!danger} title={danger?dangerCopy[danger].title:''} theme={theme} onClose={()=>{setDanger(null);setConfirmation('');}}
   footer={danger?<><Action label={dangerCopy[danger].confirm} theme={theme} variant="danger" disabled={disabled||confirmation!==dangerCopy[danger].keyword} onPress={()=>{
    if(danger==='reset')void mutate(()=>api.reset('FORGET'),'Learned patterns reset.',{privacy:true});
    else if(danger==='history')void mutate(()=>api.deleteHistory('DELETE HISTORY'),'Decision history deleted.',{privacy:true});
    else void mutate(()=>api.deleteAccount('DELETE'),'Account deleted.',{deleted:true});
   }}/><Action label="Keep my data" theme={theme} variant="quiet" disabled={busy} onPress={()=>{setDanger(null);setConfirmation('');}}/></>:null}>
   {danger&&<>
    <Copy theme={theme} kind="muted">{dangerCopy[danger].body}</Copy>
    <TextField label={`Type ${dangerCopy[danger].keyword} to confirm`} value={confirmation} onChange={setConfirmation} theme={theme} autoCapitalize="characters" autoCorrect={false} placeholder={dangerCopy[danger].keyword} disabled={disabled}/>
   </>}
  </ActionMenu>
  <ActionMenu visible={!!picker} title={picker==='country'?'Country':'Language'} theme={theme} onClose={()=>setPicker(null)}>
   <View style={ui.smallStack}>
    <TextField label="Search" value={pickerQuery} onChange={setPickerQuery} theme={theme} placeholder={picker==='country'?'Search countries':'Search languages'} autoCapitalize="none" autoCorrect={false}/>
    <View>{pickerOptions.map(option=><Pressable key={option} accessibilityRole="radio" accessibilityState={{selected:option===pickerCurrent}} onPress={()=>picker==='country'?chooseCountry(option):chooseLanguage(option)}
     style={({pressed})=>[styles.pickerRow,{backgroundColor:pressed?theme.selection:'transparent'}]}>
     <Text style={[typography.body,{color:theme.text,flex:1}]}>{option}</Text>
     {option===pickerCurrent?<Ionicons name="checkmark" size={20} color={theme.accent}/>:null}
    </Pressable>)}</View>
    {!pickerOptions.length&&<Copy theme={theme} kind="muted">No matches.</Copy>}
   </View>
  </ActionMenu>
  <ActionMenu visible={appearanceOpen} title={t('appearance.title')} theme={theme} onClose={()=>setAppearanceOpen(false)}>
   <Copy theme={theme} kind="muted">{t('appearance.body')}</Copy>
   <View>{appearanceOptions.map(option=><Pressable key={option} accessibilityRole="radio" accessibilityState={{selected:appearance===option}} onPress={()=>{onAppearance(option);setAppearanceOpen(false);}}
    style={({pressed})=>[styles.pickerRow,{backgroundColor:pressed?theme.selection:'transparent'}]}>
    <Text style={[typography.body,{color:theme.text,flex:1}]}>{t(`appearance.${option}`)}</Text>
    {appearance===option?<Ionicons name="checkmark" size={20} color={theme.accent}/>:null}
   </Pressable>)}</View>
  </ActionMenu>
  <ActionMenu visible={appLanguageOpen} title={t('account.language')} theme={theme} onClose={()=>setAppLanguageOpen(false)}>
   <View>{LOCALES.map(option=><Pressable key={option.id} accessibilityRole="radio" accessibilityState={{selected:locale===option.id}} onPress={()=>{onLocale(option.id);setAppLanguageOpen(false);}}
    style={({pressed})=>[styles.pickerRow,{backgroundColor:pressed?theme.selection:'transparent'}]}>
    <Text style={[typography.body,{color:theme.text,flex:1}]}>{option.native}</Text>
    {locale===option.id?<Ionicons name="checkmark" size={20} color={theme.accent}/>:null}
   </Pressable>)}</View>
  </ActionMenu>
 </View>;
}
const styles=StyleSheet.create({
 shell:{flex:1},
 scroll:{flexGrow:1,paddingHorizontal:layout.gutter,paddingTop:layout.space.sm,paddingBottom:layout.space.md},
 content:{width:'100%',maxWidth:layout.maxWidth,alignSelf:'center',gap:layout.space.md},
 rowCard:{paddingVertical:4,gap:0},
 formCard:{gap:12},
 footer:{borderTopWidth:1,paddingHorizontal:layout.gutter,paddingVertical:layout.space.sm},
 footerContent:{width:'100%',maxWidth:layout.maxWidth,alignSelf:'center'},
 pickerRow:{minHeight:layout.target,flexDirection:'row',alignItems:'center',gap:layout.space.sm,paddingHorizontal:layout.space.sm,borderRadius:layout.radius.small},
});
