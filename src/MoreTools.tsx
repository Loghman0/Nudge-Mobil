import {useEffect,useRef,useState} from 'react';
import {NoteReview} from './components/NoteReview';
import {MonthlyRecap} from './components/MonthlyRecap';
import {BackHandler,ScrollView,Share,StyleSheet,TextInput,View,type ScrollViewInstance} from 'react-native';
import {MoreApi,MoreApiError,type BeliefPage,type CircleDetail,type CircleSummary,type EarlierState,type Evidence,type MemoryPage,type Outcomes,type DecisionActivity,type PreferenceTimeline} from './more-api';
import {Action,Card,Copy,ListRow,StatusBanner,ui} from './components/native-ui';
import {useSkeleton} from './components/motion';
import {RowsSkeleton} from './components/Skeletons';
import {PhoneNotificationSettings} from './components/PhoneNotificationSettings';
import {useNativePushControls} from './use-native-push';
import {layout,type Theme} from './theme';
import {t,useLocale} from './i18n';
import {formatDate} from './i18n/format';
type Page='recap'|'notes'|'home'|'circles'|'circle'|'earlier'|'beliefs'|'memories'|'outcomes'|'activity'|'timeline';
type Editor={kind:'memory';id:string;content:string;type:string}|{kind:'belief';id:string;polarity:'like'|'dislike'|'neutral';note:string}|{kind:'forget';id:string}|{kind:'deleteMemory';id:string}|{kind:'deleteCircle'};
export interface MoreToolsProps{theme:Theme;api:MoreApi;userId:string;onOpenDecision?:(id:string)=>void;onFoundation?:()=>void;onExit?:()=>void}
function Field({label,value,onChange,maxLength,theme,multiline=false,disabled=false}:{label:string;value:string;onChange:(v:string)=>void;maxLength:number;theme:Theme;multiline?:boolean;disabled?:boolean}){
 return <View style={ui.smallStack}><Copy theme={theme}>{label}</Copy><TextInput accessibilityLabel={label} value={value} onChangeText={onChange} maxLength={maxLength} multiline={multiline} editable={!disabled} autoCapitalize="sentences" style={[ui.input,{backgroundColor:theme.card,borderColor:theme.controlLine,color:theme.text}]}/></View>;
}
function dateInZone(value:string,timeZone:string){try{return formatDate(value,{timeZone,year:'numeric',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'});}catch{return value;}}
function ActivityView({activity,theme}:{activity:DecisionActivity;theme:Theme}){
 useLocale();
 const [periodPage,setPeriodPage]=useState(0),[details,setDetails]=useState(false);
 useEffect(()=>{setPeriodPage(0);},[activity.asOf]);
 const periods=[...activity.buckets].reverse(),shown=periods.slice(periodPage*4,periodPage*4+4),total=activity.buckets.reduce((sum,bucket)=>sum+bucket.count,0),maximum=Math.max(1,...activity.buckets.map(bucket=>bucket.count));
 const date=(value:string)=>formatDate(value,{timeZone:activity.timeZone,month:'short',day:'numeric'});
 return <View style={ui.stack}>
  <Copy theme={theme} kind="muted">{t('more.recorded',{count:total,unit:total===1?t('more.decision'):t('more.decisions')})}</Copy>
  {!total&&<Copy theme={theme}>{activity.sampleSize?t('more.noSampled'):t('more.noDecisions')}</Copy>}
  {shown.map(bucket=><View key={bucket.start} style={ui.smallStack}>
   <View style={ui.row}><View style={{flexGrow:1}}><Copy theme={theme}>{date(bucket.start)} – {date(new Date(Date.parse(bucket.endExclusive)-1).toISOString())}</Copy></View><Copy theme={theme}>{bucket.count}</Copy></View>
   <View accessible={false} style={[styles.activityTrack,{backgroundColor:theme.selection}]}><View style={[styles.activityBar,{backgroundColor:theme.accent,width:`${bucket.count/maximum*100}%`}]}/></View>
  </View>)}
  <View style={ui.row}><Action label={t('more.newerPeriods')} theme={theme} disabled={periodPage===0} onPress={()=>setPeriodPage(value=>value-1)}/><Action label={t('more.olderPeriods')} theme={theme} disabled={(periodPage+1)*4>=periods.length} onPress={()=>setPeriodPage(value=>value+1)}/></View>
  <Action label={details?t('more.hideCounts'):t('more.aboutCounts')} theme={theme} onPress={()=>setDetails(!details)}/>
  {details&&<View style={ui.smallStack}><Copy theme={theme} kind="muted">{t('more.countsBody',{sample:activity.sampleSize,limit:activity.sampleLimit})}</Copy><Copy theme={theme} kind="muted">{t('more.updated',{date:dateInZone(activity.asOf,activity.timeZone),zone:activity.timeZone})}</Copy><Copy theme={theme} kind="muted">{t('more.window',{start:dateInZone(activity.windowStart,activity.timeZone),end:dateInZone(activity.windowEndExclusive,activity.timeZone)})}</Copy>{activity.sampleCapped&&<Copy theme={theme} kind="muted">{t('more.olderOutside')}</Copy>}</View>}
 </View>;
}
export function MoreTools({theme,api,userId,onOpenDecision,onFoundation,onExit}:MoreToolsProps){
 useLocale();
 const push=useNativePushControls();
 const [showMore,setShowMore]=useState(false);
 const [page,setPage]=useState<Page>('home'),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[blocked,setBlocked]=useState(false);
 const [circles,setCircles]=useState<CircleSummary[]>([]),[detail,setDetail]=useState<CircleDetail|null>(null),[earlier,setEarlier]=useState<EarlierState|null>(null),[beliefs,setBeliefs]=useState<BeliefPage|null>(null),[memories,setMemories]=useState<MemoryPage|null>(null),[outcomes,setOutcomes]=useState<Outcomes|null>(null);
 const [timeline,setTimeline]=useState<PreferenceTimeline|null>(null);
 const [circleId,setCircleId]=useState(''),[name,setName]=useState(''),[invite,setInvite]=useState(''),[showCreate,setShowCreate]=useState(false),[showJoin,setShowJoin]=useState(false),[showPoll,setShowPoll]=useState(false),[showCircleControls,setShowCircleControls]=useState(false);
 const [question,setQuestion]=useState(''),[options,setOptions]=useState(['','']),[query,setQuery]=useState(''),[activeQuery,setActiveQuery]=useState(''),[offset,setOffset]=useState(0),[editor,setEditor]=useState<Editor|null>(null),[confirmation,setConfirmation]=useState(''),[evidence,setEvidence]=useState<{id:string;rows:Evidence[]}|null>(null);
 const mounted=useRef(true),locked=useRef(false),epoch=useRef(0),scroll=useRef<ScrollViewInstance>(null);
 const disabled=busy||blocked;
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;epoch.current++;};},[]);
 useEffect(()=>{scroll.current?.scrollTo({y:0,animated:false});},[page]);
 function back(){
  if(locked.current)return true;
  if(editor){setEditor(null);return true;}if(evidence){setEvidence(null);return true;}if(showPoll){setShowPoll(false);return true;}if(showCircleControls){setShowCircleControls(false);return true;}
  if(page==='circle'){void open('circles');return true;}if(page==='activity'||page==='recap'){void open('outcomes');return true;}if(page==='timeline'){void open('earlier');return true;}if(page!=='home'){epoch.current++;setPage('home');setError('');setNotice('');setBlocked(false);return true;}if(onExit){onExit();return true;}return false;
 }
 useEffect(()=>{const listener=BackHandler.addEventListener('hardwareBackPress',back);return()=>listener.remove();},[page,editor,evidence,showPoll,showCircleControls]);
 function report(e:unknown){if(mounted.current)setError(e instanceof MoreApiError?e.message:t('more.error'));}
 async function fetchPage(target:Page,id=circleId,q=activeQuery,at=offset){
  const request=++epoch.current;
  if(target==='circles'){const value=await api.circles();if(mounted.current&&request===epoch.current)setCircles(value.circles);}
  if(target==='circle'){const value=await api.circle(id);if(mounted.current&&request===epoch.current)setDetail(value);}
  if(target==='earlier'){const value=await api.earlier();if(mounted.current&&request===epoch.current)setEarlier(value);}
  if(target==='beliefs'){const value=await api.beliefs(q,at);if(mounted.current&&request===epoch.current)setBeliefs(value);}
  if(target==='memories'){const value=await api.memories(q,at);if(mounted.current&&request===epoch.current)setMemories(value);}
  if(target==='outcomes'||target==='activity'){const value=await api.outcomes();if(mounted.current&&request===epoch.current)setOutcomes(value);}
  if(target==='timeline'){const value=await api.timeline();if(mounted.current&&request===epoch.current)setTimeline(value);}
 }
 async function open(target:Page,id='',q='',at=0){
  if(locked.current)return;locked.current=true;setBusy(true);setError('');setNotice('');setEditor(null);setEvidence(null);setPage(target);setCircleId(id);setOffset(at);setActiveQuery(q);setQuery(q);setShowCircleControls(false);setShowPoll(false);
  try{await fetchPage(target,id,q,at);if(mounted.current)setBlocked(false);}catch(e){report(e);}finally{locked.current=false;if(mounted.current)setBusy(false);}
 }
 async function reload(){
  if(locked.current)return;locked.current=true;setBusy(true);setError('');setNotice('');
  try{await fetchPage(page);if(mounted.current){setBlocked(false);setEditor(null);setEvidence(null);}}catch(e){report(e);}finally{locked.current=false;if(mounted.current)setBusy(false);}
 }
 async function change(run:()=>Promise<unknown>,message:string,nextPage:Page=page,nextId=circleId,onSuccess?:()=>void){
  if(locked.current||blocked||!mounted.current)return;locked.current=true;setBusy(true);setError('');setNotice('');
  try{
   await run();if(!mounted.current)return;onSuccess?.();setEditor(null);setConfirmation('');setPage(nextPage);setCircleId(nextId);setNotice(message);
   try{await fetchPage(nextPage,nextId);if(mounted.current)setBlocked(false);}catch(e){if(mounted.current){setBlocked(true);setNotice(t('more.maybeSaved'));}report(e);}
  }catch(e){if(mounted.current)setBlocked(true);report(e);}finally{locked.current=false;if(mounted.current)setBusy(false);}
 }
 async function shareInvite(){if(!detail?.circle.invite_code)return;try{await Share.share({message:t('more.shareMessage',{code:detail.circle.invite_code})});}catch{setError(t('more.shareError'));}}
 async function inspect(id:string){if(locked.current)return;locked.current=true;setBusy(true);setError('');try{const value=await api.evidence(id);if(mounted.current)setEvidence({id,rows:value.evidence});}catch(e){report(e);}finally{locked.current=false;if(mounted.current)setBusy(false);}}
 const showTools=useSkeleton(busy&&page!=='notes'&&page!=='recap');
 const title={recap:t('more.title.recap'),notes:t('more.title.notes'),home:t('more.title.home'),circles:t('more.title.circles'),circle:detail?.circle.name??t('more.title.circle'),earlier:t('more.title.earlier'),beliefs:t('more.title.beliefs'),memories:t('more.title.memories'),outcomes:t('more.title.outcomes'),activity:t('more.title.activity'),timeline:t('more.title.timeline')}[page];
 return <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={ui.pageScroll}><View style={ui.pageContent}>
  {page!=='home'&&<Action label={page==='circle'?t('more.backCircles'):page==='activity'||page==='recap'?t('more.backOutcomes'):page==='timeline'?t('more.backEarlier'):t('more.backTools')} theme={theme} disabled={busy} onPress={back}/>}
  {page!=='home'&&<Copy theme={theme} kind="hero">{title}</Copy>}
  {!!notice&&<StatusBanner theme={theme}>{notice}</StatusBanner>}
  {!!error&&<Card theme={theme}><StatusBanner theme={theme} tone="danger">{error}</StatusBanner>{blocked&&<Copy theme={theme} kind="muted">{t('more.maybeSaved')}</Copy>}<Action label={t('more.reloadData')} theme={theme} disabled={busy} onPress={()=>void reload()}/></Card>}
  {!!error&&((page==='activity'&&!!outcomes?.activity)||(page==='timeline'&&!!timeline))&&<Copy theme={theme} kind="muted">{t('more.showingLast')}</Copy>}
  {showTools&&<RowsSkeleton theme={theme} count={5}/>}
  {page==='home'&&<View style={ui.stack}>
   <Card theme={theme} style={ui.rowCard}>{([['memories','library-outline',t('more.memoryLibrary'),t('more.memoryLibraryDesc')],['outcomes','stats-chart-outline',t('more.title.outcomes'),t('more.outcomesDesc')],['circles','people-outline',t('more.title.circles'),t('more.circlesDesc')]] as const).map(([target,icon,label,description],index)=><ListRow key={target} label={label} description={description} icon={icon} theme={theme} disabled={busy} divider={index<2} onPress={()=>void open(target)}/>)}
   <ListRow label={t('more.phone')} description={t('more.phoneDesc')} icon="notifications-outline" theme={theme} disabled={busy} onPress={()=>push?.openSettings()}/></Card>
   <Action label={showMore?t('more.fewer'):t('more.more')} theme={theme} onPress={()=>setShowMore(current=>!current)}/>
   {showMore&&<View style={ui.smallStack}>
    {([['notes',t('more.addNote')],['earlier',t('more.earlierPref')],['beliefs',t('more.inspectMemory')]] as const).map(([target,label])=><Action key={target} label={label} theme={theme} disabled={busy} onPress={()=>void open(target)}/>)}
    {onFoundation&&<Action label={t('more.starter')} theme={theme} disabled={busy} onPress={onFoundation}/>}
   </View>}
  </View>}
  {page==='notes'&&<NoteReview key={userId} api={api} theme={theme} onBusyChange={value=>{locked.current=value;setBusy(value);}}/>} 
  {page==='recap'&&<MonthlyRecap key={userId} api={api} theme={theme} onBusyChange={value=>{locked.current=value;setBusy(value);}}/>}
  {page==='circles'&&<View style={ui.stack}>
   <Copy theme={theme} kind="muted">{t('more.sharedVotes')}</Copy>
   <View style={ui.row}><Action label={showCreate?t('more.closeNewCircle'):t('more.createCircle')} theme={theme} disabled={disabled} onPress={()=>setShowCreate(!showCreate)}/><Action label={showJoin?t('more.closeInvite'):t('more.joinCode')} theme={theme} disabled={disabled} onPress={()=>setShowJoin(!showJoin)}/></View>
   {showCreate&&<Card theme={theme}><Field label={t('more.circleName')} value={name} maxLength={80} onChange={setName} theme={theme} disabled={disabled}/><Action label={t('more.createCircleAction')} theme={theme} primary disabled={disabled||!name.trim()} onPress={()=>void change(async()=>{const value=await api.createCircle(name);setCircleId(value.id);},t('more.circleCreated'),'circles','',()=>{setName('');setShowCreate(false);})}/></Card>}
   {showJoin&&<Card theme={theme}><Field label={t('more.inviteCode')} value={invite} maxLength={18} onChange={setInvite} theme={theme} disabled={disabled}/><Action label={t('more.joinCircle')} theme={theme} primary disabled={disabled||!/^[a-f0-9]{18}$/i.test(invite.trim())} onPress={()=>void change(()=>api.joinCircle(invite),t('more.circleJoined'),'circles','',()=>{setInvite('');setShowJoin(false);})}/></Card>}
   {!busy&&!circles.length&&<Card theme={theme}><Copy theme={theme}>{t('more.noCircles')}</Copy></Card>}
   {circles.map(group=><Card key={group.id} theme={theme}><Copy theme={theme} kind="title">{group.name}</Copy><Copy theme={theme} kind="muted">{group.owner_id===userId?t('more.youOwn'):t('more.member')}</Copy><Action label={t('more.openCircle')} hint={group.name} theme={theme} disabled={busy} onPress={()=>void open('circle',group.id)}/></Card>)}
  </View>}
  {page==='circle'&&detail&&<View style={ui.stack}>
   <Copy theme={theme} kind="muted">{t('more.membersCount',{count:detail.members.length})}</Copy>
   <Card theme={theme}><Copy theme={theme} kind="title">{t('more.members')}</Copy>{detail.members.map(member=><Copy key={member.user_id} theme={theme}>{member.full_name}{member.user_id===userId?t('more.you'):''}{member.role==='owner'?t('more.ownerRole'):''}</Copy>)}
    {!!detail.circle.invite_code&&<><Copy theme={theme}>{t('more.inviteLine',{code:detail.circle.invite_code})}</Copy><Action label={t('more.shareCode')} theme={theme} disabled={busy} onPress={()=>void shareInvite()}/></>}
   </Card>
   <Action label={showCircleControls?t('more.hideControls'):t('more.circleControls')} theme={theme} disabled={disabled} onPress={()=>setShowCircleControls(!showCircleControls)}/>
   {showCircleControls&&<Card theme={theme}>{detail.circle.owner_id===userId?<>
    <Copy theme={theme}>{t('more.refreshInviteBody')}</Copy><Action label={t('more.refreshInvite')} theme={theme} disabled={disabled} onPress={()=>void change(()=>api.manageCircle(circleId,'rotate'),t('more.inviteRefreshed'))}/>
    <Action label={t('more.deleteCircle')} theme={theme} variant="danger" disabled={disabled} onPress={()=>{setEditor({kind:'deleteCircle'});setConfirmation('');}}/>
    {editor?.kind==='deleteCircle'&&<><Copy theme={theme}>{t('more.deleteCircleBody')}</Copy><Field label={t('more.typeDelete')} value={confirmation} onChange={setConfirmation} maxLength={6} theme={theme} disabled={disabled}/><Action label={t('more.deleteCircleForever')} theme={theme} variant="danger" disabled={disabled||confirmation!=='DELETE'} onPress={()=>void change(()=>api.manageCircle(circleId,'delete',confirmation),t('more.circleDeleted'),'circles','')}/><Action label={t('more.keepCircle')} theme={theme} disabled={disabled} onPress={()=>setEditor(null)}/></>}
   </>:<><Copy theme={theme}>{t('more.leaveCircleBody')}</Copy><Action label={t('more.leaveCircle')} theme={theme} disabled={disabled} onPress={()=>void change(()=>api.manageCircle(circleId,'leave'),t('more.leftCircle'),'circles','')}/></>}</Card>}
   <Action label={showPoll?t('more.closeVote'):t('more.startVote')} theme={theme} disabled={disabled} onPress={()=>setShowPoll(!showPoll)}/>
   {showPoll&&<Card theme={theme}><Field label={t('more.voteQuestion')} value={question} onChange={setQuestion} maxLength={200} theme={theme} disabled={disabled}/>
    {options.map((value,index)=><Field key={index} label={t('more.option',{index:index+1})} value={value} onChange={next=>setOptions(previous=>previous.map((old,i)=>i===index?next:old))} maxLength={100} theme={theme} disabled={disabled}/>)}
    {options.length<5&&<Action label={t('more.addOption')} theme={theme} disabled={disabled} onPress={()=>setOptions([...options,''])}/>}{options.length>2&&<Action label={t('more.removeLast')} theme={theme} disabled={disabled} onPress={()=>setOptions(options.slice(0,-1))}/>}
    <Action label={t('more.openVote')} theme={theme} primary disabled={disabled||!question.trim()||options.some(o=>!o.trim())} onPress={()=>void change(()=>api.createPoll(circleId,question,options),t('more.voteOpened'),'circle',circleId,()=>{setQuestion('');setOptions(['','']);setShowPoll(false);})}/>
   </Card>}
   {!busy&&!detail.polls.length&&<Card theme={theme}><Copy theme={theme}>{t('more.noVotes')}</Copy></Card>}
   {detail.polls.map(poll=><Card key={poll.id} theme={theme}><Copy theme={theme} kind="title">{poll.question}</Copy><Copy theme={theme} kind="muted">{poll.status==='open'?t('more.votingOpen'):t('more.voteClosed')} · {t('more.votesCount',{count:poll.totalVotes})}</Copy>
    {poll.options.map(option=><Action key={option.id} label={`${option.label} · ${t('more.votesCount',{count:option.count})}${poll.status==='closed'&&poll.winnerId===option.id?t('more.mostVotes'):''}${poll.status==='closed'&&poll.tiedIds.includes(option.id)?t('more.tied'):''}`} selected={poll.myVote===option.id} theme={theme} disabled={disabled||poll.status!=='open'} onPress={()=>void change(()=>api.vote(poll.id,option.id),t('more.voteSaved'))}/>)}
    {poll.status==='closed'&&<Copy theme={theme} kind="muted">{!poll.hasVotes?t('more.noVotesCast'):poll.tiedIds.length?t('more.tiedWinner'):t('more.oneWinner')}</Copy>}
    {poll.status==='open'&&(poll.createdBy===userId||detail.circle.owner_id===userId)&&<Action label={t('more.closeAndShow')} theme={theme} disabled={disabled} onPress={()=>void change(()=>api.close(poll.id,circleId),t('more.voteClosedNotice'))}/>}
   </Card>)}<Copy theme={theme} kind="muted">{t('more.latestVotes',{count:detail.pollLimit})}</Copy>
  </View>}
  {page==='earlier'&&<Action label={t('more.timeline')} theme={theme} disabled={busy} onPress={()=>void open('timeline')}/>}
  {page==='earlier'&&earlier&&<View style={ui.stack}>
   <Copy theme={theme} kind="muted">{t('more.earlierBody')}</Copy>
   {earlier.pattern&&<Card theme={theme}><Copy theme={theme} kind="title">{t('more.stillFit')}</Copy><Copy theme={theme}>{earlier.pattern.label}</Copy><Copy theme={theme} kind="muted">{t('more.evidenceCount',{count:earlier.pattern.evidence})}</Copy><Action label={t('more.yesFits')} theme={theme} disabled={disabled} onPress={()=>void change(()=>api.pattern(earlier.pattern!.prefKey,true,earlier.generation),t('more.confirmed'))}/><Action label={t('more.noClear')} theme={theme} disabled={disabled} onPress={()=>void change(()=>api.pattern(earlier.pattern!.prefKey,false,earlier.generation),t('more.cleared'))}/></Card>}
   {earlier.checks.map(check=><Card key={check.id} theme={theme}><Copy theme={theme} kind="title">{check.prompt}</Copy><Copy theme={theme}>{check.label}</Copy>{([['still_true',t('more.stillTrue')],['not_anymore',t('more.notAnymore')],['forget',t('more.forgetPref')]] as const).map(([answer,label])=><Action key={answer} label={label} theme={theme} disabled={disabled} onPress={()=>void change(()=>api.verify(check.id,answer),t('more.checkSaved'))}/>)}</Card>)}
   {!earlier.pattern&&!earlier.checks.length&&<Card theme={theme}><Copy theme={theme}>{t('more.noEarlier')}</Copy></Card>}
  </View>}
  {(page==='beliefs'||page==='memories')&&<Card theme={theme}><Field label={page==='beliefs'?t('more.findBelief'):t('more.findMemory')} value={query} onChange={setQuery} maxLength={80} theme={theme} disabled={disabled}/><Action label={t('more.search')} theme={theme} disabled={disabled} onPress={()=>void open(page,'',query,0)}/></Card>}
  {page==='beliefs'&&beliefs&&<View style={ui.stack}><Copy theme={theme} kind="muted">{t('more.beliefBody')}</Copy>
   {beliefs.nodes.map(node=><Card key={node.id} theme={theme}><Copy theme={theme} kind="title">{node.value??node.key.split('.').pop()?.replace(/-/g,' ')}</Copy><Copy theme={theme} kind="muted">{node.polarity} · {t('more.evidenceItems',{count:node.evidenceCount})}</Copy>
    <Action label={t('more.inspectEvidence')} theme={theme} disabled={disabled} onPress={()=>void inspect(node.id)}/><Action label={t('more.correctBelief')} theme={theme} disabled={disabled||node.status!=='active'} onPress={()=>setEditor({kind:'belief',id:node.id,polarity:node.polarity as 'like'|'dislike'|'neutral',note:''})}/><Action label={t('more.forgetBelief')} theme={theme} disabled={disabled} onPress={()=>setEditor({kind:'forget',id:node.id})}/>
    {evidence?.id===node.id&&<View style={ui.stack}>{!evidence.rows.length&&<Copy theme={theme}>{t('more.noEvidence')}</Copy>}{evidence.rows.map(row=><View key={row.id} style={ui.smallStack}><Copy theme={theme}>{row.kind.replace(/_/g,' ')} · {formatDate(row.created_at)}</Copy>{row.source_decision_id&&onOpenDecision&&<Action label={t('more.openSource')} theme={theme} onPress={()=>onOpenDecision(row.source_decision_id!)}/>}</View>)}<Action label={t('more.hideEvidence')} theme={theme} onPress={()=>setEvidence(null)}/></View>}
    {editor?.kind==='belief'&&editor.id===node.id&&<View style={ui.stack}>{(['like','dislike','neutral'] as const).map(polarity=><Action key={polarity} label={{like:t('more.like'),dislike:t('more.dislike'),neutral:t('more.neutral')}[polarity]} theme={theme} selected={editor.polarity===polarity} disabled={disabled} onPress={()=>setEditor({...editor,polarity})}/>)}<Field label={t('more.contextOptional')} value={editor.note} onChange={note=>setEditor({...editor,note})} maxLength={300} theme={theme} disabled={disabled} multiline/><Action label={t('more.saveCorrection')} theme={theme} primary disabled={disabled} onPress={()=>void change(()=>api.correctBelief(node.id,editor.polarity,editor.note,beliefs.generation),t('more.beliefCorrected'))}/><Action label={t('more.cancelCorrection')} theme={theme} disabled={disabled} onPress={()=>setEditor(null)}/></View>}
    {editor?.kind==='forget'&&editor.id===node.id&&<View style={ui.stack}><Copy theme={theme}>{t('more.forgetBody')}</Copy><Action label={t('more.forgetThis')} theme={theme} primary disabled={disabled} onPress={()=>void change(()=>api.forgetBelief(node.id,beliefs.generation),t('more.beliefForgotten'))}/><Action label={t('more.keepBelief')} theme={theme} disabled={disabled} onPress={()=>setEditor(null)}/></View>}
   </Card>)}{!busy&&!beliefs.nodes.length&&<Copy theme={theme}>{t('more.noBeliefs')}</Copy>}
   <View style={ui.row}><Action label={t('more.prevBeliefs')} theme={theme} disabled={disabled||offset===0} onPress={()=>void open('beliefs','',activeQuery,Math.max(0,offset-20))}/><Action label={t('more.nextBeliefs')} theme={theme} disabled={disabled||!beliefs.hasMore} onPress={()=>void open('beliefs','',activeQuery,offset+20)}/></View>
  </View>}
  {page==='memories'&&memories&&<View style={ui.stack}><Copy theme={theme} kind="muted">{t('more.memoryBody')}</Copy>
   {memories.memories.map(memory=><Card key={memory.id} theme={theme}><Copy theme={theme} kind="muted">{memory.kind}</Copy><Copy theme={theme}>{memory.content}</Copy><Action label={t('more.editMemory')} theme={theme} disabled={disabled} onPress={()=>setEditor({kind:'memory',id:memory.id,content:memory.content,type:memory.kind})}/><Action label={t('more.deleteMemory')} theme={theme} variant="danger" disabled={disabled} onPress={()=>setEditor({kind:'deleteMemory',id:memory.id})}/>
    {editor?.kind==='memory'&&editor.id===memory.id&&<View style={ui.stack}><Field label={t('more.memory')} value={editor.content} onChange={content=>setEditor({...editor,content})} maxLength={300} theme={theme} multiline disabled={disabled}/>{['fact','goal','habit','constraint'].map(type=><Action key={type} label={type} theme={theme} selected={editor.type===type} disabled={disabled} onPress={()=>setEditor({...editor,type})}/>)}<Action label={t('more.saveMemory')} theme={theme} primary disabled={disabled||!editor.content.trim()} onPress={()=>void change(()=>api.editMemory(memory.id,editor.content,editor.type,memories.generation),t('more.memoryUpdated'))}/><Action label={t('more.cancelEdit')} theme={theme} disabled={disabled} onPress={()=>setEditor(null)}/></View>}
    {editor?.kind==='deleteMemory'&&editor.id===memory.id&&<View style={ui.stack}><Copy theme={theme}>{t('more.deleteMemoryBody')}</Copy><Action label={t('more.deleteThisMemory')} theme={theme} variant="danger" disabled={disabled} onPress={()=>void change(()=>api.deleteMemory(memory.id,memories.generation),t('more.memoryDeleted'))}/><Action label={t('more.keepMemory')} theme={theme} disabled={disabled} onPress={()=>setEditor(null)}/></View>}
   </Card>)}{!busy&&!memories.memories.length&&<Copy theme={theme}>{t('more.noMemories')}</Copy>}
   <View style={ui.row}><Action label={t('more.prevMemories')} theme={theme} disabled={disabled||offset===0} onPress={()=>void open('memories','',activeQuery,Math.max(0,offset-20))}/><Action label={t('more.nextMemories')} theme={theme} disabled={disabled||!memories.hasMore} onPress={()=>void open('memories','',activeQuery,offset+20)}/></View>
  </View>}
  {page==='outcomes'&&<View style={ui.row}><Action label={t('more.activity')} theme={theme} disabled={busy} onPress={()=>void open('activity')}/><Action label={t('more.recap')} theme={theme} disabled={busy} onPress={()=>void open('recap')}/></View>}
  {page==='outcomes'&&outcomes&&<View style={ui.stack}>
   <Copy theme={theme} kind="muted">{t('more.outcomesSample',{sample:outcomes.sampleSize,limit:outcomes.sampleLimit})}</Copy>
   <Card theme={theme}><Copy theme={theme}>{t('more.average',{value:outcomes.averageRating===null?t('more.noRatings'):outcomes.averageRating.toFixed(1)+' / 5'})}</Copy><Copy theme={theme}>{t('more.rated',{rated:outcomes.ratedCount,reflections:outcomes.reflectionCount})}</Copy><Copy theme={theme}>{t('more.regret',{value:outcomes.regretRate===null?t('more.notAnswered'):t('more.percentage',{value:Math.round(outcomes.regretRate*100)})})}</Copy></Card>
   {outcomes.categories.map(category=><Card key={category.category} theme={theme}><Copy theme={theme} kind="title">{category.category}</Copy><Copy theme={theme}>{category.count===0?t('more.decisionsCount',{count:category.count,value:t('more.noRatings')}):t('more.decisionsCount',{count:category.count,value:category.average===null?t('more.noRatings'):t('more.fromRatings',{average:category.average.toFixed(1),rated:category.rated})})}</Copy></Card>)}
   {outcomes.recent.length>0&&<Copy theme={theme} kind="title">{t('more.recentReflections')}</Copy>}{outcomes.recent.map(row=><Card key={row.id} theme={theme}><Copy theme={theme}>{row.question}</Copy>{row.chosen&&<Copy theme={theme} kind="muted">{t('more.chose',{choice:row.chosen})}</Copy>}<Copy theme={theme}>{row.rating===null?t('more.notRated'):t('more.ratedOutOf',{rating:row.rating})}{row.regret===true?t('more.regretRecorded'):''}</Copy>{onOpenDecision&&<Action label={t('more.reviewDecision')} theme={theme} onPress={()=>onOpenDecision(row.id)}/>}</Card>)}
   {!outcomes.sampleSize&&<Card theme={theme}><Copy theme={theme}>{t('more.emptyOutcomes')}</Copy></Card>}
  </View>}
  {page==='activity'&&outcomes?.activity&&<ActivityView activity={outcomes.activity} theme={theme}/>}
  {page==='activity'&&!busy&&!error&&outcomes&&!outcomes.activity&&<Card theme={theme}><Copy theme={theme}>{t('more.activityUnavailable')}</Copy></Card>}
  {page==='timeline'&&timeline&&<View style={ui.stack}>
   <Copy theme={theme} kind="muted">{t('more.timelineBody',{limit:timeline.limit,date:dateInZone(timeline.asOf,timeline.timeZone),zone:timeline.timeZone})}</Copy>
   {!timeline.items.length&&<Card theme={theme}><Copy theme={theme}>{t('more.noTimeline')}</Copy></Card>}
   {timeline.items.map(item=><Card key={item.id} theme={theme}>
    <Copy theme={theme} kind="title">{item.label}</Copy><Copy theme={theme}>{({like:t('more.likePolarity'),dislike:t('more.dislikePolarity'),neutral:t('more.noPref')} as const)[item.polarity]}</Copy>
    <Copy theme={theme} kind="muted">{item.reinforcedAt?t('more.reinforced'):t('more.recordedOn')} {dateInZone(item.occurredAt,timeline.timeZone)}</Copy>
    <Copy theme={theme} kind="muted">{({explicit:'You stated this preference',inferred:'Earlier inference — open to correction',reflected:'From earlier recorded outcomes'} as const)[item.source]}</Copy>
   </Card>)}
   <Action label={t('more.inspectCorrect')} theme={theme} disabled={busy} onPress={()=>void open('beliefs')}/>
  </View>}
  {page!=='home'&&page!=='notes'&&page!=='recap'&&<Action label={t('common.refresh')} theme={theme} disabled={busy} onPress={()=>void reload()}/>}
 </View><PhoneNotificationSettings theme={theme}/></ScrollView>;
}
const styles=StyleSheet.create({activityTrack:{height:layout.space.sm,borderRadius:layout.radius.small,overflow:"hidden"},activityBar:{height:"100%",borderRadius:layout.radius.small}});
