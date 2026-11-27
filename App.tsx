import {useCallback,useEffect,useMemo,useRef,useState,type ComponentType} from 'react';
import {AccessibilityInfo,AppState,BackHandler,I18nManager,Image,Linking,ScrollView,StyleSheet,Text,View,useWindowDimensions,type ScrollViewInstance} from 'react-native';
import {SafeAreaProvider,SafeAreaView} from 'react-native-safe-area-context';
import {StatusBar} from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import {reloadAppAsync} from 'expo';
import {answerPreview,describeDiscoveryResponse,type DiscoveryResponse,type PreviewAnswers} from './src/preview';
import {buildOnboardingPlan,ONBOARDING_KEY,parseOnboardingPlan,planQuestions,type OnboardingPlan} from './src/onboarding';
import type {DiscoveryQuestion} from './src/core/types';
import {layout,typography,type Theme} from './src/theme';
import {isDarkTheme,useAppearancePreference} from './src/appearance';
import {deviceLocale,isRtl,LOCALE_KEY,localizeQuestion,matchDeviceLocale,parseLocale,setLocale,t,useLocale,type Locale} from './src/i18n';
import {LanguagePicker} from './src/components/LanguagePicker';
import {Action,Choice,ProgressIndicator,StatusBanner,TopBar} from './src/components/native-ui';
import {GoogleButton} from './src/components/GoogleButton';
import {EmailPasswordForm} from './src/components/EmailPasswordForm';
import {AccountScreen} from './src/AccountScreen';
import {DiscoveryApi} from './src/discovery-api';
import {useNativeAuth} from './src/use-native-auth';
import {secureStorage} from './src/secure-storage';
import {DRAFT_KEY,parseNativeDraft,prepareClaim,type NativeDraft} from './src/draft';
import {publicConfig} from './src/public-config';
import {DecisionApi} from './src/decision-api';
import {clearDecisionDeviceDraft} from './src/DecisionScreen';
import {AccountApi} from './src/account-api';
import {MoreApi} from './src/more-api';
import {SettingsApi,FoundationApi} from './src/settings-api';
import {NativePushContext,useNativePush} from './src/use-native-push';
import {FeedbackProvider} from './src/feedback';
import {MotionProvider,ScreenTransition,Stagger} from './src/components/motion';
import Ionicons from '@expo/vector-icons/Ionicons';
import {OpeningMotion} from './src/components/OpeningMotion';
import {StartSkeleton} from './src/components/Skeletons';
import {shouldReplayOpening} from './src/launch-policy';
import catalog from './src/core/questions.json';


