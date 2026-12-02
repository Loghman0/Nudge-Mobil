import {useEffect,useRef,useState} from 'react';
import {BackHandler,ScrollView,View} from 'react-native';
import {FoundationApi,SettingsApiError,type FoundationState,type FoundationInput} from './settings-api';
import {layout,type Theme} from './theme';
import {t,useLocale} from './i18n';
import {Action,Card,Copy,ui} from './components/native-ui';
import {useSkeleton} from './components/motion';
import {FormSkeleton} from './components/Skeletons';
export interface FoundationToolsProps{theme:Theme;api:FoundationApi;onBack?:()=>void;onSaved?:()=>Promise<void>|void}
export function FoundationTools({theme,api,onBack,onSaved}:FoundationToolsProps){
 useLocale();
 const [state,setState]=useState<FoundationState|null>(null),[answers,setAnswers]=useState<Record<string,'a'|'b'|'skip'>>({}),[step,setStep]=useState<number|null>(null),[review,setReview]=useState(false),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[blocked,setBlocked]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const mounted=useRef(true),locked=useRef(false),generation=useRef<number|null>(null);
 const disabled=loading||busy||blocked;
 useEffect(()=>{mounted.current=true;void reload();return()=>{mounted.current=false;};},[api]);
 useEffect(()=>{const back=BackHandler.addEventListener('hardwareBackPress',()=>{if(locked.current)return true;if(review){setReview(false);return true;}if(step!==null){setStep(step>0?step-1:null);return true;}if(onBack){onBack();return true;}return false;});return()=>back.remove();},[step,review,onBack]);
 function report(reason:unknown){if(mounted.current)setError(reason instanceof SettingsApiError?reason.message:t('foundation.error'));}
 async function reload(){if(locked.current)return;locked.current=true;setLoading(true);setError('');try{const result=await api.read();if(mounted.current){setState(result);generation.current=result.generation;setAnswers(Object.fromEntries(result.questions.flatMap(q=>q.saved?[[q.id,q.saved]]:[])));setStep(null);setReview(false);setBlocked(false);}}catch(reason){report(reason);}finally{locked.current=false;if(mounted.current)setLoading(false);}}
 async function save(){if(!state||generation.current===null||locked.current||disabled)return;locked.current=true;setBusy(true);setError('');
  const input:FoundationInput={expectedGeneration:generation.current,answers:state.questions.flatMap(q=>answers[q.id]?[{questionId:q.id,answer:answers[q.id]}]:[])};
  try{await api.complete(input);if(!mounted.current)return;setNotice(t('foundation.saved'));setStep(null);setReview(false);setBlocked(true);try{await onSaved?.();const result=await api.read();if(mounted.current){setState(result);generation.current=result.generation;setBlocked(false);}}catch{if(mounted.current)setNotice(t('foundation.savedReload'));}}
  catch(reason){if(mounted.current){report(reason);setBlocked(true);}}finally{locked.current=false;if(mounted.current)setBusy(false);}
 }
 const showStarter=useSkeleton(loading);
 const question=step===null?null:state?.questions[step];
 return <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={[ui.pageScroll,ui.pageContent]}>
  <Copy theme={theme} kind="muted">{t('foundation.intro')}</Copy>
  {showStarter&&<FormSkeleton theme={theme} fields={3}/>}{!!error&&<Copy theme={theme} live>{error}</Copy>}{!!notice&&<Copy theme={theme} live>{notice}</Copy>}
  {blocked&&<Copy theme={theme}>{t('foundation.blocked')}</Copy>}<Action label={t('foundation.reload')} theme={theme} disabled={busy||loading} onPress={()=>void reload()}/>
  {state&&!state.available&&<Card theme={theme}><Copy theme={theme}>{t('foundation.unavailable')}</Copy></Card>}
  {state?.available&&step===null&&!review&&<Card theme={theme}><Copy theme={theme}>{state.completed?t('foundation.complete'):t('foundation.optional')}</Copy><Action label={state.completed?t('foundation.reviewSaved'):t('foundation.start')} theme={theme} primary disabled={disabled} onPress={()=>state.completed?setReview(true):setStep(0)}/>{!state.completed&&<Action label={t('foundation.reviewOnly')} theme={theme} disabled={disabled} onPress={()=>setReview(true)}/>}</Card>}
  {question&&<Card theme={theme}><Copy theme={theme} kind="muted">{t('foundation.of',{index:step!+1,total:state!.questions.length})}</Copy><Copy theme={theme} kind="title">{question.prompt}</Copy>{([['a',question.optionA],['b',question.optionB],['skip',t('foundation.neither')]] as const).map(([value,label])=><Action key={value} label={label} theme={theme} selected={answers[question.id]===value} disabled={disabled||question.saved!==null} onPress={()=>setAnswers({...answers,[question.id]:value})}/>)}<Copy kind="muted" theme={theme}>{question.rationale}</Copy><Action label={step===state!.questions.length-1?t('foundation.reviewAnswers'):t('act.continue')} theme={theme} primary disabled={disabled} onPress={()=>{if(step===state!.questions.length-1){setReview(true);setStep(null);}else setStep(step!+1);}}/></Card>}
  {review&&state&&<Card theme={theme}><Copy theme={theme} kind="title">{t('foundation.reviewTitle')}</Copy>{state.questions.map(q=><View key={q.id} style={ui.smallStack}><Copy theme={theme}>{q.prompt}</Copy><Copy kind="muted" theme={theme}>{answers[q.id]==='a'?q.optionA:answers[q.id]==='b'?q.optionB:answers[q.id]==='skip'?t('foundation.skipped'):t('foundation.unanswered')}</Copy></View>)}{!state.completed&&<Action label={t('foundation.save')} theme={theme} primary disabled={disabled} onPress={()=>void save()}/>}<Action label={t('foundation.closeReview')} theme={theme} disabled={busy} onPress={()=>setReview(false)}/></Card>}
  {state&&<View style={ui.stack}><Copy theme={theme} kind="title">{t('foundation.milestones')}</Copy>{!state.milestones.length&&<Copy kind="muted" theme={theme}>{t('foundation.noMilestones')}</Copy>}{state.milestones.map(item=><Card key={item.id} theme={theme}><Copy theme={theme} kind="title">{item.title}</Copy><Copy kind="muted" theme={theme}>{item.description}</Copy></Card>)}</View>}
 </ScrollView>;
}
