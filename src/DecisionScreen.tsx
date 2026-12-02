import {useEffect,useRef,useState} from 'react';
import {BackHandler,FlatList,ScrollView,StyleSheet,View,type ScrollViewInstance} from 'react-native';
import {randomUUID} from 'expo-crypto';
import type {Theme} from './theme';
import {layout} from './theme';
import {secureStorage} from './secure-storage';
import {DecisionApi,DecisionApiError,assessCriteria,parseCriteria,type CreateDecisionInput,type DecisionRecord,type JournalPage,type DecisionStatus,type ReflectionInput,type JournalInput} from './decision-api';
import {Action,ActionMenu,Card,Choice,Copy,IconButton,ListRow,NavigationRow,StatusBanner,StatusDot,TopBar,ui,type StatusTone,type TopBarAction} from './components/native-ui';
import {FadeIn,useSkeleton} from './components/motion';
import {FormSkeleton,RowsSkeleton} from './components/Skeletons';
import {DecisionField,DecisionForm,decisionInput,emptyDecisionDraft,type DecisionDraft} from './components/DecisionForm';
import {applyDraftSetting,DecisionDraftRepository,type PendingDecisionCreate} from './decision-draft';
import {SettingsApi,SETTING_CATEGORIES,matchingSavedPriorities,type SavedSetting,type SettingCategory} from './settings-api';
import {SettingsTools} from './SettingsTools';
import {JournalFilters,journalStatusLabel,categoryLabel,type JournalFilterValue} from './components/JournalFilters';
import {ReminderSheet} from './components/ReminderSheet';
import {SavedPriorities} from './components/SavedPriorities';
import {useNativePushControls} from './use-native-push';
import {t,useLocale} from './i18n';
import {formatDate,formatDateTime} from './i18n/format';
import * as Notifications from 'expo-notifications';
import type {DiscoveryMood} from './core/types';
import type {DiscoveryAiInsight} from './core/contracts';

