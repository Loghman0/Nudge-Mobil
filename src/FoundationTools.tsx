import {useEffect,useRef,useState} from 'react';
import {BackHandler,ScrollView,View} from 'react-native';
import {FoundationApi,SettingsApiError,type FoundationState,type FoundationInput} from './settings-api';
import {layout,type Theme} from './theme';
import {Action,Card,Copy,ui} from './components/native-ui';
import {useSkeleton} from './components/motion';
import {FormSkeleton} from './components/Skeletons';
export interface FoundationToolsProps{theme:Theme;api:FoundationApi;onBack?:()=>void;onSaved?:()=>Promise<void>|void}
export function FoundationTools({theme,api,onBack,onSaved}:FoundationToolsProps){
 const [state,setState]=useState<FoundationState|null>(null),[answers,setAnswers]=useState<Record<string,'a'|'b'|'skip'>>({}),[step,setStep]=useState<number|null>(null),[review,setReview]=useState(false),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[blocked,setBlocked]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const mounted=useRef(true),locked=useRef(false),generation=useRef<number|null>(null);
 const disabled=loading||busy||blocked;
 useEffect(()=>{mounted.current=true;void reload();return()=>{mounted.current=false;};},[api]);
 useEffect(()=>{const back=BackHandler.addEventListener('hardwareBackPress',()=>{if(locked.current)return true;if(review){setReview(false);return true;}if(step!==null){setStep(step>0?step-1:null);return true;}if(onBack){onBack();return true;}return false;});return()=>back.remove();},[step,review,onBack]);
 function report(reason:unknown){if(mounted.current)setError(reason instanceof SettingsApiError?reason.message:'Could not finish this starter step. Reload before trying again.');}
 async function reload(){if(locked.current)return;locked.current=true;setLoading(true);setError('');try{const result=await api.read();if(mounted.current){setState(result);generation.current=result.generation;setAnswers(Object.fromEntries(result.questions.flatMap(q=>q.saved?[[q.id,q.saved]]:[])));setStep(null);setReview(false);setBlocked(false);}}catch(reason){report(reason);}finally{locked.current=false;if(mounted.current)setLoading(false);}}
 async function save(){if(!state||generation.current===null||locked.current||disabled)return;locked.current=true;setBusy(true);setError('');
  const input:FoundationInput={expectedGeneration:generation.current,answers:state.questions.flatMap(q=>answers[q.id]?[{questionId:q.id,answer:answers[q.id]}]:[])};
  try{await api.complete(input);if(!mounted.current)return;setNotice('Earlier starter preferences saved.');setStep(null);setReview(false);setBlocked(true);try{await onSaved?.();const result=await api.read();if(mounted.current){setState(result);generation.current=result.generation;setBlocked(false);}}catch{if(mounted.current)setNotice('Saved. Reload to see the latest starter preferences.');}}
  catch(reason){if(mounted.current){report(reason);setBlocked(true);}}finally{locked.current=false;if(mounted.current)setBusy(false);}
 }
 const showStarter=useSkeleton(loading);
 const question=step===null?null:state?.questions[step];
 return <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{padding:layout.gutter,gap:layout.space.md,width:'100%',maxWidth:layout.maxWidth,alignSelf:'center'}}>
  <Copy theme={theme} kind="muted">An optional set of older starter questions. These are separate from Today and your six-question preview.</Copy>
  {showStarter&&<FormSkeleton theme={theme} fields={3}/>}{!!error&&<Copy theme={theme} live>{error}</Copy>}{!!notice&&<Copy theme={theme} live>{notice}</Copy>}
  {blocked&&<Copy theme={theme}>The save may have completed. Reload ends this draft; check your saved answers before answering again.</Copy>}<Action label="Reload starter preferences" theme={theme} disabled={busy||loading} onPress={()=>void reload()}/>
  {state&&!state.available&&<Card theme={theme}><Copy theme={theme}>These earlier starter questions are unavailable. Today’s questions still work.</Copy></Card>}
  {state?.available&&step===null&&!review&&<Card theme={theme}><Copy theme={theme}>{state.completed?'Your earlier setup is complete. Saved choices are available to review.':'You can answer, skip or leave this optional setup whenever you like.'}</Copy><Action label={state.completed?'Review saved starter choices':'Start earlier questions'} theme={theme} primary disabled={disabled} onPress={()=>state.completed?setReview(true):setStep(0)}/>{!state.completed&&<Action label="Review without answering" theme={theme} disabled={disabled} onPress={()=>setReview(true)}/>}</Card>}
  {question&&<Card theme={theme}><Copy theme={theme} kind="muted">{step!+1} / {state!.questions.length}</Copy><Copy theme={theme} kind="title">{question.prompt}</Copy>{([['a',question.optionA],['b',question.optionB],['skip','Neither fits / it depends / skip']] as const).map(([value,label])=><Action key={value} label={label} theme={theme} selected={answers[question.id]===value} disabled={disabled||question.saved!==null} onPress={()=>setAnswers({...answers,[question.id]:value})}/>)}<Copy kind="muted" theme={theme}>{question.rationale}</Copy><Action label={step===state!.questions.length-1?'Review answers':'Continue'} theme={theme} primary disabled={disabled} onPress={()=>{if(step===state!.questions.length-1){setReview(true);setStep(null);}else setStep(step!+1);}}/></Card>}
  {review&&state&&<Card theme={theme}><Copy theme={theme} kind="title">Review starter preferences</Copy>{state.questions.map(q=><View key={q.id} style={ui.smallStack}><Copy theme={theme}>{q.prompt}</Copy><Copy kind="muted" theme={theme}>{answers[q.id]==='a'?q.optionA:answers[q.id]==='b'?q.optionB:answers[q.id]==='skip'?'Skipped — no preference inferred':'Not answered'}</Copy></View>)}{!state.completed&&<Action label="Save reviewed starter preferences" theme={theme} primary disabled={disabled} onPress={()=>void save()}/>}<Action label="Close review" theme={theme} disabled={busy} onPress={()=>setReview(false)}/></Card>}
  {state&&<View style={ui.stack}><Copy theme={theme} kind="title">Milestones</Copy>{!state.milestones.length&&<Copy kind="muted" theme={theme}>No milestones recorded yet.</Copy>}{state.milestones.map(item=><Card key={item.id} theme={theme}><Copy theme={theme} kind="title">{item.title}</Copy><Copy kind="muted" theme={theme}>{item.description}</Copy></Card>)}</View>}
 </ScrollView>;
}
