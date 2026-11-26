import {useEffect,useRef,useState} from 'react';
import {BackHandler,ScrollView,View,type ScrollViewInstance} from 'react-native';
import {layout,type Theme} from '../theme';
import {Action,ActionMenu,Card,Choice,Copy,ListRow,LoadingCard,NavigationRow,ProgressIndicator,SkeletonBar,SkeletonCard,SkeletonCircle,StatusBanner,StatusDot,StatusPill,Toggle,TopBar,ui} from '../components/native-ui';
import {NoteReview} from '../components/NoteReview';
import {MoreApi} from '../more-api';
import {MonthlyRecap} from '../components/MonthlyRecap';
import {DecisionField,DecisionForm,emptyDecisionDraft} from '../components/DecisionForm';
import {DecisionApi} from '../decision-api';
import {QuestionInput} from '../components/QuestionInput';
import {EmailPasswordForm} from '../components/EmailPasswordForm';
import {GoogleButton} from '../components/GoogleButton';
import {NavigationDrawer,type NativePage} from '../components/NavigationDrawer';
import {onboardingPool,type DiscoveryResponse} from '../preview';
import {useFeedback} from '../feedback';
import * as Notifications from 'expo-notifications';
import {notificationCopy} from '../notification-copy';

// Synthetic transports are isolated behind the development-only gallery import.
const noteApi=new MoreApi({baseUrl:'https://nudge.test',accessToken:async()=>'synthetic-gallery',fetch:async(url,init)=>new Response(JSON.stringify(String(url).endsWith('/recap')?{text:'You recorded three completed decisions, two about food and one about work. Two outcomes were rated, with an average of four out of five. These are recorded outcomes, not a prediction.',sampleSize:3,sampled:false,windowStart:'2026-10-11T12:00:00Z',asOf:'2026-11-10T12:00:00Z'}:String(url).endsWith('/extract')?{draft:{generation:0,suggestions:[{kind:'habit',content:'I read every evening.'},{kind:'goal',content:'I want to run five kilometers.'}]}}:{saved:JSON.parse(String(init?.body)).memories.length}),{status:200,headers:{'Content-Type':'application/json'}})});
const decisionApi=new DecisionApi({baseUrl:'https://nudge.test',accessToken:async()=>'synthetic-gallery',fetch:async()=>Response.json({generation:0,suggestions:[]})});
type Page='controls'|'questions'|'compare'|'notes'|'recap'|'auth';
export function ComponentGallery({theme,onClose}:{theme:Theme;onClose:()=>void}){
 const [page,setPage]=useState<Page>('controls'),[selected,setSelected]=useState(false),[text,setText]=useState(''),[notice,setNotice]=useState('');
 const [busy,setBusy]=useState(false),[sheet,setSheet]=useState(false),[drawer,setDrawer]=useState(false),[destination,setDestination]=useState<NativePage>('today');
 const [draft,setDraft]=useState(emptyDecisionDraft),[step,setStep]=useState<0|1|2|3>(0),[answer,setAnswer]=useState<DiscoveryResponse|null>(null),[multiAnswer,setMultiAnswer]=useState<DiscoveryResponse|null>(null);
 const [sound,setSound]=useState(true),[quietHours,setQuietHours]=useState(false),[demoBusy,setDemoBusy]=useState(false);
 const {play,success}=useFeedback();
 const scroll=useRef<ScrollViewInstance>(null);
 async function sendTestNotification(){
  try{
   let permission=await Notifications.getPermissionsAsync();
   if(permission.status!=='granted')permission=await Notifications.requestPermissionsAsync();
   if(permission.status!=='granted'){setNotice('Allow notifications in Android settings to test them.');return;}
   await Notifications.setNotificationChannelAsync('daily_question',{name:'Daily question',importance:Notifications.AndroidImportance.DEFAULT,lockscreenVisibility:Notifications.AndroidNotificationVisibility.PRIVATE});
   await Notifications.setNotificationCategoryAsync('daily_question',[{identifier:'answer',buttonTitle:'Answer',options:{opensAppToForeground:true}}]).catch(()=>{});
   const question=onboardingPool[0],copy=notificationCopy({id:question.id,prompt:question.prompt},new Date());
   await Notifications.scheduleNotificationAsync({content:{title:copy.title,body:copy.body,categoryIdentifier:'daily_question',data:{kind:'daily_reminder',devTest:true,questionId:question.id,questionVersion:String(question.version)}},trigger:{type:Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,seconds:2,channelId:'daily_question'}});
   setNotice('Test notification arrives in 2 seconds.');
  }catch{setNotice('Could not schedule the test notification.');}
 }
 useEffect(()=>{const listener=BackHandler.addEventListener('hardwareBackPress',()=>{if(busy)return true;if(page!=='controls'){setPage('controls');return true;}onClose();return true;});return()=>listener.remove();},[onClose,page,busy]);
 useEffect(()=>{scroll.current?.scrollTo({y:0,animated:false});setNotice('');},[page]);
 return <View style={{flex:1}}><ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{paddingHorizontal:layout.gutter,paddingVertical:layout.space.md,gap:layout.space.lg,maxWidth:layout.maxWidth,width:'100%',alignSelf:'center'}}>
  <Copy theme={theme} kind="hero">{page==='controls'?'Component gallery':page==='questions'?'Question controls':page==='compare'?'Comparison controls':page==='notes'?'Synthetic note test':page==='recap'?'Synthetic recap test':'Synthetic authentication test'}</Copy>
  <Copy theme={theme} kind="caption">Development preview. No account data is read or saved.</Copy>
  <Action label={page==='controls'?'Close gallery':'Back to gallery'} variant="quiet" theme={theme} disabled={busy} onPress={page==='controls'?onClose:()=>setPage('controls')}/>
  {!!notice&&<StatusBanner theme={theme} tone="success">{notice}</StatusBanner>}
  {page==='controls'&&<>
   <Card theme={theme}><NavigationRow label="Review question controls" theme={theme} onPress={()=>setPage('questions')}/><NavigationRow label="Review comparison controls" theme={theme} onPress={()=>setPage('compare')}/><NavigationRow label="Review note controls" theme={theme} onPress={()=>setPage('notes')}/><NavigationRow label="Review recap controls" theme={theme} onPress={()=>setPage('recap')}/><NavigationRow label="Review authentication controls" theme={theme} onPress={()=>setPage('auth')}/></Card>
   <View style={ui.stack}><Copy theme={theme} kind="title">Top bar</Copy><View style={ui.smallStack}>
    <TopBar theme={theme}/>
    <TopBar theme={theme} title="Today" actions={[{icon:'happy-outline',label:'Mood and topic',onPress:()=>setNotice('Mood and topic pressed.')}]}/>
    <TopBar theme={theme} title="Today" actions={[{icon:'happy-outline',label:'Mood and topic',active:true,onPress:()=>setNotice('Active mood action pressed.')}]}/>
    <TopBar theme={theme} title="Journal" actions={[{icon:'search-outline',label:'Search journal',active:true,onPress:()=>setNotice('Search pressed.')},{icon:'funnel-outline',label:'Filter journal',onPress:()=>setNotice('Filter pressed.')}]}/>
    <TopBar theme={theme} title="Edit profile" onBack={()=>setNotice('Back pressed.')}/>
    <TopBar theme={theme} title="Decide" actions={[{icon:'bookmark-outline',label:'Saved settings',disabled:true,onPress:()=>{}}]}/>
    <TopBar theme={theme} title="A very long page title that must not push the actions off the bar" actions={[{icon:'funnel-outline',label:'Filter journal',onPress:()=>{}}]}/>
   </View></View>
   <View style={ui.stack}><Copy theme={theme} kind="title">Actions</Copy><Action label="Primary action" theme={theme} primary onPress={()=>setNotice('Primary action activated.')}/><Action label="Secondary action" theme={theme} onPress={()=>setNotice('Secondary action activated.')}/><Action label="Quiet action" theme={theme} variant="quiet" onPress={()=>setNotice('Quiet action activated.')}/><Action label="Danger action" theme={theme} variant="danger" onPress={()=>setSheet(true)}/><Action label="Selected step" theme={theme} selected onPress={()=>setNotice('Selected step activated.')}/><Action label="Disabled action" theme={theme} disabled onPress={()=>{}}/><View style={ui.row}><View style={{flex:1}}><Action label="Save answer" theme={theme} primary onPress={()=>setNotice('Static width reference.')}/></View><View style={{flex:1}}><Action label="Save answer" theme={theme} primary busy={demoBusy} onPress={()=>{}}/></View></View><Action label="Show saving state" theme={theme} onPress={()=>{setDemoBusy(true);setTimeout(()=>setDemoBusy(false),1200);}}/><Choice label="Select this answer" theme={theme} selected={selected} onPress={()=>setSelected(!selected)}/></View>
   <View style={ui.stack}><Copy theme={theme} kind="title">List rows</Copy><Card theme={theme}>
    <ListRow icon="sparkles-outline" label="Row with chevron" description="Icon circle, title and description" theme={theme} onPress={()=>setNotice('Row pressed.')}/>
    <ListRow icon="reader-outline" label="Row with value" value="English" theme={theme} onPress={()=>setNotice('Row pressed.')}/>
    <ListRow icon="notifications-outline" label="Row with status" status={{tone:'due',text:'Due'}} theme={theme} onPress={()=>setNotice('Row pressed.')}/>
    <ListRow icon="volume-high-outline" label="Row with toggle" toggle={{value:sound,onChange:setSound}} theme={theme}/>
    <ListRow icon="grid-outline" label="Row without chevron" theme={theme}/>
    <ListRow icon="exit-outline" label="Disabled row" theme={theme} disabled onPress={()=>{}}/>
   </Card></View>
   <View style={ui.stack}><Copy theme={theme} kind="title">Toggles</Copy><Card theme={theme}><ListRow label="Off state" toggle={{value:quietHours,onChange:setQuietHours}} theme={theme}/><ListRow label="On state" toggle={{value:sound,onChange:setSound}} theme={theme}/></Card><View style={ui.row}><Toggle value={false} onChange={()=>{}} theme={theme}/><Toggle value onChange={()=>{}} theme={theme}/><Toggle value disabled onChange={()=>{}} theme={theme}/></View></View>
   <View style={ui.stack}><Copy theme={theme} kind="title">Status</Copy><View style={ui.row}><StatusPill tone="pending" theme={theme}>Pending</StatusPill><StatusPill tone="due" theme={theme}>Due</StatusPill><StatusPill tone="done" theme={theme}>Done</StatusPill><StatusPill tone="skipped" theme={theme}>Skipped</StatusPill><StatusPill tone="error" theme={theme}>Error</StatusPill></View><View style={ui.row}><StatusDot tone="pending" theme={theme}/><StatusDot tone="due" theme={theme}/><StatusDot tone="done" theme={theme}/><StatusDot tone="skipped" theme={theme}/><StatusDot tone="error" theme={theme}/></View></View>
   <View style={ui.stack}><Copy theme={theme} kind="title">Skeletons</Copy><SkeletonCard theme={theme}><SkeletonBar theme={theme} width="60%"/><SkeletonBar theme={theme}/><View style={ui.row}><SkeletonCircle theme={theme}/><View style={{flex:1,gap:8}}><SkeletonBar theme={theme} width="80%"/><SkeletonBar theme={theme} width="50%"/></View></View></SkeletonCard><SkeletonBar theme={theme} height={56} radius={layout.radius.small}/></View>
   <View style={ui.stack}><Copy theme={theme} kind="title">Feedback</Copy><View style={ui.row}><Action label="Light select" theme={theme} onPress={()=>{play();setNotice('Light haptic and tap sound.');}}/><Action label="Success save" theme={theme} onPress={()=>{success();setNotice('Success haptic and save sound.');}}/></View></View>
   <View style={ui.stack}><Copy theme={theme} kind="title">Notifications</Copy><Action label="Send test notification" theme={theme} onPress={()=>void sendTestNotification()}/></View>
   <View style={ui.stack}><Copy theme={theme} kind="title">Text and validation</Copy><DecisionField label="Option name" value={text} onChange={setText} theme={theme}/>{!text&&<StatusBanner theme={theme} tone="warning">Add an option name to continue.</StatusBanner>}<Action label="Continue" theme={theme} primary disabled={!text.trim()} onPress={()=>{setNotice('Option accepted in this test.');setText('');}}/></View>
   <Action label="Open bottom sheet" theme={theme} onPress={()=>setSheet(true)}/><Action label="Open navigation drawer" theme={theme} onPress={()=>setDrawer(true)}/>
   <LoadingCard label="Loading your question…" theme={theme}/><StatusBanner theme={theme} tone="danger">Connection unavailable. Your draft is still here.</StatusBanner><Action label="Retry" theme={theme} onPress={()=>setNotice('Synthetic retry completed.')}/>
   <Card theme={theme}><Copy theme={theme} kind="title">No decisions yet</Copy><Copy theme={theme}>Start with two options you are considering.</Copy><Action label="Compare two options" theme={theme} primary onPress={()=>setPage('compare')}/></Card>
  </>}
  {page==='questions'&&<><ProgressIndicator value={1} total={6} theme={theme}/><Card theme={theme} variant="task"><QuestionInput question={onboardingPool[0]} value={answer} onChange={setAnswer} theme={theme}/></Card><Action label="Clear selection" theme={theme} onPress={()=>setAnswer(null)}/>
   {onboardingPool.some(question=>question.allowedResponses.includes('both'))&&<Card theme={theme} variant="task"><QuestionInput question={onboardingPool.find(question=>question.allowedResponses.includes('both'))!} value={multiAnswer} onChange={setMultiAnswer} theme={theme}/></Card>}
  </>}
  {page==='compare'&&<DecisionForm theme={theme} api={decisionApi} draft={draft} onChange={setDraft} step={step} onStepChange={setStep} onStageChange={()=>scroll.current?.scrollTo({y:0,animated:false})} onCreate={input=>setNotice(`Validated ${input.options.length} options. This test did not save a comparison.`)} disabled={false} error=""/>}
  {page==='notes'&&<NoteReview api={noteApi} theme={theme} onBusyChange={setBusy}/>}
  {page==='recap'&&<MonthlyRecap api={noteApi} theme={theme} onBusyChange={setBusy}/>}
  {page==='auth'&&<View style={ui.stack}>
   <Copy theme={theme} kind="caption">Synthetic auth transport. No account is created, signed in, or contacted.</Copy>
   <GoogleButton busy={busy} disabled={busy} onPress={()=>setNotice('Synthetic Google press. No OAuth session was opened.')}/>
   <EmailPasswordForm theme={theme} busy={busy}
    onSignIn={async()=>{await new Promise(resolve=>setTimeout(resolve,350));throw {code:'invalid_credentials'};}}
    onSignUp={async()=>{await new Promise(resolve=>setTimeout(resolve,350));return {needsConfirmation:true};}}/>
  </View>}
 </ScrollView>
 <ActionMenu visible={sheet} title="Review this action" theme={theme} onClose={()=>setSheet(false)} footer={<Action label="Keep my data" primary theme={theme} onPress={()=>setSheet(false)}/>}><Copy theme={theme}>This is a development-only confirmation. Nothing will be deleted.</Copy><DecisionField label="Confirmation text" value={text} onChange={setText} theme={theme}/><Action label="Confirm test action" variant="danger" theme={theme} onPress={()=>{setSheet(false);setNotice('Test confirmation completed. No data was deleted.');}}/></ActionMenu>
 <NavigationDrawer visible={drawer} value={destination} theme={theme} onClose={()=>setDrawer(false)} onChange={value=>{setDestination(value);setNotice(`Selected ${value} in the navigation test.`);}}/>
 </View>;
}
