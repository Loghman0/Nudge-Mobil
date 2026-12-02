import {useEffect,useRef,useState} from 'react';
import {BackHandler,ScrollView,TextInput,View} from 'react-native';
import {SettingsApi,SettingsApiError,SETTING_CATEGORIES,type SettingCategory,type SettingDraft,type SavedSetting,type SettingsState} from './settings-api';
import type {Theme} from './theme';
import {layout} from './theme';
import {Action,ActionMenu,Card,Copy,ListRow,ui} from './components/native-ui';
import {useSkeleton} from './components/motion';
import {RowsSkeleton} from './components/Skeletons';
import {t,useLocale} from './i18n';
export interface SettingsToolsProps{theme:Theme;api:SettingsApi;onApply?:(setting:SavedSetting,generation:number)=>void;onBack?:()=>void}
function Field({label,value,onChange,max,theme,disabled,multiline=false}:{label:string;value:string;onChange:(value:string)=>void;max:number;theme:Theme;disabled:boolean;multiline?:boolean}){return <View style={ui.smallStack}><Copy theme={theme}>{label}</Copy><TextInput accessibilityLabel={label} editable={!disabled} value={value} onChangeText={onChange} maxLength={max} multiline={multiline} style={[ui.input,{color:theme.text,backgroundColor:theme.card,borderColor:theme.controlLine}]}/></View>;}
export function SettingsTools({theme,api,onApply,onBack}:SettingsToolsProps){
 useLocale();
 const [state,setState]=useState<SettingsState|null>(null),[draft,setDraft]=useState<SettingDraft|null>(null),[deleting,setDeleting]=useState<SavedSetting|null>(null),[menuFor,setMenuFor]=useState<SavedSetting|null>(null),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[blocked,setBlocked]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[types,setTypes]=useState(false);
 const mounted=useRef(true),locked=useRef(false),epoch=useRef(0);
 const disabled=busy||loading||blocked;
 useEffect(()=>{mounted.current=true;void reload();return()=>{mounted.current=false;epoch.current++;};},[api]);
 useEffect(()=>{const back=BackHandler.addEventListener('hardwareBackPress',()=>{if(locked.current)return true;if(deleting){setDeleting(null);return true;}if(draft){setDraft(null);return true;}if(onBack){onBack();return true;}return false;});return()=>back.remove();},[draft,deleting,onBack]);
 function report(reason:unknown){if(mounted.current)setError(reason instanceof SettingsApiError?reason.message:t('settings.error'));}
 async function load(){const version=++epoch.current,result=await api.list();if(mounted.current&&version===epoch.current)setState(result.state);}
 async function reload(){if(locked.current)return;locked.current=true;setLoading(true);setError('');try{await load();if(mounted.current){setBlocked(false);setDraft(null);setDeleting(null);}}catch(reason){report(reason);}finally{locked.current=false;if(mounted.current)setLoading(false);}}
 async function change(run:()=>Promise<unknown>,label:string){
  if(locked.current||disabled)return;locked.current=true;setBusy(true);setError('');setNotice('');
  try{await run();if(!mounted.current)return;setDraft(null);setDeleting(null);setNotice(label);try{await load();}catch{if(mounted.current){setBlocked(true);setNotice(t('settings.reloadNotice',{label}));}}}
  catch(reason){if(mounted.current){report(reason);setBlocked(!(reason instanceof SettingsApiError)||reason.status===0||reason.status>=500||reason.code==='changed');}}
  finally{locked.current=false;if(mounted.current)setBusy(false);}
 }
 function create(){if(!state||disabled)return;setDraft({id:null,name:'',domain:'',category:'other',goal:'',aliases:[],generation:state.generation});setTypes(false);setError('');}
 function edit(row:SavedSetting){if(!state||disabled)return;setDraft({id:row.id,name:row.name,domain:row.domain,category:row.category,goal:row.goal,aliases:row.aliases.map(a=>({...a})),generation:state.generation});setTypes(false);setError('');}
 async function apply(row:SavedSetting){if(!state||disabled||!onApply)return;locked.current=true;setBusy(true);setError('');try{const current=await api.get(row.id,state.generation);if(mounted.current)onApply(current.setting,current.generation);}catch(reason){if(mounted.current){report(reason);setBlocked(true);}}finally{locked.current=false;if(mounted.current)setBusy(false);}}
 const showSaved=useSkeleton(loading);
 const patch=(next:Partial<SettingDraft>)=>{if(draft)setDraft({...draft,...next});};
 return <><ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={[ui.pageScroll,ui.pageContent]}>
  {draft&&<Action label={t('settings.cancelEditor')} theme={theme} disabled={busy} onPress={()=>setDraft(null)}/>}<Copy kind="muted" theme={theme}>{t('settings.intro')}</Copy>
  {showSaved&&<RowsSkeleton theme={theme} count={3}/>}{!!error&&<Copy theme={theme} live>{error}</Copy>}{!!notice&&<Copy theme={theme} live>{notice}</Copy>}
  {blocked&&<Copy kind="muted" theme={theme}>{t('settings.blocked')}</Copy>}
  <Action label={t('settings.reload')} theme={theme} disabled={busy||loading} onPress={()=>void reload()}/>
  {!draft&&<><Action label={t('settings.create')} theme={theme} primary disabled={disabled||!state||state.settings.length>=20} onPress={create}/>{state&&!state.settings.length&&<Card theme={theme}><Copy theme={theme} kind="muted">{t('settings.empty')}</Copy></Card>}
   {state&&state.settings.length>0&&<Card theme={theme} style={{paddingVertical:4,gap:0}}>
    {state.settings.map((row,index)=><ListRow key={row.id} divider={index<state.settings.length-1} label={row.name} description={row.domain+(row.goal?' · '+row.goal:'')} value={row.aliases.length===1?t('settings.meaning',{count:row.aliases.length}):t('settings.meanings',{count:row.aliases.length})} theme={theme} disabled={disabled} onPress={()=>setMenuFor(row)}/>)}
   </Card>}
   {deleting&&<Card theme={theme}><Copy theme={theme}>{t('settings.deletePrompt',{name:deleting.name})}</Copy><Action label={t('settings.delete')} theme={theme} variant="danger" disabled={disabled} onPress={()=>void change(()=>api.remove(deleting.id,state!.generation),t('settings.deleted'))}/><Action label={t('settings.keep')} theme={theme} disabled={disabled} onPress={()=>setDeleting(null)}/></Card>}
  </>}
  {draft&&<Card theme={theme}><Copy kind="title" theme={theme}>{draft.id?t('settings.editTitle'):t('settings.newTitle')}</Copy>
   <Field label={t('settings.name')} value={draft.name} onChange={name=>patch({name})} max={80} theme={theme} disabled={disabled}/><Field label={t('settings.domain')} value={draft.domain} onChange={domain=>patch({domain})} max={100} theme={theme} disabled={disabled}/><Field label={t('settings.goal')} value={draft.goal} onChange={goal=>patch({goal})} max={300} theme={theme} disabled={disabled} multiline/>
   <Action label={t('settings.decisionType',{category:t(`cat.${draft.category}`)})} theme={theme} disabled={disabled} onPress={()=>setTypes(!types)}/>{types&&SETTING_CATEGORIES.map(category=><Action key={category} label={t(`cat.${category}`)} theme={theme} selected={draft.category===category} disabled={disabled} onPress={()=>{patch({category});setTypes(false);}}/>)}
   {draft.aliases.map((alias,index)=><View key={index} style={ui.stack}><Field label={t('settings.term',{index:index+1})} value={alias.term} onChange={term=>patch({aliases:draft.aliases.map((item,at)=>at===index?{...item,term}:item)})} max={80} theme={theme} disabled={disabled}/><Field label={t('settings.meaningLabel',{index:index+1})} value={alias.meaning} onChange={meaning=>patch({aliases:draft.aliases.map((item,at)=>at===index?{...item,meaning}:item)})} max={500} theme={theme} disabled={disabled} multiline/><Action label={t('settings.removeTerm',{index:index+1})} theme={theme} disabled={disabled} onPress={()=>patch({aliases:draft.aliases.filter((_,at)=>at!==index)})}/></View>)}
   <Action label={t('settings.addTerm')} theme={theme} disabled={disabled||draft.aliases.length>=12} onPress={()=>patch({aliases:[...draft.aliases,{term:'',meaning:''}]})}/><Action label={t('settings.save')} theme={theme} primary disabled={disabled||!draft.name.trim()||!draft.domain.trim()||draft.aliases.some(a=>!a.term.trim()||!a.meaning.trim())} onPress={()=>void change(()=>api.save({...draft,aliases:draft.aliases.map(a=>({...a}))}),t('settings.saved'))}/><Action label={t('settings.cancelEditor')} theme={theme} disabled={busy} onPress={()=>setDraft(null)}/>
  </Card>}
 </ScrollView>
 <ActionMenu visible={!!menuFor} title={menuFor?.name??''} theme={theme} onClose={()=>setMenuFor(null)}>
  {menuFor&&<>
   <Copy theme={theme} kind="muted">{menuFor.domain}{menuFor.goal?' · '+menuFor.goal:''}</Copy>
   {menuFor.aliases.map(alias=><View key={alias.term} style={ui.smallStack}><Copy theme={theme}>{alias.term}</Copy><Copy theme={theme} kind="muted">{alias.meaning}</Copy></View>)}
   {!menuFor.aliases.length&&<Copy theme={theme} kind="muted">{t('settings.noMeanings')}</Copy>}
   {onApply&&<ListRow icon="git-compare-outline" label={t('settings.useComparison')} theme={theme} disabled={disabled} onPress={()=>{const row=menuFor;setMenuFor(null);void apply(row);}}/>}
   <ListRow icon="create-outline" label={t('settings.editSaved')} theme={theme} disabled={disabled} onPress={()=>{const row=menuFor;setMenuFor(null);edit(row);}}/>
   <ListRow icon="trash-outline" label={t('settings.deleteSaved')} tone="danger" theme={theme} disabled={disabled} onPress={()=>{const row=menuFor;setMenuFor(null);setDeleting(row);}}/>
  </>}
 </ActionMenu>
 </>;
}
