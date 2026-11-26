import {useEffect,useRef,useState} from 'react';
import {BackHandler,ScrollView,TextInput,View} from 'react-native';
import {SettingsApi,SettingsApiError,SETTING_CATEGORIES,type SettingCategory,type SettingDraft,type SavedSetting,type SettingsState} from './settings-api';
import type {Theme} from './theme';
import {layout} from './theme';
import {Action,ActionMenu,Card,Copy,ListRow,ui} from './components/native-ui';
import {useSkeleton} from './components/motion';
import {RowsSkeleton} from './components/Skeletons';
export interface SettingsToolsProps{theme:Theme;api:SettingsApi;onApply?:(setting:SavedSetting,generation:number)=>void;onBack?:()=>void}
function Field({label,value,onChange,max,theme,disabled,multiline=false}:{label:string;value:string;onChange:(value:string)=>void;max:number;theme:Theme;disabled:boolean;multiline?:boolean}){return <View style={ui.smallStack}><Copy theme={theme}>{label}</Copy><TextInput accessibilityLabel={label} editable={!disabled} value={value} onChangeText={onChange} maxLength={max} multiline={multiline} style={[ui.input,{color:theme.text,backgroundColor:theme.card,borderColor:theme.controlLine}]}/></View>;}
export function SettingsTools({theme,api,onApply,onBack}:SettingsToolsProps){
 const [state,setState]=useState<SettingsState|null>(null),[draft,setDraft]=useState<SettingDraft|null>(null),[deleting,setDeleting]=useState<SavedSetting|null>(null),[menuFor,setMenuFor]=useState<SavedSetting|null>(null),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[blocked,setBlocked]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[types,setTypes]=useState(false);
 const mounted=useRef(true),locked=useRef(false),epoch=useRef(0);
 const disabled=busy||loading||blocked;
 useEffect(()=>{mounted.current=true;void reload();return()=>{mounted.current=false;epoch.current++;};},[api]);
 useEffect(()=>{const back=BackHandler.addEventListener('hardwareBackPress',()=>{if(locked.current)return true;if(deleting){setDeleting(null);return true;}if(draft){setDraft(null);return true;}if(onBack){onBack();return true;}return false;});return()=>back.remove();},[draft,deleting,onBack]);
 function report(reason:unknown){if(mounted.current)setError(reason instanceof SettingsApiError?reason.message:'Could not finish this saved-setting step. Reload before trying again.');}
 async function load(){const version=++epoch.current,result=await api.list();if(mounted.current&&version===epoch.current)setState(result.state);}
 async function reload(){if(locked.current)return;locked.current=true;setLoading(true);setError('');try{await load();if(mounted.current){setBlocked(false);setDraft(null);setDeleting(null);}}catch(reason){report(reason);}finally{locked.current=false;if(mounted.current)setLoading(false);}}
 async function change(run:()=>Promise<unknown>,label:string){
  if(locked.current||disabled)return;locked.current=true;setBusy(true);setError('');setNotice('');
  try{await run();if(!mounted.current)return;setDraft(null);setDeleting(null);setNotice(label);try{await load();}catch{if(mounted.current){setBlocked(true);setNotice(label+' Reload to see the latest settings.');}}}
  catch(reason){if(mounted.current){report(reason);setBlocked(!(reason instanceof SettingsApiError)||reason.status===0||reason.status>=500||reason.code==='changed');}}
  finally{locked.current=false;if(mounted.current)setBusy(false);}
 }
 function create(){if(!state||disabled)return;setDraft({id:null,name:'',domain:'',category:'other',goal:'',aliases:[],generation:state.generation});setTypes(false);setError('');}
 function edit(row:SavedSetting){if(!state||disabled)return;setDraft({id:row.id,name:row.name,domain:row.domain,category:row.category,goal:row.goal,aliases:row.aliases.map(a=>({...a})),generation:state.generation});setTypes(false);setError('');}
 async function apply(row:SavedSetting){if(!state||disabled||!onApply)return;locked.current=true;setBusy(true);setError('');try{const current=await api.get(row.id,state.generation);if(mounted.current)onApply(current.setting,current.generation);}catch(reason){if(mounted.current){report(reason);setBlocked(true);}}finally{locked.current=false;if(mounted.current)setBusy(false);}}
 const showSaved=useSkeleton(loading);
 const patch=(next:Partial<SettingDraft>)=>{if(draft)setDraft({...draft,...next});};
 return <><ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{padding:layout.gutter,gap:layout.space.md,width:'100%',maxWidth:layout.maxWidth,alignSelf:'center'}}>
  {draft&&<Action label="Cancel editor" theme={theme} disabled={busy} onPress={()=>setDraft(null)}/>}<Copy kind="muted" theme={theme}>Saved vocabulary for recurring comparisons.</Copy>
  {showSaved&&<RowsSkeleton theme={theme} count={3}/>}{!!error&&<Copy theme={theme} live>{error}</Copy>}{!!notice&&<Copy theme={theme} live>{notice}</Copy>}
  {blocked&&<Copy kind="muted" theme={theme}>Reload ends this editor. An uncertain save may already be in the list; check before creating another.</Copy>}
  <Action label="Reload saved settings" theme={theme} disabled={busy||loading} onPress={()=>void reload()}/>
  {!draft&&<><Action label="Create a saved setting" theme={theme} primary disabled={disabled||!state||state.settings.length>=20} onPress={create}/>{state&&!state.settings.length&&<Card theme={theme}><Copy theme={theme} kind="muted">No saved settings yet.</Copy></Card>}
   {state&&state.settings.length>0&&<Card theme={theme} style={{paddingVertical:4,gap:0}}>
    {state.settings.map((row,index)=><ListRow key={row.id} divider={index<state.settings.length-1} label={row.name} description={row.domain+(row.goal?' · '+row.goal:'')} value={`${row.aliases.length} ${row.aliases.length===1?'meaning':'meanings'}`} theme={theme} disabled={disabled} onPress={()=>setMenuFor(row)}/>)}
   </Card>}
   {deleting&&<Card theme={theme}><Copy theme={theme}>Delete "{deleting.name}"? Your decisions remain in your journal.</Copy><Action label="Delete this setting" theme={theme} variant="danger" disabled={disabled} onPress={()=>void change(()=>api.remove(deleting.id,state!.generation),'Saved setting deleted.')}/><Action label="Keep setting" theme={theme} disabled={disabled} onPress={()=>setDeleting(null)}/></Card>}
  </>}
  {draft&&<Card theme={theme}><Copy kind="title" theme={theme}>{draft.id?'Edit saved setting':'New saved setting'}</Copy>
   <Field label="Name" value={draft.name} onChange={name=>patch({name})} max={80} theme={theme} disabled={disabled}/><Field label="Setting or domain" value={draft.domain} onChange={domain=>patch({domain})} max={100} theme={theme} disabled={disabled}/><Field label="Goal (optional)" value={draft.goal} onChange={goal=>patch({goal})} max={300} theme={theme} disabled={disabled} multiline/>
   <Action label={'Decision type: '+draft.category} theme={theme} disabled={disabled} onPress={()=>setTypes(!types)}/>{types&&SETTING_CATEGORIES.map(category=><Action key={category} label={category[0].toUpperCase()+category.slice(1)} theme={theme} selected={draft.category===category} disabled={disabled} onPress={()=>{patch({category});setTypes(false);}}/>)}
   {draft.aliases.map((alias,index)=><View key={index} style={ui.stack}><Field label={`Term ${index+1}`} value={alias.term} onChange={term=>patch({aliases:draft.aliases.map((item,at)=>at===index?{...item,term}:item)})} max={80} theme={theme} disabled={disabled}/><Field label={`Meaning ${index+1}`} value={alias.meaning} onChange={meaning=>patch({aliases:draft.aliases.map((item,at)=>at===index?{...item,meaning}:item)})} max={500} theme={theme} disabled={disabled} multiline/><Action label={`Remove term ${index+1}`} theme={theme} disabled={disabled} onPress={()=>patch({aliases:draft.aliases.filter((_,at)=>at!==index)})}/></View>)}
   <Action label="Add a term and meaning" theme={theme} disabled={disabled||draft.aliases.length>=12} onPress={()=>patch({aliases:[...draft.aliases,{term:'',meaning:''}]})}/><Action label="Save this setting" theme={theme} primary disabled={disabled||!draft.name.trim()||!draft.domain.trim()||draft.aliases.some(a=>!a.term.trim()||!a.meaning.trim())} onPress={()=>void change(()=>api.save({...draft,aliases:draft.aliases.map(a=>({...a}))}),'Saved setting updated.')}/><Action label="Cancel editor" theme={theme} disabled={busy} onPress={()=>setDraft(null)}/>
  </Card>}
 </ScrollView>
 <ActionMenu visible={!!menuFor} title={menuFor?.name??''} theme={theme} onClose={()=>setMenuFor(null)}>
  {menuFor&&<>
   <Copy theme={theme} kind="muted">{menuFor.domain}{menuFor.goal?' · '+menuFor.goal:''}</Copy>
   {menuFor.aliases.map(alias=><View key={alias.term} style={ui.smallStack}><Copy theme={theme}>{alias.term}</Copy><Copy theme={theme} kind="muted">{alias.meaning}</Copy></View>)}
   {!menuFor.aliases.length&&<Copy theme={theme} kind="muted">No saved meanings yet.</Copy>}
   {onApply&&<ListRow icon="git-compare-outline" label="Use in a comparison" theme={theme} disabled={disabled} onPress={()=>{const row=menuFor;setMenuFor(null);void apply(row);}}/>}
   <ListRow icon="create-outline" label="Edit saved setting" theme={theme} disabled={disabled} onPress={()=>{const row=menuFor;setMenuFor(null);edit(row);}}/>
   <ListRow icon="trash-outline" label="Delete saved setting" tone="danger" theme={theme} disabled={disabled} onPress={()=>{const row=menuFor;setMenuFor(null);setDeleting(row);}}/>
  </>}
 </ActionMenu>
 </>;
}