const deviceDrafts=new DecisionDraftRepository(secureStorage);
export const clearDecisionDeviceDraft=(userId:string)=>deviceDrafts.clear(userId);
type PendingCreate=PendingDecisionCreate;
interface Job {run:()=>Promise<unknown>;done:()=>Promise<void>;retrySafe:boolean;label:string}
export interface PersonalReflectionCue {insight:DiscoveryAiInsight;sourceQuestion:string}
export interface DecisionScreenProps {theme:Theme;api:DecisionApi;settingsApi:SettingsApi;userId:string;personalInsights?:PersonalReflectionCue[];initialDecisionId?:string;initialMode?:'compare'|'journal';sessionMood?:DiscoveryMood|null;onMoodChange?:(mood:DiscoveryMood|null)=>void;onExit?:()=>void}
export function DecisionScreen({theme,api,settingsApi,userId,personalInsights=[],initialDecisionId,initialMode='compare',sessionMood=null,onMoodChange,onExit}:DecisionScreenProps){
 const [surface,setSurface]=useState<'create'|'journal'|'detail'|'settings'>(initialDecisionId?'detail':initialMode==='journal'?'journal':'create'),[draft,setDraft]=useState<DecisionDraft>(emptyDecisionDraft),[record,setRecord]=useState<DecisionRecord|null>(null);
 const [formStep,setFormStep]=useState<0|1|2|3>(0);
 const [draftError,setDraftError]=useState('');
 const [formError,setFormError]=useState('');
 const [moreActions,setMoreActions]=useState(false);
 const [page,setPage]=useState<JournalPage|null>(null),[query,setQuery]=useState(''),[filter,setFilter]=useState<DecisionStatus|undefined>(),[category,setCategory]=useState<SettingCategory|undefined>(),[filters,setFilters]=useState(false),[searchOpen,setSearchOpen]=useState(false);
 const [showReminder,setShowReminder]=useState(false),[checkinMenu,setCheckinMenu]=useState(false),[confirmAbandon,setConfirmAbandon]=useState(false);
 const [checkinAsk,setCheckinAsk]=useState<string|null>(null),[checkinBusy,setCheckinBusy]=useState(false);
 const pushControls=useNativePushControls();
 useLocale();
 const [showPriority,setShowPriority]=useState(false),[priority,setPriority]=useState('');
 const appliedJournal=useRef<JournalInput>({});
 const [loading,setLoading]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[retry,setRetry]=useState<Job|null>(null),[needsReload,setNeedsReload]=useState(false),[pending,setPending]=useState<PendingCreate|null>(null),[deviceReady,setDeviceReady]=useState(false);
 const [choice,setChoice]=useState<string|null>(null),[showReflection,setShowReflection]=useState(false),[rating,setRating]=useState<number|null>(null),[notes,setNotes]=useState(''),[followups,setFollowups]=useState<ReflectionInput>({rating:3}),[extra,setExtra]=useState(''),[showExtra,setShowExtra]=useState(false),[confirmClear,setConfirmClear]=useState(false);
 const alive=useRef(true),locked=useRef(false),epoch=useRef(0),currentId=useRef(initialDecisionId??null),scroll=useRef<ScrollViewInstance>(null);
 const draftScope=useRef(deviceDrafts.scope(userId)),draftRef=useRef(draft),stepRef=useRef<0|1|2|3>(0),pendingRef=useRef<PendingCreate|null>(null);
 const report=(reason:unknown)=>{if(alive.current)setError(reason instanceof DecisionApiError?reason.message:reason instanceof Error?reason.message:t('decide.error'));};
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;epoch.current++;};},[]);
 useEffect(()=>{let mounted=true;void draftScope.current.load().then(({pending:saved,working})=>{
  if(!mounted)return;
  if(saved){pendingRef.current=saved;setPending(saved);if(saved.decisionId){currentId.current=saved.decisionId;setSurface('detail');void loadDecision(saved.decisionId);}}
  else if(working){draftRef.current=working.draft;stepRef.current=working.step;setDraft(working.draft);setFormStep(working.step);}
 }).catch(()=>{if(mounted)setError(t('decide.storageError'));}).finally(()=>{if(mounted)setDeviceReady(true);});return()=>{mounted=false;};},[userId]);
 useEffect(()=>{if(initialDecisionId)void loadDecision(initialDecisionId);else if(initialMode==='journal')void loadJournal();},[initialDecisionId,initialMode]);
 useEffect(()=>{scroll.current?.scrollTo({y:0,animated:false});},[surface,record?.id]);
 useEffect(()=>{const back=BackHandler.addEventListener('hardwareBackPress',()=>{
  if(locked.current)return true;
  if(surface==='settings')return false;
  if(choice){setChoice(null);return true;}if(showPriority){setShowPriority(false);return true;}if(showReflection){setShowReflection(false);return true;}if(showExtra){setShowExtra(false);return true;}
  if(surface==='detail'){setSurface('journal');void loadJournal();return true;}if(surface==='journal'){setSurface('create');return true;}
  if(surface==='create'&&formStep===0&&onExit){onExit();return true;}return false;
 });return()=>back.remove();},[surface,choice,showPriority,showReflection,showExtra,formStep,onExit]);
 function updateDraft(value:DecisionDraft){
  if(pendingRef.current)return;
  draftRef.current=value;setDraft(value);setFormError('');
  keepWorkingDraft(value,stepRef.current);
 }
 function updateStep(value:0|1|2|3){
  if(pendingRef.current)return;
  stepRef.current=value;setFormStep(value);setFormError('');
  keepWorkingDraft(draftRef.current,value);
 }
 function keepWorkingDraft(value:DecisionDraft,step:0|1|2|3){
  void draftScope.current.saveWorking(value,step).then(()=>{if(alive.current)setDraftError('');}).catch(()=>{if(alive.current)setDraftError(t('decide.draftError'));});
 }
 function primaryPress(){
  if(formStep<=1){updateStep(2);return;}
  if(formStep===2){updateStep(3);return;}
  setFormError('');
  try{const input=decisionInput(draftRef.current,randomUUID());void create(input);}
  catch(reason){setFormError(reason instanceof Error?reason.message:t('decide.reviewFirst'));}
 }
 async function loadDecision(id:string){
  const generation=++epoch.current;setLoading(true);setNeedsReload(true);setError('');currentId.current=id;setRecord(previous=>previous?.id===id?previous:null);
  try{const value=await api.get(id);if(alive.current&&generation===epoch.current){setRecord(value);setNeedsReload(false);setRetry(null);setChoice(null);setShowExtra(false);setExtra('');}}
  catch(reason){report(reason);}finally{if(alive.current&&generation===epoch.current)setLoading(false);}
 }
 async function loadJournal(offset=0,criteria=appliedJournal.current,keepPage=false){
  const generation=++epoch.current;setLoading(true);setError('');if(offset===0&&!keepPage)setPage(null);
  try{const value=await api.list({...criteria,offset});if(alive.current&&generation===epoch.current){setPage(value);setNeedsReload(false);}}
  catch(reason){report(reason);}finally{if(alive.current&&generation===epoch.current)setLoading(false);}
 }
 function applyJournal(value:JournalFilterValue){
  const criteria={query:query.trim(),status:value.status,category:value.category};appliedJournal.current=criteria;setFilter(value.status);setCategory(value.category);setFilters(false);void loadJournal(0,criteria);
 }
 function clearJournalFilters(){
  setQuery('');setFilter(undefined);setCategory(undefined);appliedJournal.current={};void loadJournal(0,{});
 }
 async function perform(job:Job){
  if(locked.current||!alive.current)return;locked.current=true;setBusy(true);setError('');setNotice('');
  try{await job.run();if(!alive.current)return;setRetry(null);setNeedsReload(false);setNotice(job.label);try{await job.done();}catch{if(alive.current){setNeedsReload(true);setNotice(t('decide.savedRefresh',{label:job.label}));}}}
  catch(reason){if(alive.current){report(reason);if(job.retrySafe&&!(reason instanceof DecisionApiError&&[400,403,404,409,413,415,422].includes(reason.status)))setRetry(job);else setNeedsReload(true);}}
  finally{locked.current=false;if(alive.current)setBusy(false);}
 }
 async function clearPending(){await clearDecisionDeviceDraft(userId);if(alive.current){draftScope.current=deviceDrafts.scope(userId);pendingRef.current=null;draftRef.current=emptyDecisionDraft();stepRef.current=0;setPending(null);setDraft(draftRef.current);setFormStep(0);setConfirmClear(false);setDraftError('');}}
 async function create(input:CreateDecisionInput){
  if(locked.current)return;locked.current=true;setBusy(true);setError('');
  // Freeze/persist before transport so an app restart can retry the original intent.
  let value:PendingCreate;
  try{value=await draftScope.current.begin(input);if(!alive.current)return;pendingRef.current=value;setPending(value);setDraftError('');}
  catch{report(new Error(t('decide.protectError')));return;}
  finally{locked.current=false;if(alive.current)setBusy(false);}
  await sendCreate(value!);
 }
 async function sendCreate(value:PendingCreate){
  let savedId:string;
  const scope=draftScope.current;
  await perform({run:async()=>{const result=await api.create(value.input);savedId=result.decisionId;const receipt={...value,decisionId:savedId};if(alive.current){pendingRef.current=receipt;setPending(receipt);}try{await scope.receipt(value,savedId);}catch{if(alive.current)setNotice(t('decide.receiptError'));}},done:async()=>{
   currentId.current=savedId!;setSurface('detail');const result=await api.get(savedId!);if(!alive.current)return;setRecord(result);setDraft(emptyDecisionDraft());await clearPending();
  },retrySafe:true,label:t('decide.savedNotice')});
 }
 async function reload(){setRetry(null);setNeedsReload(false);if(surface==='detail'&&currentId.current)await loadDecision(currentId.current);else if(surface==='journal')await loadJournal(page?.pagination.offset??0);}
 const disabled=busy||loading||needsReload||!!retry||!deviceReady;
 function openRecord(id:string){setSurface('detail');setShowReflection(false);setShowPriority(false);setPriority('');void loadDecision(id);}
 function copyRecord(withPriority=false){
  if(!record||pendingRef.current)return;
  const options=record.decision_options.map(option=>option.label);
  const criteria=parseCriteria(record.context as unknown as Record<string,unknown>,options);
  const copied:DecisionDraft={
   title:record.question,options,domain:record.context.domain??'',goal:record.context.goal??'',
   details:record.context.optionDetails??{},category:SETTING_CATEGORIES.find(category=>category===record.category),
   basis:withPriority||criteria.value?.comparisonBasis==='criteria'?'criteria':'journal',
   criteria:criteria.value?.criteria??[],expectedOutcome:record.expected_outcome??'',
  };
  const nextStep=withPriority?2:0;
  stepRef.current=nextStep;setFormStep(nextStep);updateDraft(copied);setSurface('create');
  setNotice(withPriority?t('decide.copiedPriority'):t('decide.copied'));
  setError('');setNeedsReload(false);
 }
 function applySetting(setting:SavedSetting,generation:number){
  if(locked.current||pendingRef.current)return;
  try{const next=applyDraftSetting(draftRef.current,setting,generation);updateDraft(next);updateStep(1);setSurface('create');setError('');setNotice(t('decide.settingApplied'));}catch(reason){report(reason);}
 }
 function applySavedPriority(setting:SavedSetting,generation:number){
  const current=draftRef.current;
  if(!alive.current||locked.current||pendingRef.current||current.appliedSetting||current.goal.trim()
   ||!matchingSavedPriorities([setting],current.domain,current.category).length)return false;
  updateDraft(applyDraftSetting(current,setting,generation));
  return true;
 }
 async function rememberPriority(){
  const domain=record?.context.domain,category=SETTING_CATEGORIES.find(item=>item===record?.category);
  if(!domain||!category||!priority.trim())return;
  const goal=priority.trim();
  await perform({run:()=>settingsApi.rememberPriority(domain,category,goal),done:async()=>{setShowPriority(false);setPriority('');},retrySafe:true,label:t('priority.saved')});
 }
 async function choose(){if(!record||!choice)return;const id=record.id,option=choice,label=record.decision_options.find(item=>item.id===option)?.label??'';await perform({run:()=>api.choose(id,option),done:async()=>{setChoice(null);const result=await api.get(id);if(alive.current){setRecord(result);if(result.status==='decided'&&pushControls&&pushControls.permission!=='granted')setCheckinAsk(label);}},retrySafe:true,label:t('decide.choiceSaved')});}
 /** The honest moment to offer a check-in: right after a choice is saved. */
 async function enableCheckin(){
  if(!checkinAsk||!record)return;
  const id=record.id;setCheckinBusy(true);setError('');
  try{
   const zone=(()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';}catch{return 'UTC';}})();
   await pushControls?.enable({timeZone:zone,quietStart:0,quietEnd:0},true);
   const os=await Notifications.getPermissionsAsync();
   if(os.status!=='granted'){setError(t('checkin.notificationsOff'));return;}
   await api.reminder(id,{enabled:true,dueAt:new Date(Date.now()+86400000).toISOString()});
   const result=await api.get(id);
   if(alive.current){setRecord(result);setNotice(t('checkin.tomorrowNotice'));}
  }catch(reason){report(reason);}
  finally{if(alive.current){setCheckinBusy(false);setCheckinAsk(null);}}
 }
 async function reflect(){if(!record||rating===null)return;const id=record.id,input={...followups,rating,notes};await perform({run:()=>api.reflect(id,input),done:async()=>{setShowReflection(false);const result=await api.get(id);if(alive.current)setRecord(result);},retrySafe:true,label:t('reflection.saved')});}
 async function scheduleAt(dueAt:string|null){if(!record)return;const id=record.id,input={enabled:dueAt!==null,dueAt};setShowReminder(false);await perform({run:()=>api.reminder(id,input),done:async()=>{const result=await api.get(id);if(alive.current)setRecord(result);},retrySafe:false,label:dueAt===null?t('checkin.offNotice'):t('checkin.scheduledNotice')});}
 async function schedule(days:number|null){await scheduleAt(days===null?null:new Date(Date.now()+days*86400000).toISOString());}
 async function abandon(){if(!record||record.status!=='open')return;const id=record.id;setConfirmAbandon(false);await perform({run:()=>api.abandon(id),done:async()=>{const result=await api.get(id);if(alive.current){setRecord(result);setMoreActions(false);}},retrySafe:false,label:t('decide.abandoned')});}
 async function refreshComparison(){if(!record)return;const id=record.id,revision=record.comparison_revision,extraLabel=showExtra?extra.trim():undefined;await perform({run:()=>api.refresh(id,revision,extraLabel),done:async()=>{const result=await api.get(id);if(alive.current){setRecord(result);setShowExtra(false);setExtra('');}},retrySafe:false,label:t('decide.refreshed')});}
 const savedPriorities=!!draft.domain.trim()&&!draft.goal.trim()&&!draft.appliedSetting&&<SavedPriorities api={settingsApi} domain={draft.domain} category={draft.category} theme={theme} disabled={disabled} onApply={applySavedPriority}/>;
 const showDecision=useSkeleton((loading&&!(surface==='journal'&&page))||!deviceReady),showSaving=useSkeleton(busy&&!!pending);
 const header=<View style={ui.stack}>
  {busy&&surface!=='create'&&<Copy theme={theme} live>{t('decide.saving')}</Copy>}
  {!!notice&&<StatusBanner theme={theme}>{notice}</StatusBanner>}
  {!!draftError&&surface==='create'&&!pending&&<Card theme={theme}><Copy theme={theme} live>{draftError}</Copy><Action label={t('decide.retryDraft')} theme={theme} disabled={busy||!deviceReady} onPress={()=>keepWorkingDraft(draftRef.current,stepRef.current)}/></Card>}
  {!!error&&<Card theme={theme}><StatusBanner theme={theme} tone="danger">{error}</StatusBanner>{retry&&<Action label={t('decide.retrySame')} theme={theme} primary disabled={busy||loading} onPress={()=>void perform(retry)}/>}<Action label={t('decide.reload')} theme={theme} disabled={busy||loading} onPress={()=>void reload()}/></Card>}
  {needsReload&&!error&&<Action label={t('decide.refresh')} theme={theme} disabled={busy||loading} onPress={()=>void reload()}/>}
  {showDecision&&surface!=='journal'&&(surface==='create'?<FormSkeleton theme={theme}/>:<RowsSkeleton theme={theme} count={5}/>)}
 </View>;
 const barTitle=surface==='journal'?t('decide.title.journal'):surface==='detail'?t('decide.title.detail'):surface==='settings'?t('decide.title.settings'):t('decide.title.create');
 const barActions:readonly TopBarAction[]=surface==='journal'?[{icon:'search-outline',label:t('decide.search'),active:searchOpen,disabled:busy||loading,onPress:()=>setSearchOpen(open=>!open)},{icon:'funnel-outline',label:t('decide.filter'),active:!!filter||!!category,disabled:busy||loading,onPress:()=>setFilters(true)}]:surface==='create'?[{icon:'bookmark-outline',label:t('decide.savedSettings'),disabled:busy||!deviceReady||!!pending,onPress:()=>setSurface('settings')}]:[];
 if(surface==='settings')return <View style={{flex:1}}><TopBar theme={theme} title={barTitle} onBack={()=>setSurface('create')}/><SettingsTools theme={theme} api={settingsApi} onApply={applySetting} onBack={()=>setSurface('create')}/></View>;
 return <View style={{flex:1}}>
  <TopBar theme={theme} title={barTitle} onBack={surface==='detail'?()=>{setSurface('journal');void loadJournal();}:undefined} actions={barActions}/>
  {surface==='journal'?<FlatList data={page?.decisions??[]} keyExtractor={item=>item.id} refreshing={loading&&!showDecision} onRefresh={()=>{if(!busy&&!loading)void loadJournal(0,appliedJournal.current,true);}} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={[ui.pageScroll,ui.pageContent]}
   ListHeaderComponent={<View style={ui.stack}>{header}{searchOpen&&<View style={styles.searchRow}><View style={styles.searchField}><DecisionField hideLabel autoFocus returnKeyType="search" label={t('decide.search')} placeholder={t('decide.searchPlaceholder')} value={query} onChange={setQuery} onSubmitEditing={()=>applyJournal({status:filter,category})} theme={theme} maxLength={120}/></View><IconButton icon="search" label={t('decide.search')} theme={theme} disabled={busy||loading} onPress={()=>applyJournal({status:filter,category})}/></View>}{!!(filter||category)&&<Copy theme={theme} kind="muted">{[filter?t(journalStatusLabel[filter]):null,category?categoryLabel(category):null].filter(Boolean).join(' · ')}</Copy>}</View>}
   ListEmptyComponent={showDecision?<RowsSkeleton theme={theme} count={5}/>:!loading&&!error?<Card theme={theme}><Copy theme={theme} kind="title">{appliedJournal.current.query||filter||category?t('decide.noMatches'):t('decide.empty')}</Copy>{appliedJournal.current.query||filter||category?<Action label={t('decide.clearFilters')} theme={theme} primary onPress={clearJournalFilters}/>:<Action label={t('decide.start')} theme={theme} primary onPress={()=>setSurface('create')}/>}</Card>:undefined}
   renderItem={({item})=><NavigationRow label={item.question} theme={theme} disabled={busy||loading} onPress={()=>openRecord(item.id)}><View style={styles.entryMeta}><StatusDot tone={journalTone[item.status]} theme={theme}/><Copy theme={theme} kind="caption">{formatDate(item.created_at)} · {t(journalStatusLabel[item.status])}</Copy></View></NavigationRow>}
   ListFooterComponent={page&&(page.pagination.offset>0||page.pagination.nextOffset!==null)?<View style={ui.stack}><Copy theme={theme} kind="caption">{t('decide.showing',{from:page.pagination.offset+1,to:page.pagination.offset+page.decisions.length,total:page.pagination.total})}</Copy><View style={ui.row}>{page.pagination.offset>0&&<Action label={t('common.previous')} theme={theme} disabled={loading} onPress={()=>void loadJournal(Math.max(0,page.pagination.offset-page.pagination.limit))}/>}{page.pagination.nextOffset!==null&&<Action label={t('common.next')} theme={theme} disabled={loading} onPress={()=>void loadJournal(page.pagination.nextOffset!)}/>}</View></View>:undefined}/>
  :<ScrollView ref={scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={[ui.pageScroll,ui.pageContent]}>
   {header}
   {surface==='create'&&pending?showSaving?<FormSkeleton theme={theme} fields={2}/>:<Card theme={theme}><Copy theme={theme} kind="title">{pending.decisionId?t('decide.savedTitle'):t('decide.unsavedTitle')}</Copy><Copy theme={theme}>{pending.input.options.join(' · ')}</Copy><Copy theme={theme} kind="muted">{pending.decisionId?t('decide.savedBody'):needsReload?t('decide.reviewBody'):t('decide.retryBody')}</Copy><Action label={pending.decisionId?t('decide.openSaved'):t('decide.retryExact')} theme={theme} primary disabled={busy||loading||!deviceReady||needsReload&&!pending.decisionId} onPress={()=>pending.decisionId?openRecord(pending.decisionId):void sendCreate(pending)}/><Action label={t('decide.discardDraft')} theme={theme} disabled={busy||loading} onPress={()=>setConfirmClear(true)}/>{confirmClear&&<><Copy theme={theme}>{t('decide.discardBody')}</Copy><Action label={t('decide.clearDraft')} theme={theme} disabled={busy} onPress={()=>void clearPending().then(()=>{setNeedsReload(false);setRetry(null);setError('');}).catch(report)}/><Action label={t('decide.keepDraft')} theme={theme} disabled={busy} onPress={()=>setConfirmClear(false)}/></>}</Card>:surface==='create'&&!showDecision&&<FadeIn>{personalInsights.length>0&&<Card theme={theme}><Copy theme={theme} kind="title">{t('decide.notes.title')}</Copy><Copy theme={theme} kind="muted">{t('decide.notes.body')}</Copy>{personalInsights.slice(0,3).map(item=><View key={item.insight.id} style={ui.smallStack}><Copy theme={theme}>{item.insight.statement}</Copy><Copy theme={theme} kind="caption">{t('decide.notes.from',{question:item.sourceQuestion})}</Copy></View>)}</Card>}<DecisionForm theme={theme} api={api} savedPriorities={savedPriorities} draft={draft} sessionMood={sessionMood} onMoodChange={onMoodChange} step={formStep} onStepChange={updateStep} onChange={updateDraft} onCreate={input=>void create(input)} disabled={disabled} error={formError} pinned onStageChange={()=>scroll.current?.scrollTo({y:0,animated:false})}/></FadeIn>}
   {surface==='detail'&&record&&<>
    <Copy theme={theme} kind="hero">{record.question}</Copy>
    <Copy theme={theme} kind="muted">{record.context.domain??t(`cat.${record.category}`)}{record.context.goal?' · '+record.context.goal:''}</Copy>
    {record.status==='abandoned'&&<Copy theme={theme}>{t('decide.setAside')}</Copy>}
    <DecisionEvidence theme={theme} record={record} disabled={disabled||!!pending} onRefresh={()=>void refreshComparison()} onCopy={()=>copyRecord()} onPrioritize={()=>copyRecord(true)}/>
    <Copy theme={theme} kind="title">{t('decide.options')}</Copy>
    {record.decision_options.map(option=><View key={option.id} style={ui.smallStack}>{record.status==='open'?<Choice label={option.label} theme={theme} selected={choice===option.id} disabled={disabled} onPress={()=>setChoice(option.id)}/>:<><Copy theme={theme} kind="title">{option.label}</Copy>{record.selected_option_id===option.id&&<Copy theme={theme}>{t('decide.yourChoice')}</Copy>}</>}{!!record.context.optionDetails?.[option.label]&&<Copy theme={theme} kind="muted">{record.context.optionDetails[option.label]}</Copy>}</View>)}
    {choice&&<Card theme={theme}><Copy theme={theme}>{t('decide.saveChoice',{label:record.decision_options.find(o=>o.id===choice)?.label??''})}</Copy><Action label={t('decide.saveMyChoice')} theme={theme} primary disabled={disabled} onPress={()=>void choose()}/><Action label={t('decide.keepDeciding')} theme={theme} disabled={disabled} onPress={()=>setChoice(null)}/></Card>}
    {(record.status==='decided'||record.status==='reflected')&&!!record.context.domain&&SETTING_CATEGORIES.some(category=>category===record.category)&&
     (showPriority?<Card theme={theme}>
      <DecisionField label={t('priority.whatMattered')} placeholder={t('priority.placeholder')} value={priority} onChange={setPriority} theme={theme} maxLength={80} disabled={disabled}/>
      <Copy theme={theme} kind="muted">{t('priority.reuse',{domain:record.context.domain})}</Copy>
      <Action label={t('priority.save')} theme={theme} primary disabled={disabled||!priority.trim()} onPress={()=>void rememberPriority()}/>
      <Action label={t('priority.cancel')} theme={theme} disabled={disabled} onPress={()=>setShowPriority(false)}/>
     </Card>:<ListRow icon="bookmark-outline" label={t('priority.remember')} description={t('priority.rememberDesc')} theme={theme} divider disabled={disabled} onPress={()=>{setPriority(record.context.goal?.length&&record.context.goal.length<=80?record.context.goal:'');setShowPriority(true);}}/>)}
    {record.status==='decided'&&<Card theme={theme}><Action label={showReflection?t('reflection.cancel'):t('reflection.start')} theme={theme} primary disabled={disabled} onPress={()=>{setShowReflection(!showReflection);setRating(null);setNotes('');setFollowups({rating:3});}}/>
     {showReflection&&<View style={ui.stack}><Copy theme={theme} kind="title">{t('reflection.title')}</Copy>{personalInsights.length>0&&<View style={ui.smallStack}><Copy theme={theme} kind="caption">{t('reflection.notes.prompts')}</Copy>{personalInsights.slice(0,3).map(item=><Card key={item.insight.id} theme={theme}><Copy theme={theme}>{item.insight.statement}</Copy><Copy theme={theme} kind="muted">{t('decide.notes.from',{question:item.sourceQuestion})}</Copy><Copy theme={theme} kind="caption">{t('reflection.notes.prompt')}</Copy></Card>)}</View>}<View style={ui.row}>{[1,2,3,4,5].map(value=><Action key={value} label={String(value)} hint={t('reflection.outOf',{value})} theme={theme} selected={rating===value} disabled={disabled} onPress={()=>setRating(value)}/>)}</View><Copy theme={theme} kind="muted">{t('reflection.scale')}</Copy>{(['wouldRepeat','hasRegrets','wouldRecommend','wouldChooseAgain'] as const).map(key=><View key={key} style={ui.smallStack}><Copy theme={theme}>{t(`reflection.${key}`)}</Copy><View style={ui.row}>{([true,false,null] as const).map(value=><Action key={String(value)} label={value===null?t('reflection.skip'):value?t('reflection.yes'):t('reflection.no')} theme={theme} selected={(followups[key]??null)===value} disabled={disabled} onPress={()=>setFollowups({...followups,[key]:value})}/>)}</View></View>)}<DecisionField label={t('reflection.notes')} value={notes} onChange={setNotes} theme={theme} maxLength={500} multiline/><Action label={t('reflection.save')} theme={theme} primary disabled={disabled||rating===null} onPress={()=>void reflect()}/></View>}
    </Card>}
    {record.status==='decided'&&<Card theme={theme} style={{paddingVertical:4,gap:0}}>
     <ListRow icon="alarm-outline" label={t('checkin.title')} description={record.reminder_enabled&&record.reflection_due_at?t('checkin.scheduled',{date:formatDateTime(record.reflection_due_at)}):t('checkin.none')} dot={record.reminder_enabled?'due':undefined} theme={theme} disabled={disabled} onPress={()=>setCheckinMenu(true)}/>
    </Card>}
    <ListRow icon="ellipsis-horizontal-circle-outline" label={t('decide.moreActions')} description={t('decide.moreDesc')} theme={theme} disabled={busy} onPress={()=>setMoreActions(true)}/>
    {record.decision_reflections.map((reflection,index)=><Card key={index} theme={theme}><Copy theme={theme} kind="title">{t('reflection.yourReflection')}</Copy><Copy theme={theme}>{t('reflection.outOfFive',{rating:reflection.rating})}</Copy>{!!reflection.notes&&<Copy theme={theme}>{reflection.notes}</Copy>}</Card>)}
   </>}
   {surface==='detail'&&!record&&!loading&&<Action label={t('decide.openJournal')} theme={theme} primary onPress={()=>{setSurface('journal');void loadJournal();}}/>}
  </ScrollView>}
  {surface==='create'&&!pending&&<View style={[ui.pageFooter,{backgroundColor:theme.surface,borderColor:theme.line}]}>
   <View style={ui.pageFooterContent}>
    <Action label={formStep===3?t('decide.compareOptions'):t('act.continue')} theme={theme} primary disabled={disabled||(formStep<=1&&draft.options.filter(option=>option.trim()).length<2)} onPress={primaryPress}/>
   </View>
  </View>}
  <JournalFilters visible={filters} theme={theme} value={{status:filter,category}} disabled={busy||loading} onClose={()=>setFilters(false)} onApply={applyJournal}/>
  <ReminderSheet visible={showReminder} dueAt={record?.reflection_due_at??null} theme={theme} busy={busy} onClose={()=>setShowReminder(false)} onSave={dueAt=>void scheduleAt(dueAt)}/>

  <ActionMenu visible={confirmAbandon} title={t('decide.abandonTitle')} theme={theme} onClose={()=>{if(!busy)setConfirmAbandon(false);}}><Copy theme={theme}>{t('decide.abandonBody')}</Copy><Action label={t('decide.letGo')} theme={theme} primary busy={busy} onPress={()=>void abandon()}/><Action label={t('decide.keepDeciding')} theme={theme} disabled={busy} onPress={()=>setConfirmAbandon(false)}/></ActionMenu>
  <ActionMenu visible={moreActions} title={t('decide.actionsTitle')} theme={theme} onClose={()=>{if(!busy){setMoreActions(false);setShowExtra(false);}}} footer={<Action label={t('common.done')} theme={theme} variant="quiet" disabled={busy} onPress={()=>{setMoreActions(false);setShowExtra(false);}}/>}>
   {record?.status==='open'&&<>
    <ListRow icon="refresh-outline" label={t('decide.refreshComparison')} description={t('decide.refreshDesc')} theme={theme} divider disabled={disabled} onPress={()=>{setMoreActions(false);void refreshComparison();}}/>
    {record.decision_options.length<8&&<ListRow icon="add-circle-outline" label={showExtra?t('decide.hideExtra'):t('decide.compareOneMore')} theme={theme} divider disabled={disabled} onPress={()=>setShowExtra(!showExtra)}/>}
    {showExtra&&<View style={ui.smallStack}><DecisionField label={t('decide.extraOption')} value={extra} onChange={setExtra} theme={theme} maxLength={80}/><Action label={t('decide.addAndRefresh')} theme={theme} primary disabled={disabled||!extra.trim()} onPress={()=>{setMoreActions(false);setShowExtra(false);void refreshComparison();}}/></View>}
   </>}
   <ListRow icon="copy-outline" label={t('decide.copyComparison')} description={t('decide.copyDesc')} theme={theme} divider disabled={disabled||!!pending} onPress={()=>{setMoreActions(false);copyRecord();}}/>
   {record?.status==='open'&&<ListRow icon="arrow-undo-outline" label={t('decide.letGo')} description={t('decide.letGoDesc')} theme={theme} divider tone="danger" disabled={disabled} onPress={()=>{setMoreActions(false);setConfirmAbandon(true);}}/>}
   <ListRow icon="albums-outline" label={t('decide.backToJournal')} theme={theme} disabled={busy} onPress={()=>{setMoreActions(false);setSurface('journal');void loadJournal();}}/>
  </ActionMenu>
  <ActionMenu visible={checkinMenu} title={t('checkin.title')} theme={theme} onClose={()=>setCheckinMenu(false)}>
   <Copy theme={theme} kind="muted">{record?.reminder_enabled&&record.reflection_due_at?t('checkin.scheduled',{date:formatDateTime(record.reflection_due_at)}):t('checkin.noneSentence')}</Copy>
   <ListRow icon="sunny-outline" label={t('checkin.tomorrow')} theme={theme} divider disabled={disabled} onPress={()=>{setCheckinMenu(false);void schedule(1);}}/>
   <ListRow icon="calendar-outline" label={t('checkin.nextWeek')} theme={theme} divider disabled={disabled} onPress={()=>{setCheckinMenu(false);void schedule(7);}}/>
   <ListRow icon="time-outline" label={t('checkin.pickDate')} theme={theme} divider disabled={disabled} onPress={()=>{setCheckinMenu(false);setShowReminder(true);}}/>
   {record?.reminder_enabled&&<ListRow icon="notifications-off-outline" label={t('checkin.turnOff')} theme={theme} disabled={disabled} onPress={()=>{setCheckinMenu(false);void schedule(null);}}/>}
  </ActionMenu>
  <ActionMenu visible={!!checkinAsk} title={t('checkin.askTitle')} theme={theme} onClose={()=>{if(!checkinBusy)setCheckinAsk(null);}} footer={
   <>
    <Action label={t('checkin.enable')} theme={theme} primary busy={checkinBusy} disabled={checkinBusy} onPress={()=>void enableCheckin()}/>
    <Action label={t('checkin.notNow')} theme={theme} disabled={checkinBusy} onPress={()=>setCheckinAsk(null)}/>
   </>
  }>
   <Copy theme={theme}>{t('checkin.askBody')}</Copy>
  </ActionMenu>
 </View>;
}
function DecisionEvidence({theme,record,disabled,onRefresh,onCopy,onPrioritize}:{theme:Theme;record:DecisionRecord;disabled:boolean;onRefresh:()=>void;onCopy:()=>void;onPrioritize:()=>void}){
 const [expanded,setExpanded]=useState(false),saved=record.saved_explanation;
 useLocale();
 if(saved.state!=='saved')return <Card theme={theme}><Copy theme={theme} kind="title">{record.status==='open'?t('evidence.refreshTitle'):t('evidence.reviewTitle')}</Copy><Action label={record.status==='open'?t('evidence.loadCurrent'):t('evidence.reviewCopy')} theme={theme} disabled={disabled} onPress={record.status==='open'?onRefresh:onCopy}/></Card>;
 const snapshot=saved.snapshot,parsed=parseCriteria(record.context as unknown as Record<string,unknown>,record.decision_options.map(o=>o.label));
 const assessment=snapshot.basis==='criteria'&&parsed.value?.criteria?assessCriteria(parsed.value.criteria,record.decision_options.map(o=>o.label)):null;
 const insufficient=snapshot.evidenceState==='insufficient'||snapshot.coldStart;
 return <Card theme={theme}><Copy theme={theme} kind="title">{assessment?assessment.outcome==='winner'?t('evidence.winner',{leader:assessment.leader??''}):assessment.outcome==='tie'?t('evidence.tie'):t('evidence.moreInfo'):insufficient?t('evidence.noMatch'):t('evidence.basedOn')}</Copy>
  {!assessment&&insufficient&&<><Copy theme={theme}>{t('evidence.priorityPrompt')}</Copy><Action label={t('evidence.comparePriority')} theme={theme} primary disabled={disabled} onPress={onPrioritize}/></>}
  {expanded&&<Copy theme={theme} kind="muted">{assessment?t('evidence.criteriaNote'):t('evidence.historyNote')}</Copy>}
  <Action label={expanded?t('evidence.hideReasoning'):t('evidence.seeReasoning')} theme={theme} onPress={()=>setExpanded(!expanded)}/>
  {expanded&&snapshot.options.map(option=><View key={option.label} style={ui.smallStack}><Copy theme={theme} kind="title">{option.label}</Copy>{option.reasons.map((reason,index)=><Copy key={index} theme={theme}>{reason}</Copy>)}{!assessment&&<Copy theme={theme} kind="muted">{t('evidence.counts',{preferences:option.sourceCounts.preferences,decisions:option.sourceCounts.decisions,reflections:option.sourceCounts.reflections})}</Copy>}{option.warning&&<Copy theme={theme}>{t('evidence.warning')}</Copy>}</View>)}
  {expanded&&<Copy theme={theme} kind="muted">{t('evidence.savedOn',{date:formatDateTime(snapshot.scoredAt),revision:record.comparison_revision})}</Copy>}
 </Card>;
}

const journalTone:Record<DecisionStatus,StatusTone>={open:'pending',decided:'done',reflected:'done',abandoned:'skipped'};
const styles=StyleSheet.create({
 scrollContent:{paddingHorizontal:layout.gutter,paddingTop:layout.space.sm,paddingBottom:layout.space.md,gap:layout.space.md,maxWidth:layout.maxWidth,width:'100%',alignSelf:'center'},
 footer:{borderTopWidth:1,paddingHorizontal:layout.gutter,paddingVertical:layout.space.sm},
 footerContent:{width:'100%',maxWidth:layout.maxWidth,alignSelf:'center'},
 searchRow:{flexDirection:'row',alignItems:'center',gap:layout.space.sm},
 searchField:{flex:1,minWidth:0},
 entryMeta:{flexDirection:'row',alignItems:'center',gap:6},
});