type Screen={kind:'intro'}|{kind:'question';index:number;editing:boolean}|{kind:'results'};
const allowsBoth=(question:DiscoveryQuestion)=>question.format==='choice'&&question.allowedResponses.includes('both');
const picksFor=(question:DiscoveryQuestion,response?:DiscoveryResponse)=>response?.kind==='choice'?[response.optionId]:response?.kind==='both'?question.choices?.map(choice=>choice.id)??[]:[];
function NativePreview(){
 const auth=useNativeAuth();
 const {appearance,setAppearance,theme}=useAppearancePreference();
 const locale=useLocale();
 const dark=isDarkTheme(theme);
 const styles=useMemo(()=>makeStyles(theme),[theme]);
 const [languageChoice,setLanguageChoice]=useState<'pending'|'choosing'|'done'>('pending');
 const choosingLanguage=languageChoice==='choosing';
 useEffect(()=>{void SystemUI.setBackgroundColorAsync(theme.surface).catch(()=>{});},[theme]);
 // First launch offers the language before anything else; later launches reuse the choice.
 useEffect(()=>{let active=true;
  void secureStorage.getItem(LOCALE_KEY).then(raw=>{
   const saved=parseLocale(raw);
   const chosen=saved??matchDeviceLocale(deviceLocale())??'en';
   if(!active)return;
   setLocale(chosen);
   I18nManager.allowRTL(true);
   I18nManager.forceRTL(isRtl(chosen));
   setLanguageChoice(saved?'done':'choosing');
  }).catch(()=>{if(active)setLanguageChoice('choosing');});
  return()=>{active=false;};
 },[]);
 const applyLocale=useCallback((next:Locale)=>{
  setLocale(next);
  I18nManager.allowRTL(true);
  I18nManager.forceRTL(isRtl(next));
 },[]);
 /** Layout direction only changes after a relaunch, so RTL switches restart once. */
 const persistLocale=useCallback((next:Locale,onApplied:()=>void)=>{
  void secureStorage.setItem(LOCALE_KEY,next).catch(()=>{});
  applyLocale(next);
  if(I18nManager.getConstants().isRTL!==isRtl(next))void reloadAppAsync().catch(onApplied);
  else onApplied();
 },[applyLocale]);
 const selectLanguage=applyLocale;
 const confirmLanguage=useCallback(()=>persistLocale(locale,()=>setLanguageChoice('done')),[locale,persistLocale]);
 const changeLanguage=useCallback((next:Locale)=>persistLocale(next,()=>{}),[persistLocale]);
 const localizeResponse=useCallback((kind:DiscoveryResponse['kind'])=>{
  const key=kind==='both'?'resp.both':kind==='depends'?'resp.depends':kind==='neither'?'resp.neither':kind==='skip'?'resp.skip':null;
  return key?t(key):'';
 },[]);
 const [screen,setScreen]=useState<Screen>({kind:'intro'}),[answers,setAnswers]=useState<PreviewAnswers>({});
 const {height:windowHeight}=useWindowDimensions();
 const compactPreview=windowHeight<700;
 const [pending,setPending]=useState<DiscoveryResponse>(),[error,setError]=useState('');
 const [picks,setPicks]=useState<string[]>([]);
 const [signInOnly,setSignInOnly]=useState(false);
 const [Gallery,setGallery]=useState<ComponentType<{theme:Theme;onClose:()=>void}>|null>(null);
 const [draftReady,setDraftReady]=useState(false),[draft,setDraft]=useState<NativeDraft|null>(null);
 const [plan,setPlan]=useState<OnboardingPlan|null>(null);
 const previewLock=useRef(false);
 const [opening,setOpening]=useState(true);
 const [iconsReady,setIconsReady]=useState(false);
 const [returnSequence,setReturnSequence]=useState(0);
 const [deepTarget,setDeepTarget]=useState<{question:{questionId:string;questionVersion:number};key:string}|null>(null);
 const deepSequence=useRef(0);
 const backgroundedAt=useRef<number|null>(null);
 const closeOpening=useCallback(()=>setOpening(false),[]);
 const draftRef=useRef<NativeDraft|null>(null),planRef=useRef<OnboardingPlan|null>(null),userRef=useRef<string|undefined>(undefined);
 userRef.current=auth.session?.user.id;
 const tokenRef=useRef(auth.accessToken);tokenRef.current=auth.accessToken;
 const accountId=auth.session?.user.id;
 // The six questions of this installation, shown in the chosen language. Labels only; ids never change.
 const questions=useMemo<DiscoveryQuestion[]>(()=>plan?planQuestions(plan).map(question=>localizeQuestion(question,locale)):[],[plan,locale]);
 useEffect(()=>{
  const listener=AppState.addEventListener('change',state=>{
   if(state==='background'){
    backgroundedAt.current??=Date.now();
    return;
   }
   if(state!=='active')return;
   const previous=backgroundedAt.current;
   backgroundedAt.current=null;
   if(!shouldReplayOpening(previous,Date.now())||auth.busy||previewLock.current)return;
   setOpening(true);
   setReturnSequence(sequence=>sequence+1);
   setGallery(null);
   if(accountId||!draftReady)return;
   if(!Object.keys(answers).length){setScreen({kind:'intro'});setPending(undefined);return;}
   const first=questions.findIndex(question=>!answers[question.id]);
   setScreen(first<0?{kind:'results'}:{kind:'question',index:first,editing:false});
   setPending(undefined);
   setPicks(first<0?[]:picksFor(questions[first],answers[questions[first].id]));
  });
  return()=>listener.remove();
 },[accountId,answers,auth.busy,draftReady,questions]);
 const api=useMemo(()=>new DiscoveryApi({baseUrl:publicConfig.apiOrigin,accessToken:()=>tokenRef.current(accountId)}),[accountId]);
 const decisionApi=useMemo(()=>new DecisionApi({baseUrl:publicConfig.apiOrigin,accessToken:()=>tokenRef.current(accountId)}),[accountId]);
 const accountApi=useMemo(()=>new AccountApi({baseUrl:publicConfig.apiOrigin,accessToken:()=>tokenRef.current(accountId)}),[accountId]);
 const moreApi=useMemo(()=>new MoreApi({baseUrl:publicConfig.apiOrigin,accessToken:()=>tokenRef.current(accountId)}),[accountId]);
 const push=useNativePush(accountId??null,moreApi,auth.ready);
 const settingsApi=useMemo(()=>new SettingsApi({baseUrl:publicConfig.apiOrigin,accessToken:()=>tokenRef.current(accountId)}),[accountId]);
 const foundationApi=useMemo(()=>new FoundationApi({baseUrl:publicConfig.apiOrigin,accessToken:()=>tokenRef.current(accountId)}),[accountId]);
 /**
  * nudge://today/question/{id} (and the legacy com.projectnudge.app:// form) opens that
  * exact question. The target is held until an account is ready, then handed to Today.
  */
 const openDeepLink=useCallback((url:string|null|undefined)=>{
  if(!url)return;
  const match=/^(?:com\.projectnudge\.app|nudge):\/\/today\/question\/([^/?#]+)/i.exec(url);
  if(!match)return;
  let id:string;
  try{id=decodeURIComponent(match[1]);}catch{return;}
  const question=(catalog as readonly {id:string;version:number}[]).find(entry=>entry.id===id);
  if(!question)return;
  deepSequence.current+=1;
  setDeepTarget({question:{questionId:question.id,questionVersion:question.version},key:`deep-${question.id}-${deepSequence.current}`});
 },[]);
 useEffect(()=>{
  void Linking.getInitialURL().then(openDeepLink).catch(()=>{});
  const listener=Linking.addEventListener('url',event=>openDeepLink(event.url));
  return()=>listener.remove();
 },[openDeepLink]);
 useEffect(()=>{
  if(!__DEV__||process.env.EXPO_PUBLIC_NATIVE_TEST_HARNESS!=='1')return;
  let active=true;
  const open=(url:string|null|undefined)=>{if(url==='com.projectnudge.app://dev/gallery')void import('./src/testing/ComponentGallery').then(module=>{if(active)setGallery(()=>module.ComponentGallery);});};
  void Linking.getInitialURL().then(open);const listener=Linking.addEventListener('url',event=>open(event.url));
  return()=>{active=false;listener.remove();};
 },[]);
 useEffect(()=>{let active=true;void (async()=>{
  const stored=parseOnboardingPlan(await secureStorage.getItem(ONBOARDING_KEY).catch(()=>null));
  const raw=await secureStorage.getItem(DRAFT_KEY).catch(()=>null);
  const saved=parseNativeDraft(raw);
  if(raw&&!saved)await secureStorage.removeItem(DRAFT_KEY).catch(()=>{});
  // A pending preview keeps the questions it was answered with.
  const chosen=saved?.plan??stored??buildOnboardingPlan();
  if(!stored||JSON.stringify(stored)!==JSON.stringify(chosen))await secureStorage.setItem(ONBOARDING_KEY,JSON.stringify(chosen)).catch(()=>{});
  if(!active)return;
  planRef.current=chosen;setPlan(chosen);
  if(saved){
   draftRef.current=saved;setDraft(saved);setAnswers(saved.answers);
   const first=planQuestions(chosen).findIndex(question=>!saved.answers[question.id]);
   setScreen(first<0?{kind:'results'}:{kind:'question',index:first,editing:false});
  }
 })().catch(()=>{if(active)setError('Could not restore your preview. Unlock your device and try again.');}).finally(()=>{if(active)setDraftReady(true);});return()=>{active=false;};},[]);
 const clearDraft=useCallback(async()=>{await secureStorage.removeItem(DRAFT_KEY);draftRef.current=null;setDraft(null);setAnswers({});},[]);
 useEffect(()=>{if(draftReady&&auth.session&&draft?.claim&&draft.claim.userId!==auth.session.user.id){void clearDraft().catch(()=>setError('Could not clear this device preview. Try signing out and reopening Nudge.'));}},[draftReady,auth.session?.user.id,draft?.claim?.userId,clearDraft]);
 async function persistAnswers(next:PreviewAnswers){
  if(draftRef.current?.claim)throw new Error('This preview is waiting to save. Sign in to finish, or start again.');
  const plan=planRef.current;if(!plan)throw new Error('Your preview is still loading. Try again in a moment.');
  const value:NativeDraft={version:3,createdAt:draftRef.current?.createdAt??Date.now(),plan,answers:next};
  await secureStorage.setItem(DRAFT_KEY,JSON.stringify(value));draftRef.current=value;setDraft(value);
 }
 async function beginSignIn(){
  if(!questions.length||!questions.every(question=>answers[question.id]))return;
  try{setError('');if(Object.keys(answers).length&&!draftRef.current?.claim)await persistAnswers(answers);await auth.signIn();}
  catch(e){setError(e instanceof Error?e.message:'Could not keep your preview for sign-in. Try again.');}
 }
 async function beginEmailSignIn(email:string,password:string){
  if(!questions.length||!questions.every(question=>answers[question.id]))throw new Error('Finish your preview before signing in.');
  if(Object.keys(answers).length&&!draftRef.current?.claim)await persistAnswers(answers);
  await auth.signInWithPassword(email,password);
 }
 async function beginEmailSignUp(email:string,password:string){
  if(!questions.length||!questions.every(question=>answers[question.id]))throw new Error('Finish your preview before creating an account.');
  if(Object.keys(answers).length&&!draftRef.current?.claim)await persistAnswers(answers);
  return auth.signUpWithPassword(email,password);
 }
 async function preparePreviewClaim(){
  const current=draftRef.current,userId=auth.session?.user.id;if(!current||!userId)throw new Error('Review your preview before saving.');
  const next=prepareClaim(current,userId);
  await secureStorage.setItem(DRAFT_KEY,JSON.stringify(next));
  if(userRef.current!==userId)throw new Error('Your account changed. Sign in again.');
  draftRef.current=next;setDraft(next);
 }
 async function signOut(){try{const warning=await push.beforeSignOut().catch(()=>'Phone notification cleanup could not be confirmed. You can turn notifications off in Android settings.');if(accountId&&!auth.isCurrentUser(accountId))return;setDeepTarget(null);await clearDraft();if(accountId)await clearDecisionDeviceDraft(accountId);if(accountId&&!auth.isCurrentUser(accountId))return;await auth.signOut();setScreen({kind:'question',index:0,editing:false});setPending(undefined);setPicks([]);if(warning)setError(warning);}finally{push.endSignOut();}}
 const scroll=useRef<ScrollViewInstance>(null);
 const question=screen.kind==='question'?questions[screen.index]:undefined;
 const openQuestion=useCallback((index:number,editing=false)=>{
  if(previewLock.current||draftRef.current?.claim){setError('This preview is waiting to save. Sign in to finish, or start again.');return;}
  const target=questions[index];if(!target)return;
  setPending(answers[target.id]);setPicks(picksFor(target,answers[target.id]));setError('');setScreen({kind:'question',index,editing});
 },[answers,questions]);
 const goBack=useCallback(()=>{
  if(opening||previewLock.current||choosingLanguage)return true;
  if(auth.session)return false;
  setError('');
  if(screen.kind==='results'){setSignInOnly(false);openQuestion(questions.length-1);return true;}
  if(screen.kind==='question'){
   if(screen.editing)setScreen({kind:'results'});
   else if(screen.index===0){setScreen({kind:'intro'});return true;}
   else openQuestion(screen.index-1);
   return true;
  }
  return false;
 },[opening,screen,openQuestion,auth.session,questions,choosingLanguage]);
 useEffect(()=>{const listener=BackHandler.addEventListener('hardwareBackPress',goBack);return()=>listener.remove();},[goBack]);
 // Tab and row icons render empty until the icon font is loaded, so the launch waits for it.
 useEffect(()=>{let active=true;void Ionicons.loadFont().then(()=>{if(active)setIconsReady(true);}).catch(()=>{if(active)setIconsReady(true);});return()=>{active=false;};},[]);
 useEffect(()=>{
  scroll.current?.scrollTo({y:0,animated:false});
  if(screen.kind==='question'&&question)AccessibilityInfo.announceForAccessibility(`${t('progress.label',{value:screen.index+1,total:questions.length})}. ${question.prompt}`);
  else if(screen.kind==='intro')AccessibilityInfo.announceForAccessibility(`${t('intro.hero')} ${t('intro.start')}`);
  else if(screen.kind==='results')AccessibilityInfo.announceForAccessibility(signInOnly?t('results.welcome'):`${t('results.ready')} ${t('results.body')}`);
 },[screen,question,questions.length,signInOnly,locale]);
 async function commit(response:DiscoveryResponse){
  if(screen.kind!=='question'||previewLock.current)return;
  const current=questions[screen.index];if(!current)return;
  if(draftRef.current?.claim){setError('This preview is waiting to save. Sign in to finish, or start again.');return;}
  const plan=planRef.current;if(!plan){setError('Your preview is still loading. Try again in a moment.');return;}
  let next:PreviewAnswers;
  try{next=answerPreview(answers,current,response);}catch(e){setError(e instanceof Error?e.message:'Choose an answer or skip.');return;}
  previewLock.current=true;
  // Advance the screen at once; the encrypted draft write happens in the background so answering never waits on storage.
  const value:NativeDraft={version:3,createdAt:draftRef.current?.createdAt??Date.now(),plan,answers:next};
  draftRef.current=value;setDraft(value);setAnswers(next);setError('');
  if(screen.editing||screen.index===questions.length-1)setScreen({kind:'results'});
  else{const index=screen.index+1,nextQuestion=questions[index];setPending(next[nextQuestion.id]);setPicks(picksFor(nextQuestion,next[nextQuestion.id]));setScreen({kind:'question',index,editing:false});}
  previewLock.current=false;
  void secureStorage.setItem(DRAFT_KEY,JSON.stringify(value)).catch(()=>setError('Could not save your preview on this device. Try again.'));
 }
 return <NativePushContext.Provider value={push}><SafeAreaView style={styles.safe} edges={['top','bottom','left','right']}>
  <StatusBar style={opening||dark?'light':'dark'}/>
  <View style={base.appSurface} pointerEvents={opening?'none':'auto'} accessibilityElementsHidden={opening} importantForAccessibility={opening?'no-hide-descendants':'auto'}>
  {(Gallery||(!auth.session&&auth.ready&&!choosingLanguage))&&<TopBar theme={theme} actions={!Gallery&&screen.kind==='question'?[{icon:'log-in-outline',label:t('topbar.signin'),onPress:()=>{setSignInOnly(true);setScreen({kind:'results'});}}]:undefined}/>}
  {auth.error?<Text accessibilityLiveRegion="assertive" style={[styles.body,{paddingHorizontal:layout.space.lg}]}>{auth.error}</Text>:null}
  {Gallery?<Gallery theme={theme} onClose={()=>setGallery(null)}/>:!auth.ready||!draftReady||!iconsReady||languageChoice==='pending'?<StartSkeleton theme={theme}/>:auth.session?<AccountScreen key={auth.session.user.id} theme={theme} appearance={appearance} onAppearance={setAppearance} locale={locale} onLocale={changeLanguage} api={api} userId={auth.session.user.id} decisionApi={decisionApi} accountApi={accountApi} moreApi={moreApi} settingsApi={settingsApi} foundationApi={foundationApi} onReauthenticate={auth.signIn} provider={auth.provider} onReauthenticateWithPassword={auth.reauthenticateWithPassword} pushTarget={push.target} dailyTarget={deepTarget??push.dailyTarget} reminderTarget={push.reminderTarget} returnSequence={returnSequence}
   userLabel={typeof auth.session.user.user_metadata?.full_name==='string'&&auth.session.user.user_metadata.full_name.trim()?auth.session.user.user_metadata.full_name.slice(0,120):'Your Nudge account'} userEmail={auth.session.user.email??''} previewAnswers={!draft?.claim||draft.claim.userId===auth.session.user.id?answers:{}}
   previewQuestions={questions} onPreparePreviewClaim={preparePreviewClaim} onPreviewSaved={clearDraft} onSignOut={signOut}/>:<ScreenTransition identity={choosingLanguage?'preview-language':screen.kind==='question'?`preview-${screen.index}`:screen.kind==='intro'?'preview-intro':'preview-results'}><ScrollView ref={scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={base.scroll} contentInsetAdjustmentBehavior="automatic">
   <View style={[base.content,compactPreview&&screen.kind==='question'&&base.contentCompact]}>
    {choosingLanguage&&<LanguagePicker theme={theme} value={locale} onSelect={selectLanguage} onContinue={confirmLanguage}/>}
    {!choosingLanguage&&screen.kind==='intro'&&<>
     <Stagger index={0}><View style={base.introStage}><Image source={require('./assets/mark.png')} style={base.introMark} accessible={false}/></View></Stagger>
     <Stagger index={1}><Text accessibilityRole="header" style={styles.hero}>{t('intro.hero')}</Text></Stagger>
     <Stagger index={2}><Text style={styles.intro}>{t('intro.body')}</Text></Stagger>
     <Stagger index={3}><Action label={t('intro.start')} hint={t('intro.startHint')} theme={theme} primary onPress={()=>{setError('');setScreen({kind:'question',index:0,editing:false});}}/></Stagger>
     <Stagger index={4}><Action variant="quiet" label={t('intro.signin')} hint={t('intro.signinHint')} theme={theme} onPress={()=>{setSignInOnly(true);setScreen({kind:'results'});}}/></Stagger>
    </>}
    {!choosingLanguage&&screen.kind==='question'&&question&&<>
     <ProgressIndicator value={screen.index+1} total={questions.length} theme={theme}/>
     <Text accessibilityRole="header" style={[styles.question,compactPreview&&styles.questionCompact]}>{question.prompt}</Text>
     <View style={[base.answerList,compactPreview&&base.answerListCompact]}>
      {question.choices?.map((choice,index)=>{
       const multi=allowsBoth(question),chosen=multi?picks.includes(choice.id):pending?.kind==='choice'&&pending.optionId===choice.id;
       return <Stagger key={choice.id} index={index}><Choice label={choice.label} theme={theme} multi={multi}
        style={compactPreview?base.choiceCompact:undefined}
        hint={multi?t('hint.multi'):t('hint.answer')} selected={chosen} onPress={()=>{
         if(multi)setPicks(current=>current.includes(choice.id)?current.filter(id=>id!==choice.id):[...current,choice.id]);
         else{const response={kind:'choice' as const,optionId:choice.id};setPending(response);void commit(response);}
        }}/></Stagger>;
      })}
     </View>
     {allowsBoth(question)&&<Action theme={theme} primary label={t('act.continue')} hint={t('hint.multiContinue')} disabled={!picks.length}
      onPress={()=>void commit(picks.length===(question.choices?.length??0)?{kind:'both'}:{kind:'choice',optionId:picks[0]})}/>}
     <View style={base.neutralRow}>{question.allowedResponses.filter(kind=>kind!=='skip'&&!(allowsBoth(question)&&kind==='both')).map(kind=><View key={kind} style={base.neutralChoice}><Action
      label={localizeResponse(kind)||describeDiscoveryResponse(question,{kind})} theme={theme} hint={t('hint.answer')} selected={pending?.kind===kind||undefined} onPress={()=>{setPending({kind});void commit({kind});}}/></View>)}</View>
     {error?<StatusBanner theme={theme} tone="danger">{error}</StatusBanner>:null}
    </>}
    {!choosingLanguage&&screen.kind==='results'&&<>
     <Text accessibilityRole="header" style={styles.hero}>{signInOnly?t('results.welcome'):t('results.ready')}</Text>
     {!signInOnly&&<Text style={styles.intro}>{t('results.body')}</Text>}
     {error?<StatusBanner theme={theme} tone="danger">{error}</StatusBanner>:null}
     <GoogleButton label={t('results.google')} busy={auth.busy} disabled={auth.busy} hint={signInOnly?t('results.googleHintSignin'):t('results.googleHint')} onPress={()=>{if(signInOnly)void auth.signIn();else void beginSignIn();}}/>
     <EmailPasswordForm theme={theme} busy={auth.busy} signInOnly={signInOnly} onSignIn={signInOnly?async(email,password)=>{await auth.signInWithPassword(email,password);}:beginEmailSignIn} onSignUp={beginEmailSignUp}/>
    </>}
   </View>
  </ScrollView></ScreenTransition>}
  {!Gallery&&!auth.session&&auth.ready&&draftReady&&!choosingLanguage&&screen.kind==='question'&&question&&<View style={[base.previewFooter,{borderColor:theme.line,backgroundColor:theme.surface}]}><View style={base.footerContent}>
   <View style={base.continueChoice}><Action theme={theme} label={t('act.back')} hint={screen.editing?t('hint.backResults'):t('hint.back')} disabled={screen.index===0&&!screen.editing} onPress={goBack}/></View>
   {question.allowedResponses.includes('skip')&&<View style={base.neutralChoice}><Action label={t('act.skip')} hint={t('hint.skip')} theme={theme} onPress={()=>void commit({kind:'skip'})}/></View>}
  </View></View>}
  </View>
  {opening&&<OpeningMotion key={returnSequence} theme={theme} onComplete={closeOpening}/>}
 </SafeAreaView></NativePushContext.Provider>;
}
export default function App(){return <SafeAreaProvider><MotionProvider><FeedbackProvider><NativePreview/></FeedbackProvider></MotionProvider></SafeAreaProvider>;}
const base=StyleSheet.create({
 appSurface:{flex:1},
 scroll:{flexGrow:1,paddingHorizontal:layout.gutter,paddingBottom:layout.space.xl},
 content:{width:'100%',maxWidth:layout.maxWidth,alignSelf:'center',gap:layout.space.md,paddingTop:layout.space.sm},
 contentCompact:{gap:layout.space.sm,paddingTop:layout.space.xs},
 answerList:{gap:layout.space.sm},answerListCompact:{gap:layout.space.xs},choiceCompact:{minHeight:48,paddingVertical:6,paddingHorizontal:12},neutralRow:{flexDirection:'row',flexWrap:'wrap',gap:layout.space.sm},neutralChoice:{flexGrow:1,flexBasis:150},
 introStage:{alignItems:'center',paddingVertical:layout.space.md},introMark:{width:72,height:72},
 previewFooter:{borderTopWidth:1,paddingHorizontal:layout.space.lg,paddingVertical:layout.space.sm},footerContent:{width:'100%',maxWidth:layout.maxWidth,alignSelf:'center',gap:layout.space.sm,flexDirection:'row'},continueChoice:{flex:2},source:{gap:layout.space.xs,paddingTop:layout.space.sm},
});
function makeStyles(t:Theme){return StyleSheet.create({
 safe:{flex:1,backgroundColor:t.surface},
 hero:{...typography.hero,color:t.text},
 intro:{...typography.intro,color:t.muted},question:{...typography.question,color:t.text},questionCompact:{fontSize:22,lineHeight:30},
 card:{backgroundColor:t.card,borderRadius:layout.radius.card,borderWidth:1,borderColor:t.line,padding:layout.space.lg,gap:layout.space.md},
 cardTitle:{...typography.cardTitle,color:t.text},body:{...typography.body,color:t.text},secondary:{...typography.caption,color:t.muted},
});}
