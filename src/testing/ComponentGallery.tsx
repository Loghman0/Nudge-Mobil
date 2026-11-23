import {useEffect,useRef,useState} from 'react';
import {BackHandler,ScrollView,View,type ScrollViewInstance} from 'react-native';
import {layout,type Theme} from '../theme';
import {Action,ActionMenu,Card,Choice,Copy,LoadingCard,NavigationRow,ProgressIndicator,StatusBanner,ui} from '../components/native-ui';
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

// Synthetic transports are isolated behind the development-only gallery import.
const noteApi=new MoreApi({baseUrl:'https://nudge.test',accessToken:async()=>'synthetic-gallery',fetch:async(url,init)=>new Response(JSON.stringify(String(url).endsWith('/recap')?{text:'You recorded three completed decisions, two about food and one about work. Two outcomes were rated, with an average of four out of five. These are recorded outcomes, not a prediction.',sampleSize:3,sampled:false,windowStart:'2026-10-11T12:00:00Z',asOf:'2026-11-10T12:00:00Z'}:String(url).endsWith('/extract')?{draft:{generation:0,suggestions:[{kind:'habit',content:'I read every evening.'},{kind:'goal',content:'I want to run five kilometers.'}]}}:{saved:JSON.parse(String(init?.body)).memories.length}),{status:200,headers:{'Content-Type':'application/json'}})});
const decisionApi=new DecisionApi({baseUrl:'https://nudge.test',accessToken:async()=>'synthetic-gallery',fetch:async()=>Response.json({generation:0,suggestions:[]})});
type Page='controls'|'questions'|'compare'|'notes'|'recap'|'auth';
export function ComponentGallery({theme,onClose}:{theme:Theme;onClose:()=>void}){
 const [page,setPage]=useState<Page>('controls'),[selected,setSelected]=useState(false),[text,setText]=useState(''),[notice,setNotice]=useState('');
 const [busy,setBusy]=useState(false),[sheet,setSheet]=useState(false),[drawer,setDrawer]=useState(false),[destination,setDestination]=useState<NativePage>('today');
 const [draft,setDraft]=useState(emptyDecisionDraft),[step,setStep]=useState<0|1|2|3>(0),[answer,setAnswer]=useState<DiscoveryResponse|null>(null);
 const scroll=useRef<ScrollViewInstance>(null);
 useEffect(()=>{const listener=BackHandler.addEventListener('hardwareBackPress',()=>{if(busy)return true;if(page!=='controls'){setPage('controls');return true;}onClose();return true;});return()=>listener.remove();},[onClose,page,busy]);
 useEffect(()=>{scroll.current?.scrollTo({y:0,animated:false});setNotice('');},[page]);
 return <View style={{flex:1}}><ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:layout.space.md,gap:layout.space.lg,maxWidth:layout.maxWidth,width:'100%',alignSelf:'center'}}>
  <Copy theme={theme} kind="hero">{page==='controls'?'Component gallery':page==='questions'?'Question controls':page==='compare'?'Comparison controls':page==='notes'?'Synthetic note test':page==='recap'?'Synthetic recap test':'Synthetic authentication test'}</Copy>
  <Copy theme={theme} kind="caption">Development preview. No account data is read or saved.</Copy>
  <Action label={page==='controls'?'Close gallery':'Back to gallery'} variant="quiet" theme={theme} disabled={busy} onPress={page==='controls'?onClose:()=>setPage('controls')}/>
  {!!notice&&<StatusBanner theme={theme} tone="success">{notice}</StatusBanner>}
  {page==='controls'&&<>
   <Card theme={theme}><NavigationRow label="Review question controls" theme={theme} onPress={()=>setPage('questions')}/><NavigationRow label="Review comparison controls" theme={theme} onPress={()=>setPage('compare')}/><NavigationRow label="Review note controls" theme={theme} onPress={()=>setPage('notes')}/><NavigationRow label="Review recap controls" theme={theme} onPress={()=>setPage('recap')}/><NavigationRow label="Review authentication controls" theme={theme} onPress={()=>setPage('auth')}/></Card>
   <View style={ui.stack}><Copy theme={theme} kind="title">Actions and answers</Copy><Action label="Primary action" theme={theme} primary onPress={()=>setNotice('Primary action activated.')}/><Action label="Secondary action" theme={theme} onPress={()=>setNotice('Secondary action activated.')}/><Action label="Quiet action" theme={theme} variant="quiet" onPress={()=>setNotice('Quiet action activated.')}/><Action label="Review deletion" theme={theme} variant="danger" onPress={()=>setSheet(true)}/><Choice label="Select this answer" theme={theme} selected={selected} onPress={()=>setSelected(!selected)}/><Action label="Disabled action" theme={theme} disabled onPress={()=>{}}/><Action label="Saving…" theme={theme} primary busy onPress={()=>{}}/></View>
   <View style={ui.stack}><Copy theme={theme} kind="title">Text and validation</Copy><DecisionField label="Option name" value={text} onChange={setText} theme={theme}/>{!text&&<StatusBanner theme={theme} tone="warning">Add an option name to continue.</StatusBanner>}<Action label="Continue" theme={theme} primary disabled={!text.trim()} onPress={()=>{setNotice('Option accepted in this test.');setText('');}}/></View>
   <Action label="Open bottom sheet" theme={theme} onPress={()=>setSheet(true)}/><Action label="Open navigation drawer" theme={theme} onPress={()=>setDrawer(true)}/>
   <LoadingCard label="Loading your question…" theme={theme}/><StatusBanner theme={theme} tone="danger">Connection unavailable. Your draft is still here.</StatusBanner><Action label="Retry" theme={theme} onPress={()=>setNotice('Synthetic retry completed.')}/>
   <Card theme={theme}><Copy theme={theme} kind="title">No decisions yet</Copy><Copy theme={theme}>Start with two options you are considering.</Copy><Action label="Compare two options" theme={theme} primary onPress={()=>setPage('compare')}/></Card>
  </>}
  {page==='questions'&&<><ProgressIndicator value={1} total={6} theme={theme}/><Card theme={theme} variant="task"><QuestionInput question={onboardingPool[0]} value={answer} onChange={setAnswer} theme={theme}/></Card><Action label="Clear selection" theme={theme} onPress={()=>setAnswer(null)}/></>}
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
