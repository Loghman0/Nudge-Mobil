import {useCallback,useEffect,useRef,useState} from 'react';import {ActivityIndicator,Animated,AppState,BackHandler,Easing,Linking,ScrollView,StyleSheet,Text,View,useWindowDimensions,type ScrollViewInstance} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import {randomUUID} from 'expo-crypto';
import {DiscoveryApi,DiscoveryApiError,DISCOVERY_DOMAINS,DISCOVERY_MOODS,discoveryDomainLabel,type DiscoveryDomain,type DiscoveryMood,type DiscoveryProfile,type DiscoveryResponse,type NextQuestionInput,type NextQuestionResult,type SavedDiscoveryAnswer} from './discovery-api';
import {validateDiscoveryResponse} from './core/validation';
import {previewAnswerList,type PreviewAnswers} from './preview';
import {useNetwork} from './use-network';
import type {DiscoveryQuestion} from './core/types';
import {easeStandard,layout,motion,typography,type Theme} from './theme';
import {Action,ActionMenu,Card,Copy,ListRow,Snackbar,StatusBanner,StatusPill,TagChip,TopBar,ui,type TopBarAction} from './components/native-ui';
import {Confetti} from './components/Confetti';
import {secureStorage} from './secure-storage';
import {ProfilePanel} from './components/ProfilePanel';
import {QuestionInput} from './components/QuestionInput';
import {TopicSheet} from './components/TopicSheet';

import {type NativePage} from './components/NavigationDrawer';
import {BottomTabBar,type BottomTab} from './components/BottomTabBar';
import {RecentAnswers} from './components/RecentAnswers';
import {FadeIn,ScreenTransition,useReducedMotion,useSkeleton} from './components/motion';
import {CardsSkeleton,RowsSkeleton,TodaySkeleton} from './components/Skeletons';
import {AnswerMilestone} from './components/AnswerMilestone';
import {useFeedback} from './feedback';
import type {DailyNotificationQuestion} from './push-registration';
import {useNativePushControls} from './use-native-push';
import {DecisionApi} from './decision-api';
import {DecisionScreen} from './DecisionScreen';
import {AccountApi,AccountApiError} from './account-api';
import {AccountTools} from './AccountTools';
import {type AuthProvider} from './auth-form';
import {MoreApi} from './more-api';
import {MoreTools} from './MoreTools';
import type {SettingsApi,FoundationApi} from './settings-api';
import {FoundationTools} from './FoundationTools';
import {ErrorPage} from './components/StatePages';
import {PrivacyPolicy} from './components/PrivacyPolicy';
import {DeleteAccount} from './components/DeleteAccount';
import {t,useLocale,type Locale} from './i18n';
import type {Appearance} from './i18n';
import {answerCounts,completedDays,completedDaysFromExposures,extraAfterAsk,goalForToday,isSpecialStreak,localDayKey,todayCount,todayQuestionVisible,visibleStreak,weekPulse,WEEKLY_GOAL} from './today-summary';

export interface AccountScreenProps {
 theme:Theme;api:DiscoveryApi;userLabel:string;userEmail:string;previewAnswers:PreviewAnswers;previewQuestions:readonly DiscoveryQuestion[];
 userId:string;decisionApi:DecisionApi;accountApi:AccountApi;moreApi:MoreApi;settingsApi:SettingsApi;foundationApi:FoundationApi;onReauthenticate:()=>Promise<void>;
 provider:AuthProvider;onReauthenticateWithPassword?:(password:string)=>Promise<void>;
 onPreparePreviewClaim:()=>Promise<void>;
 onPreviewSaved:()=>Promise<void>;onSignOut:()=>Promise<void>;
 pushTarget?:{id:string;key:string}|null;
 dailyTarget?:{question:DailyNotificationQuestion;key:string}|null;
 reminderTarget?:{key:string}|null;
 returnSequence:number;
 appearance:Appearance;onAppearance:(appearance:Appearance)=>void;
 locale:Locale;onLocale:(locale:Locale)=>void;
}
type Job={run:()=>Promise<unknown>;done:()=>void|Promise<void>;label:string;refreshProfile?:boolean};
const answerNeedsReview=(response:DiscoveryResponse)=>response.kind==='text'||response.kind==='depends'&&!!response.context?.trim()||(response.kind==='choice'||response.kind==='multi_choice')&&!!response.reasoning?.trim();
const site='https://projectnudge.vercel.app';
function countTodayAnswers(answers:readonly SavedDiscoveryAnswer[]){
 return todayCount(answers);
}

/** The parent keys this component by verified account ID; account data never survives a switch. */
export function AccountScreen({theme,api,userId,decisionApi,accountApi,moreApi,settingsApi,foundationApi,onReauthenticate,provider,onReauthenticateWithPassword,userLabel,userEmail,previewAnswers,previewQuestions,onPreparePreviewClaim,onPreviewSaved,onSignOut,pushTarget,dailyTarget,reminderTarget,returnSequence,appearance,onAppearance,locale,onLocale}:AccountScreenProps){
 useLocale();
 const {play}=useFeedback();
 const push=useNativePushControls();
 const [tab,setTab]=useState<NativePage>('today');
 const [toolPage,setToolPage]=useState<'home'|'foundation'>('home');
 const [decisionTarget,setDecisionTarget]=useState<{mode:'compare'|'journal';id?:string;key:number}>({mode:'compare',key:0}),[preferencesSignal,setPreferencesSignal]=useState(0);
 const [profile,setProfile]=useState<DiscoveryProfile|null>(null),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[error,setError]=useState('');
 const [needsTerms,setNeedsTerms]=useState(false),[needsAuth,setNeedsAuth]=useState(false),[conflict,setConflict]=useState(false),[retryJob,setRetryJob]=useState<Job|null>(null);
 const [next,setNext]=useState<NextQuestionResult|null>(null),[value,setValue]=useState<DiscoveryResponse|null>(null),[questionError,setQuestionError]=useState('');
 const [showTopics,setShowTopics]=useState(false),[topic,setTopic]=useState<DiscoveryDomain|null>(null),[mode,setMode]=useState<'light'|'curious'|'reflect'>('light');
 const [moodChoice,setMoodChoice]=useState<{value:DiscoveryMood;chosenAt:number}|null>(null);
 const mood=moodChoice?.value??null;
 const today=useRef(new Date().toDateString());
 const [showPreview,setShowPreview]=useState(true),[confirmDiscard,setConfirmDiscard]=useState(false);
 const [previewSave,setPreviewSave]=useState<'idle'|'saving'|'failed'>('idle'),[previewError,setPreviewError]=useState('');
 const [refreshRequired,setRefreshRequired]=useState(false);
 const [toolsHeader,setToolsHeader]=useState<{title:string;back:()=>void}|null>(null),[celebrate,setCelebrate]=useState(false),[checksDue,setChecksDue]=useState(0),[youHintSeen,setYouHintSeen]=useState<boolean|null>(null);
 const [termsPrompt,setTermsPrompt]=useState<{version:string;minimumAge:number}|null>(null),[termsEligible,setTermsEligible]=useState(false),[termsAccepted,setTermsAccepted]=useState(false),[termsBusy,setTermsBusy]=useState(false),[termsError,setTermsError]=useState('');
 const termsAsked=useRef(false);
 const celebratedDay=useRef<string|null>(null),celebratedAll=useRef(false);
 const [snack,setSnack]=useState<string|null>(null),[savedFlash,setSavedFlash]=useState(false),[dailyDone,setDailyDone]=useState(false),[extra,setExtra]=useState(false);
 const stageOpacity=useRef(new Animated.Value(1)).current,stageX=useRef(new Animated.Value(0)).current,stageY=useRef(new Animated.Value(0)).current;
 const lastSaved=useRef<{questionId:string;answerId:string;revision:number}|null>(null),lastSavedQuestion=useRef<NextQuestionResult|null>(null),prefetched=useRef<NextQuestionResult|null>(null),answeredNotice=useRef(''),autoContinues=useRef(0);
 const [askingMore, setAskingMore] = useState(false);
 const reduced=useReducedMotion(),profileRef=useRef(profile),{height:windowHeight}=useWindowDimensions();
 profileRef.current=profile;
 const compactToday=windowHeight<700;
 const onToolsHeader=useCallback((header:{title:string;back:()=>void}|null)=>setToolsHeader(header),[]);

 const handledDaily=useRef<string|null>(null);
 const handledReminder=useRef<string|null>(null);
 const handledDecision=useRef<string|null>(null);
 const handledReturn=useRef(returnSequence);
 const mounted=useRef(true),locked=useRef(false),epoch=useRef(0),initialQuestion=useRef(false),counts=useRef({sessionAnswers:0,consecutiveSkips:0});
 const scroll=useRef<ScrollViewInstance>(null);
 const preview=previewAnswerList(previewAnswers,previewQuestions);
 const accountHasAnswers=(profile?.answers?.length??0)>0;
 const previewNeedsSave=showPreview&&preview.length>0&&!accountHasAnswers;
 const orphanPreviewCleared=useRef(false);
 useEffect(()=>{
  if(!profile?.available||!accountHasAnswers||preview.length===0||orphanPreviewCleared.current)return;
  orphanPreviewCleared.current=true;
  void onPreviewSaved().catch(()=>{});
 },[profile?.available,accountHasAnswers,preview.length,onPreviewSaved]);
 const {online,reconnectTick}=useNetwork();
 const retryJobRef=useRef<Job|null>(null),handledReconnect=useRef(0);
 useEffect(()=>{retryJobRef.current=retryJob;},[retryJob]);
 const disabled=busy||loading||!!retryJob||needsTerms||needsAuth||refreshRequired||!!termsPrompt;
 const fatal=!loading&&!profile&&!!error;
 useEffect(()=>{
  const listener=AppState.addEventListener('change',state=>{
   if(state==='background')setMoodChoice(null);
   if(state==='active'&&today.current!==new Date().toDateString()){
    today.current=new Date().toDateString();
    initialQuestion.current=false;
    setNext(null);
    setValue(null);
   }
  });
  return()=>listener.remove();
 },[]);
 useEffect(()=>{
  if(!moodChoice)return;
  const timer=setTimeout(()=>setMoodChoice(current=>current===moodChoice?null:current),Math.max(0,3600000-(Date.now()-moodChoice.chosenAt)));
  return()=>clearTimeout(timer);
 },[moodChoice]);
 function chooseMood(chosen:DiscoveryMood|null){
  setMoodChoice(chosen?{value:chosen,chosenAt:Date.now()}:null);
 }
 function applyQuestionSettings(chosenTopic:DiscoveryDomain|null,chosenMode:'light'|'curious'|'reflect',chosenMood:DiscoveryMood|null){
  if(disabled||locked.current)return;
  chooseMood(chosenMood);
  counts.current={sessionAnswers:0,consecutiveSkips:0};
  initialQuestion.current=true;
  ask(true,true,false,chosenTopic,chosenMode,chosenMood);
 }
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;epoch.current++;};},[]);
 const report=useCallback((reason:unknown)=>{
  if(!mounted.current)return;
  setError(reason instanceof DiscoveryApiError?reason.message:'Could not finish this step. Check your connection and try again.');
  setNeedsTerms(reason instanceof DiscoveryApiError&&reason.code==='needs_terms');
  setNeedsAuth(reason instanceof DiscoveryApiError&&reason.status===401);
  setConflict(reason instanceof DiscoveryApiError&&reason.status===409);
 },[]);
 const refresh=useCallback(async()=>{
  const request=++epoch.current;
  await accountApi.syncDeviceTimezone();
  const result=await api.profile();
  if(!mounted.current||request!==epoch.current)return null;
  setProfile(result);setNeedsTerms(false);setNeedsAuth(false);setRefreshRequired(false);return result;
 },[api,accountApi]);
 useEffect(()=>{
  void refresh().catch(report).finally(()=>{if(mounted.current)setLoading(false);});
 },[refresh,report]);
 useEffect(()=>{
  if(reconnectTick===0||handledReconnect.current===reconnectTick)return;
  handledReconnect.current=reconnectTick;
  // Back online: a question that failed while offline is asked again without a manual tap.
  void refresh().then(()=>{if(mounted.current&&retryJobRef.current)void perform(retryJobRef.current);}).catch(report);
 },[reconnectTick,refresh,report]);
 useEffect(()=>{
  if(handledReturn.current===returnSequence||busy||loading||locked.current)return;
  handledReturn.current=returnSequence;
  setShowTopics(false);
  setConfirmDiscard(false);
  if(dailyTarget&&dailyTarget.key!==handledDaily.current||pushTarget&&pushTarget.key!==handledDecision.current||reminderTarget&&reminderTarget.key!==handledReminder.current)return;
  setTab('today');
  scroll.current?.scrollTo({y:0,animated:false});
  if(retryJob||refreshRequired)return;
  initialQuestion.current=false;
  counts.current={sessionAnswers:0,consecutiveSkips:0};
  setNext(null);
  setValue(null);
  setTopic(null);
  setMode('light');
  setQuestionError('');
 },[returnSequence,busy,loading,dailyTarget,pushTarget,reminderTarget,retryJob,refreshRequired]);
 useEffect(()=>{scroll.current?.scrollTo({y:0,animated:false});if(tab!=='account')setToolsHeader(null);},[tab]);
 // One quiet read per load: the You tab only needs to know whether a check-in is waiting.
 useEffect(()=>{
  if(!profile?.available||loading)return;
  let active=true;
  void accountApi.checkins().then(result=>{if(active)setChecksDue(result.checkins.filter(check=>!check.read_at).length);}).catch(()=>{});
  return()=>{active=false;};
 },[profile?.available,loading,accountApi]);
 /** One burst when the day's goal is reached; the stored day survives restarts and navigation. */
 async function celebrateCompletion(){
  const day=new Date().toDateString();
  if(celebratedDay.current===day)return;
  celebratedDay.current=day;
  const key='nudge.celebrated.complete.v1.'+userId;
  const stored=await secureStorage.getItem(key).catch(()=>null);
  if(stored===day||!mounted.current)return;
  await secureStorage.setItem(key,day).catch(()=>{});
  if(mounted.current)setCelebrate(true);
 }
 /** The final burst, once ever, when the question engine has nothing left to ask. */
 async function celebrateAllQuestions(){
  if(celebratedAll.current)return;
  celebratedAll.current=true;
  const key='nudge.celebrated.all.v1.'+userId;
  const stored=await secureStorage.getItem(key).catch(()=>null);
  if(stored==='yes')return;
  await secureStorage.setItem(key,'yes').catch(()=>{});
  if(mounted.current)setCelebrate(true);
 }
 /** The Today dot means today's question is unanswered; answering any question clears it for the day. */
 async function markDailyDone(){
  const day=new Date().toDateString();
  if(mounted.current)setDailyDone(true);
  await secureStorage.setItem('nudge.daily.done.v1.'+userId,day).catch(()=>{});
 }
 useEffect(()=>{let active=true;void secureStorage.getItem('nudge.daily.done.v1.'+userId).then(day=>{if(active)setDailyDone(day===new Date().toDateString());}).catch(()=>{});return()=>{active=false;};},[userId]);
 /** One-time pointer from the first saved answer to Your answers. */
 useEffect(()=>{let active=true;void secureStorage.getItem('nudge.youhint.v1.'+userId).then(value=>{if(active)setYouHintSeen(value==='seen');}).catch(()=>{if(active)setYouHintSeen(false);});return()=>{active=false;};},[userId]);
 const hasAnswers=!!profile?.available&&profile.answers.some(answer=>answer.response.kind!=='skip');
 const youHint=youHintSeen===false&&hasAnswers;
 const countsToday=profile?.available?answerCounts(profile.answers):new Map<string,number>();
 const answeredToday=profile?.available?todayCount(profile.answers):0;
 const completed=profile?.available?(profile.exposures.some(exposure=>exposure.localDay)?completedDaysFromExposures(profile.exposures)??completedDays(profile.answers):completedDays(profile.answers)):new Set<string>();
 const goalToday=goalForToday(completed);
 const streak=visibleStreak(completed,answeredToday,goalToday);
 const pulse=weekPulse(completed,answeredToday,goalToday);
 const pulseDays=pulse.filter(Boolean).length;
 const goalMet=answeredToday>=goalToday;
 const questionShown=todayQuestionVisible(next,extra,goalMet);
 const todayAnswers=profile?.available?profile.answers.filter(answer=>answer.response.kind!=='skip'&&localDayKey(new Date(answer.answeredAt))===localDayKey()).sort((a,b)=>b.answeredAt.localeCompare(a.answeredAt)).slice(0,3):[];
 useEffect(()=>{if(next?.reason==='exhausted')void celebrateAllQuestions();},[next?.reason]);
 useEffect(()=>{if(tab!=='you'||!youHint||youHintSeen!==false)return;setYouHintSeen(true);void secureStorage.setItem('nudge.youhint.v1.'+userId,'seen').catch(()=>{});},[tab,youHint,youHintSeen,userId]);
 /** A new or updated agreement is offered right after the account loads, never inside a hidden menu. */
 useEffect(()=>{
  if(termsAsked.current||!profile?.available||loading||previewNeedsSave)return;
  termsAsked.current=true;let active=true;
  void accountApi.profile().then(snapshot=>{
   if(active&&mounted.current&&snapshot.profile.terms_version!==snapshot.policyVersion)setTermsPrompt({version:snapshot.policyVersion,minimumAge:snapshot.minimumAge});
  }).catch(()=>{});
  return()=>{active=false;};
 },[profile?.available,loading,previewNeedsSave,accountApi]);
 async function saveTerms(){
  if(!termsPrompt||!termsEligible||!termsAccepted||termsBusy)return;
  setTermsBusy(true);setTermsError('');
  try{
   await accountApi.terms(termsPrompt.version,true,true);
   if(!mounted.current)return;
   setTermsPrompt(null);setTermsEligible(false);setTermsAccepted(false);setNotice(t('screen.agreementSaved'));
   void reload();
  }catch(reason){if(mounted.current)setTermsError(reason instanceof Error?reason.message:t('screen.agreementError'));}
  finally{if(mounted.current)setTermsBusy(false);}
 }
 function openLegal(path:string){void Linking.openURL('https://projectnudge.vercel.app'+path).catch(()=>setTermsError(t('screen.browserError')));}
 /** The pause after a few answers is an invitation, not a stop; Today keeps serving until the daily goal. */
 useEffect(()=>{if(next?.question||next?.reason==='exhausted')autoContinues.current=0;},[next]);
 useEffect(()=>{
  if(tab!=='today'||disabled||loading||busy||!online)return;
  if(!profile?.available||goalMet)return;
  if(!next||next.question||next.reason!=='pause'||autoContinues.current>=3)return;
  autoContinues.current+=1;
  ask(false,false,true);
 },[tab,disabled,loading,busy,online,profile?.available,answeredToday,next]);
 /** Slide the card out, swap in the next question, then settle it back. */
 function transitionStage(direction:'left'|'up',update:()=>void){
  if(reduced){
   Animated.timing(stageOpacity,{toValue:0,duration:100,useNativeDriver:true}).start(()=>{
    update();
    Animated.timing(stageOpacity,{toValue:1,duration:120,useNativeDriver:true}).start();
   });
   return;
  }
  const axis=direction==='left'?stageX:stageY,out=direction==='left'?260:motion.exit;
  Animated.parallel([
   Animated.timing(stageOpacity,{toValue:0,duration:out,easing:Easing.bezier(...easeStandard),useNativeDriver:true}),
   Animated.timing(axis,{toValue:direction==='left'?-48:-24,duration:out,easing:Easing.bezier(...easeStandard),useNativeDriver:true}),
  ]).start(()=>{
   update();
   axis.setValue(direction==='left'?48:24);
   Animated.parallel([
    Animated.timing(stageOpacity,{toValue:1,duration:motion.enter,easing:Easing.bezier(...easeStandard),useNativeDriver:true}),
    Animated.timing(axis,{toValue:0,duration:motion.enter,easing:Easing.bezier(...easeStandard),useNativeDriver:true}),
   ]).start();
  });
 }
 function nextInput(daily=false,change=false,continueAfterPause=true){
  const current=profileRef.current;
  return {requestId:randomUUID(),expectedGeneration:current?.generation??0,daily,change,topic,mode,mood,localHour:new Date().getHours(),...counts.current,continueAfterPause};
 }
 async function loadNextQuestion(){
  if(!profileRef.current)return;
  let result:NextQuestionResult|undefined;
  await perform({run:async()=>{result=await api.next(nextInput());},done:()=>{setNext(result!);setValue(null);setQuestionError('');},label:'',refreshProfile:false});
 }
  const subScreen=tab==='recent'||tab==='about'||tab==='tools'||tab==='account'||tab==='privacy'||tab==='exit';
 const initials=(userLabel.trim().split(/\s+/).filter(Boolean).map(part=>part[0]).slice(0,2).join('')||'N').toUpperCase();
 const barTitle=tab==='today'?t('tab.today'):tab==='you'?t('tab.you'):tab==='recent'?t('nav.answers'):tab==='about'?t('nav.reflections'):tab==='tools'?(toolPage==='foundation'?t('nav.foundation'):t('you.tools')):tab==='account'?(toolsHeader?.title??t('you.settings')):tab==='privacy'?t('nav.privacy'):t('nav.exit');
 const barBack=tab==='today'||tab==='you'?undefined:tab==='tools'?(toolPage==='foundation'?()=>setToolPage('home'):()=>setTab('you')):tab==='account'?(toolsHeader?.back??(()=>setTab('you'))):()=>setTab('you');
 const barActions:readonly TopBarAction[]|undefined=tab==='today'?[{icon:'happy-outline',label:mood?`Mood and topic, ${DISCOVERY_MOODS.find(item=>item.id===mood)!.label} chosen`:'Mood and topic',active:!!mood,disabled,onPress:()=>setShowTopics(true)}]:undefined;
 const tabDots={today:!!(profile?.available&&next?.question&&!next.answered&&!dailyDone),you:checksDue>0||youHint};
 useEffect(()=>{const listener=BackHandler.addEventListener('hardwareBackPress',()=>{
  if(showTopics){setShowTopics(false);return true;}
  if(tab==='today'&&next?.question){closeQuestion();return true;}
  if(tab==='recent'||tab==='about'||tab==='tools'||tab==='account'||tab==='privacy'||tab==='exit'){setTab('you');return true;}
  if(tab!=='today'){setTab('today');return true;}
  return false;
 });return()=>listener.remove();},[tab,showTopics,next]);

 function closeQuestion(){
  if(!next?.question)return;
  setNext({question:null,reason:'pause',generation:next.generation});
  setValue(null);setQuestionError('');
 }

 // A failed mutation keeps its exact closure, UUID, revision, payload and privacy generation.
 async function perform(job:Job):Promise<boolean>{
  if(locked.current||!mounted.current)return false;
  locked.current=true;setBusy(true);setError('');setNotice('');
  try{
   await job.run();
   if(!mounted.current)return false;
   setRetryJob(null);setConflict(false);if(job.label==='Answer saved.'||job.label==='Answer corrected.')play('saved');
   try{await job.done();}catch{if(mounted.current)setNotice(t('screen.savedPreviewPending'));}
   if(!mounted.current)return true;
   try{if(job.refreshProfile!==false)await refresh();if(mounted.current&&job.label&&!['Answer saved.','Question skipped.'].includes(job.label))setNotice(current=>current||job.label);}
   catch{if(mounted.current){setRefreshRequired(true);setNotice(t('screen.savedRefresh'));}}
   return true;
  }catch(reason){if(mounted.current){
   if(reason instanceof DiscoveryApiError&&reason.code==='answer_review'){
    setRetryJob(null);setError('');setQuestionError(reason.message);
   }else if(reason instanceof DiscoveryApiError&&reason.code==='support'){
    setRetryJob(null);setValue(null);setNext({question:null,reason:'pause',generation:profile?.generation??0});
   }else setRetryJob(job);
   report(reason);
  }return false;}
  finally{locked.current=false;if(mounted.current)setBusy(false);}
 }
 async function reload(){
  if(locked.current)return;
  locked.current=true;setLoading(true);setError('');setNotice('');
  try{
   await refresh();
   if(mounted.current){setConflict(false);setNext(null);setValue(null);setQuestionError('');initialQuestion.current=false;if(retryJobRef.current)void perform(retryJobRef.current);else setRetryJob(null);}
  }catch(reason){report(reason);}finally{locked.current=false;if(mounted.current)setLoading(false);}
 }
 function ask(daily:boolean,change=false,continueAfterPause=false,chosenTopic=topic,chosenMode=mode,chosenMood=mood,notificationQuestion?:DailyNotificationQuestion,onSettled?:()=>void){
  if(!profile||disabled)return;
  const input:NextQuestionInput={requestId:randomUUID(),expectedGeneration:profile.generation,daily,change,topic:chosenTopic,mode:chosenMode,mood:chosenMood,
   localHour:new Date().getHours(),...counts.current,continueAfterPause,notificationQuestion};
  let result:NextQuestionResult;
  void perform({run:async()=>{await accountApi.syncDeviceTimezone();result=await api.next(input);},done:()=>{
   // A fresh request always ends fully visible, even if a previous transition was cut short.
   stageOpacity.stopAnimation();stageOpacity.setValue(1);stageX.setValue(0);stageY.setValue(0);
   setNext(result!);setValue(null);setQuestionError('');setShowTopics(false);setTopic(chosenTopic);setMode(chosenMode);
   setExtra(current=>extraAfterAsk(current,result));
   onSettled?.();
  },label:'',refreshProfile:false});
 }
 /** Swaps the completion card for one more question; the request survives until a question arrives. */
 function oneMore(){
  if(disabled)return;
  setAskingMore(true);
  setExtra(true);
  ask(false,false,true,topic,mode,mood,undefined,()=>setAskingMore(false));
 }
 useEffect(()=>{
  if(!dailyTarget||handledDaily.current===dailyTarget.key||disabled||!profile?.available||previewNeedsSave||locked.current)return;
  handledDaily.current=dailyTarget.key;
  initialQuestion.current=true;
  setTab('today');
  // A tapped daily reminder must surface its question even after today's goal is already met.
  setExtra(true);
  ask(true,false,false,null,'light',null,dailyTarget.question);
 },[dailyTarget,disabled,profile,previewNeedsSave]);
 useEffect(()=>{
  if(!reminderTarget||handledReminder.current===reminderTarget.key||disabled||!profile?.available||previewNeedsSave||locked.current)return;
  handledReminder.current=reminderTarget.key;
  initialQuestion.current=true;
  setTab('today');
  setExtra(true);
  ask(true);
 },[reminderTarget,disabled,profile,previewNeedsSave]);
 // A notification for a question that was already answered opens Today with an honest note.
 useEffect(()=>{
  if(!dailyTarget||handledDaily.current!==dailyTarget.key||!next?.answered||lastSaved.current)return;
  if(answeredNotice.current===dailyTarget.key)return;
  answeredNotice.current=dailyTarget.key;setSnack('Already answered');
 },[dailyTarget,next?.answered]);
 useEffect(()=>{
  if(tab!=='today'||!profile||!profile.available||loading||busy||retryJob||initialQuestion.current||next?.answered||previewNeedsSave||goalMet||extra||dailyTarget&&handledDaily.current!==dailyTarget.key||reminderTarget&&handledReminder.current!==reminderTarget.key)return;
  initialQuestion.current=true;ask(true);
  // The ref makes this a one-time daily reservation, never an answer save.
 },[tab,profile,loading,busy,retryJob,previewNeedsSave,dailyTarget,reminderTarget,goalMet,extra]);
  function saveAnswer(responseOverride?:DiscoveryResponse,direction:'left'|'up'='left'){
  if(!profile||!next?.question||next.answered||disabled)return;
  const question=next.question,previous=next;
  const parsed=validateDiscoveryResponse(question,responseOverride??value);
  if(!parsed.value){setQuestionError(parsed.error??'Choose an answer or skip.');return;}
  const response=parsed.value;
  if(response.kind!=='skip')lastSavedQuestion.current=previous;
  const input={requestId:randomUUID(),expectedGeneration:next.generation,answers:[{questionId:question.id,questionVersion:question.version,response}]};
  void perform({run:async()=>{
   if(answerNeedsReview(response)){
    const reviewed=await api.reviewAnswer(input);
    if(!reviewed.saved)throw new DiscoveryApiError(422,'answer_review',reviewed.message||'Could you explain that a little more, or skip this question?');
   }else await api.answer(input);
  },done:async()=>{
   const updated=await refresh().catch(()=>null);
   if(updated){
    profileRef.current=updated;
    if(response.kind!=='skip'){
     const saved=[...updated.answers].reverse().find(answer=>answer.questionId===question.id);
     if(saved)lastSaved.current={questionId:question.id,answerId:saved.id,revision:saved.revision};
    }
   }
   counts.current={sessionAnswers:counts.current.sessionAnswers+1,consecutiveSkips:response.kind==='skip'?counts.current.consecutiveSkips+1:0};
   setValue(null);setQuestionError('');setSavedFlash(response.kind!=='skip');setExtra(false);
   if(response.kind==='skip')setSnack('Question skipped');
   else{
    void markDailyDone();
    if(answeredToday===0)void push?.requestAfterAnswer();
   }
   // Reserve the next question now, so the card can slide straight into it.
   const current=profileRef.current,savedToday=updated?countTodayAnswers(updated.answers):answeredToday+(response.kind==='skip'?0:1);
   if(response.kind!=='skip'&&!extra&&savedToday>=goalToday)void celebrateCompletion();
   if(savedToday>=goalToday){
    prefetched.current={question:null,reason:'pause',generation:current?.generation??previous.generation};
   }else if(current){
    const following={requestId:randomUUID(),expectedGeneration:current.generation,daily:false,change:false,topic,mode,mood,localHour:new Date().getHours(),...counts.current,continueAfterPause:true};
    try{prefetched.current=await api.next(following);}catch{prefetched.current=null;}
   }
  },label:response.kind==='skip'?'Question skipped.':'Answer saved.',refreshProfile:false}).then(ok=>{
   if(!ok){setSavedFlash(false);return;}
   transitionStage(direction,()=>{
    setSavedFlash(false);
    if(prefetched.current){setNext(prefetched.current);prefetched.current=null;setValue(null);setQuestionError('');}
    else void loadNextQuestion();
   });
  });
 }
 /** Keeps the answers given before sign-in. It runs once and retries on request. */
 async function claimPreview(){
  if(!profile||disabled||!preview.length||locked.current)return;
  locked.current=true;setBusy(true);setError('');setPreviewError('');setPreviewSave('saving');
  try{
   // Bind the preview to this account before it is sent.
   await onPreparePreviewClaim();
   if(!mounted.current)return;
   const input={requestId:randomUUID(),expectedGeneration:profile.generation,answers:preview};
   await api.claim(input);
   await onPreviewSaved();
   if(!mounted.current)return;
   setPreviewSave('idle');setNotice(t('screen.answersSaved'));setShowPreview(false);
   setNext(null);setValue(null);initialQuestion.current=false;
   try{await refresh();}catch{if(mounted.current)setNotice(t('screen.answersSavedReload'));}
  }catch(reason){
   if(!mounted.current)return;
   setPreviewSave('failed');
   if(reason instanceof DiscoveryApiError&&reason.status===401)setNeedsAuth(true);
   setPreviewError(reason instanceof DiscoveryApiError&&reason.message?reason.message:'Could not save your answers to your account. Check your connection and try again.');
  }finally{locked.current=false;if(mounted.current)setBusy(false);}
 }
 useEffect(()=>{
  if(!previewNeedsSave||previewSave!=='idle'||!profile||!profile.available||loading||busy||locked.current||!preview.length)return;
  void claimPreview();
  // One attempt per preview. A failure shows a plain retry, never a loop.
 },[previewNeedsSave,previewSave,profile,loading,busy,preview.length]);
 async function discardPreview(){
  if(locked.current)return;locked.current=true;setBusy(true);
  try{await onPreviewSaved();if(mounted.current){setShowPreview(false);setConfirmDiscard(false);}}
  catch{if(mounted.current)setError(t('screen.previewClearError'));}
  finally{locked.current=false;if(mounted.current)setBusy(false);}
 }
 function edit(answer:SavedDiscoveryAnswer,response:DiscoveryResponse,onSaved?:()=>void){
  if(!profile||disabled)return Promise.resolve(false);
  const input={requestId:randomUUID(),expectedGeneration:profile.generation,expectedRevision:answer.revision,response};
  return perform({run:()=>api.edit(answer.id,input),done:()=>{setNext(null);onSaved?.();},label:'Answer corrected.'});
 }
 function toggle(answer:SavedDiscoveryAnswer){
  if(!profile||disabled)return Promise.resolve(false);
  const input={requestId:randomUUID(),expectedGeneration:profile.generation,expectedRevision:answer.revision,active:!answer.active};
  return perform({run:()=>api.edit(answer.id,input),done:()=>{setNext(null);},label:input.active?'Answer included in your profile.':'Answer excluded from your profile.'});
 }
 function remove(answer:SavedDiscoveryAnswer){
  if(!profile||disabled)return Promise.resolve(false);
  const input={requestId:randomUUID(),expectedGeneration:profile.generation,expectedRevision:answer.revision};
  return perform({run:()=>api.remove(answer.id,input),done:()=>{setNext(null);},label:'Answer deleted.'});
 }
 async function open(path:string){try{await Linking.openURL(site+path);}catch{if(mounted.current)setError(t('screen.browserError'));}}
 async function signOut(){
  if(locked.current)return;locked.current=true;setBusy(true);setError('');
  try{await onSignOut();}catch{if(mounted.current)setError(t('screen.signOutError'));}
  finally{locked.current=false;if(mounted.current)setBusy(false);}
 }
 async function deleteWithReauth(){
  if(locked.current)return;locked.current=true;setBusy(true);setError('');
  try{
   try{await accountApi.deleteAccount('DELETE');}
   catch(reason){
    if(reason instanceof AccountApiError&&reason.code==='reauthenticate'){await onReauthenticate();await accountApi.deleteAccount('DELETE');}
    else throw reason;
   }
  }finally{locked.current=false;if(mounted.current)setBusy(false);}
 }
 function openDecision(mode:'compare'|'journal',id?:string){setDecisionTarget(current=>({mode,id,key:current.key+1}));setTab('decide');}
 useEffect(()=>{
  if(!pushTarget||handledDecision.current===pushTarget.key||busy||loading)return;
  handledDecision.current=pushTarget.key;
  openDecision('journal',pushTarget.id);
 },[pushTarget,busy,loading]);
 async function privacyChanged(){await onPreviewSaved();setNext(null);setValue(null);setRetryJob(null);initialQuestion.current=false;await reload();}
 const showMain=useSkeleton(loading||!profile?.available);
 const bottomTab:BottomTab=tab==='today'?'today':tab==='decide'?(decisionTarget.mode==='journal'?'journal':'decide'):'you';
 return <View style={styles.shell}><View style={styles.region}><ScreenTransition identity={subScreen?`${tab}/${toolsHeader?.title??''}`:tab} mode={subScreen?'push':'fade'}>
  {tab==='decide'?<DecisionScreen key={decisionTarget.key} theme={theme} api={decisionApi} settingsApi={settingsApi} userId={userId} personalInsights={profile?.aiInsights.filter(i=>i.state==='confirmed').map(insight=>({insight,sourceQuestion:profile.answers.find(a=>a.id===insight.answerId)?.question.prompt??'Discovery answer'}))??[]} sessionMood={mood} onMoodChange={chooseMood} initialMode={decisionTarget.mode} initialDecisionId={decisionTarget.id} onExit={()=>setTab('today')}/>:tab==='tools'||tab==='account'||tab==='exit'?<View style={styles.page}><TopBar theme={theme} title={barTitle} onBack={barBack}/>{tab==='tools'?(toolPage==='foundation'?<FoundationTools theme={theme} api={foundationApi} onBack={()=>setToolPage('home')} onSaved={()=>void refresh().catch(report)}/>:<MoreTools theme={theme} api={moreApi} userId={userId} onOpenDecision={id=>openDecision('journal',id)} onFoundation={()=>setToolPage('foundation')} onExit={()=>setTab('you')}/>):tab==='account'?<AccountTools theme={theme} api={accountApi} onHeader={onToolsHeader} onSignOut={onSignOut} onReauthenticate={onReauthenticate} provider={provider} onReauthenticateWithPassword={onReauthenticateWithPassword} onDataChanged={privacyChanged} onTermsAccepted={reload} onDecision={id=>openDecision('journal',id)} onExit={()=>setTab('you')} onPrivacyPage={()=>setTab('privacy')} onExitPage={()=>setTab('exit')} checksDue={checksDue} onChecksChanged={setChecksDue} appearance={appearance} onAppearance={onAppearance} locale={locale} onLocale={onLocale}/>:<DeleteAccount theme={theme} busy={busy} onRecordReasons={async(reasons,kind)=>{await accountApi.recordExitReasons(reasons,kind);}} onPause={()=>signOut()} onDelete={()=>deleteWithReauth()}/>}</View>:<View style={styles.page}><TopBar theme={theme} title={barTitle} onBack={barBack} actions={barActions}/><ScrollView ref={scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={[ui.pageScroll,tab==='today'&&styles.scrollFill]}>
   <View style={[ui.pageContent,tab==='today'&&styles.contentFill]}>
    {!online&&<View style={styles.offlineRow}><View style={styles.offlineText}><StatusBanner theme={theme} tone="warning">{t('status.offline')}</StatusBanner></View><Action label={t('act.retry')} variant="quiet" theme={theme} onPress={()=>void reload()}/></View>}
    {!!notice&&<Card theme={theme}><StatusBanner theme={theme}>{notice}</StatusBanner>{refreshRequired&&<Action label={t('screen.refreshAnswers')} theme={theme} disabled={busy||loading} onPress={()=>void reload()}/>}</Card>}
    {(!!error||!!retryJob)&&!fatal&&<Card theme={theme}>{!!error&&<StatusBanner theme={theme} tone="danger">{error}</StatusBanner>}
     {!!retryJob&&!needsAuth&&!needsTerms&&!conflict&&<Action label={t('screen.retrySame')} theme={theme} primary disabled={busy||loading} onPress={()=>void perform(retryJob)}/>}
     {needsTerms&&<Action label={t('screen.reviewTerms')} theme={theme} disabled={busy} onPress={()=>setTab('account')}/>}
     {needsAuth&&<Action label={t('screen.reconnect')} theme={theme} disabled={busy} onPress={()=>void signOut()}/>}
    </Card>}
    {showMain&&!fatal&&(tab==='today'?<TodaySkeleton theme={theme}/>:tab==='privacy'?<CardsSkeleton theme={theme}/>:<RowsSkeleton theme={theme} count={tab==='you'?6:7}/>)}
    {profile&&!profile.available&&<Card theme={theme}><Copy theme={theme}>{t('screen.historyUnavailable')}</Copy><Action label={t('screen.refresh')} theme={theme} disabled={busy||loading} onPress={()=>void reload()}/></Card>}
    {fatal&&online?<ErrorPage theme={theme} message={error} onRetry={()=>void reload()}/>:fatal?<Card theme={theme}><Copy theme={theme} kind="title">{t('status.offlineTitle')}</Copy><Copy theme={theme}>{t('status.offlineBody')}</Copy><Action label={t('screen.refresh')} theme={theme} disabled={busy||loading} onPress={()=>void reload()}/></Card>:showMain?null:<FadeIn fill={tab==='today'}>
    {tab==='today'&&profile?.available&&previewNeedsSave&&previewSave==='failed'&&<Card theme={theme}>
     <Copy theme={theme} kind="title">{previewSave==='failed'?'Keep your answers':'Welcome to Nudge'}</Copy>
     {previewSave==='failed'&&<Copy theme={theme}>{t('screen.previewKept')}</Copy>}
     {!!previewError&&<Copy theme={theme} live>{previewError}</Copy>}
     {previewSave==='failed'&&<Action label={t('screen.tryAgain')} theme={theme} primary disabled={disabled} onPress={()=>{setPreviewSave('idle');void claimPreview();}}/>}
     {previewSave==='failed'&&<Action label={t('screen.discard')} theme={theme} disabled={disabled} onPress={()=>setConfirmDiscard(true)}/>}
     {confirmDiscard&&<View style={ui.stack}><Copy theme={theme}>{t('screen.discardBody')}</Copy><Action label={t('screen.clearThem')} theme={theme} disabled={disabled} onPress={()=>void discardPreview()}/><Action label={t('screen.keepThem')} theme={theme} disabled={disabled} onPress={()=>setConfirmDiscard(false)}/></View>}
    </Card>}
    {tab==='today'&&profile?.available&&!previewNeedsSave&&<View style={styles.todayBody}>
     {goalMet&&!extra?<Card theme={theme} variant="task" style={[styles.todayCard,{gap:compactToday?8:layout.space.sm}]}>
      <View style={styles.doneHead}>
       <View style={[styles.doneBadge,{backgroundColor:theme.successSurface}]}><Ionicons name="checkmark" size={22} color={theme.success}/></View>
       <View style={styles.doneText}>
        <Copy theme={theme} kind="hero">{goalToday===WEEKLY_GOAL?t('today.weeklyDone'):t('today.done')}</Copy>
        <Copy theme={theme} kind="muted">{goalToday===WEEKLY_GOAL?t('today.weeklyBody',{count:answeredToday}):t('today.doneBody',{count:answeredToday})}</Copy>
       </View>
      </View>
      <View style={[styles.streakPanel,{backgroundColor:theme.highlightSurface}]}>
       <View style={styles.streakHead}>
        <Ionicons name="flame-outline" size={18} color={theme.accent}/>
        <Text style={[typography.cardTitle,{color:theme.text,flex:1}]}>{streak>1?(isSpecialStreak(streak)?(streak%30===0?t('today.streakMonth',{count:streak}):t('today.streakWeek',{count:streak})):t('today.streak',{count:streak})):streak===1?t('today.streakFirst'):t('today.streakStart')}</Text>
        <Text style={[typography.caption,{color:theme.muted}]}>{pulseDays}/7</Text>
       </View>
       <View accessible accessibilityLabel={`${t('today.week')}: ${pulseDays}/7`} style={styles.weekRow}>
        {pulse.map((active,index)=><View key={index} style={[styles.weekBar,{backgroundColor:active?theme.accent:theme.line}]}/>)}
       </View>
      </View>
      <View accessible accessibilityRole="progressbar" accessibilityValue={{min:0,max:goalToday,now:Math.min(answeredToday,goalToday),text:t('today.ofToday',{value:answeredToday,goal:goalToday})}} style={[styles.goalTrack,{backgroundColor:theme.line}]}>
       <View accessible={false} style={[styles.goalFill,{backgroundColor:theme.accent,width:`${Math.min(100,answeredToday/goalToday*100)}%`}]}/>
      </View>
      <Copy theme={theme} kind="caption">{t('today.ofToday',{value:answeredToday,goal:goalToday})}</Copy>
      {todayAnswers.length>0&&<View style={styles.doneAnswers}>
       <Copy theme={theme} kind="caption">{t('today.todayAnswers')}</Copy>
       {todayAnswers.map(answer=><View key={answer.id} style={styles.doneAnswer}>
        <Text style={[typography.caption,{color:theme.accent}]}>{discoveryDomainLabel(answer.question.domain)}</Text>
        <Text numberOfLines={2} style={[typography.body,{color:theme.text}]}>{answer.question.prompt}</Text>
       </View>)}
      </View>}
      <Action label={t('today.review')} theme={theme} primary disabled={disabled} onPress={()=>setTab('recent')}/>
      <View style={ui.row}>
       <View style={styles.doneHalf}><Action label={t('today.oneMore')} theme={theme} variant="quiet" disabled={disabled||askingMore} onPress={oneMore}/></View>
       <View style={styles.doneHalf}><Action label={t('today.decide')} theme={theme} variant="quiet" onPress={()=>openDecision('compare')}/></View>
      </View>
     </Card>:next?.question?<Animated.View style={[styles.todayStage,{opacity:stageOpacity,transform:[{translateX:stageX},{translateY:stageY}]}]}>
      {next.answered?<Card theme={theme} variant="task" style={styles.todayCard}>
       <TagChip theme={theme} icon={domainIcons[next.question.domain]} label={discoveryDomainLabel(next.question.domain)}/>
       <Copy theme={theme} kind="title">{next.question.prompt}</Copy>
       <View style={ui.row}><StatusPill tone="done" theme={theme}>{t('today.answered')}</StatusPill><Copy theme={theme} kind="caption">{t('today.ofToday',{value:answeredToday,goal:goalToday})}</Copy></View>
       <View accessible accessibilityRole="progressbar" accessibilityValue={{min:0,max:goalToday,now:Math.min(answeredToday,goalToday),text:t('today.ofToday',{value:answeredToday,goal:goalToday})}} style={[styles.goalTrack,{backgroundColor:theme.line}]}>
        <View accessible={false} style={[styles.goalFill,{backgroundColor:theme.accent,width:`${Math.min(100,answeredToday/goalToday*100)}%`}]}/>
       </View>
       <Action label={t('today.oneMore')} theme={theme} primary disabled={disabled||askingMore} onPress={oneMore}/>
       <Action label={t('today.review')} theme={theme} variant="quiet" onPress={()=>setTab('recent')}/>
      </Card>:<Card theme={theme} variant="task" style={[styles.todayCard,{padding:compactToday?12:layout.space.md,gap:compactToday?6:10}]}>
       <TagChip theme={theme} icon={domainIcons[next.question.domain]} label={discoveryDomainLabel(next.question.domain)}/>
       <QuestionInput layout="fill" compact={compactToday} question={next.question} value={value} onChange={response=>{setValue(response);setQuestionError('');}} theme={theme} disabled={disabled} includeSkip={false}/>
       {!!questionError&&<Copy theme={theme} live>{questionError}</Copy>}
      </Card>}
     </Animated.View>:next&&!next.question&&(goalMet||next.reason!=='pause'||autoContinues.current>=3)?<Card theme={theme} variant="task" style={styles.todayCard}>
      <TagChip theme={theme} icon="checkmark-circle-outline" label={t('today.today')}/>
      <Copy theme={theme} kind="hero">{next.reason==='pause'?t('today.paused'):t('today.caughtUp')}</Copy>
      <Copy theme={theme} kind="muted">{next.reason==='pause'?t('today.pausedBody'):t('today.caughtUpBody')}</Copy>
      {next.reason==='pause'&&<Action label={t('today.oneMore')} theme={theme} disabled={disabled||askingMore} onPress={oneMore}/>}
      {next.reason!=='pause'&&<Action label={t('today.chooseTopic')} theme={theme} disabled={disabled} onPress={()=>setShowTopics(true)}/>}
      {next.reason!=='pause'&&<Copy theme={theme} kind="caption">{t('today.caughtUpReturn')}</Copy>}
      {next.reason!=='pause'&&<Action label={t('today.reviewAnswers')} variant="quiet" theme={theme} disabled={disabled} onPress={()=>setTab('recent')}/>}
     </Card>:!next&&!loading?<Card theme={theme} variant="task" style={styles.todayCard}>
      <Copy theme={theme} kind="hero">{t('today.questionTitle')}</Copy>
      <Action label={t('today.open')} theme={theme} primary disabled={disabled} onPress={()=>ask(true)}/>
     </Card>:null}
      {askingMore&&<View style={[styles.askingMoreRow,{alignItems:'center'}]}>
        <ActivityIndicator size="small" color={theme.accent} style={{marginRight:layout.space.sm}}/>
        <Copy theme={theme} kind="caption">Fetching your next question…</Copy>
      </View>}
    </View>}
    {tab==='recent'&&profile?.available&&<RecentAnswers profile={profile} theme={theme} disabled={disabled} onEdit={edit} onDelete={remove} onToday={()=>setTab('today')}/>}
    {tab==='about'&&profile?.available&&<ProfilePanel theme={theme} profile={profile} preferencesSignal={preferencesSignal} disabled={disabled} onEdit={edit} onToggle={toggle} onDelete={remove}
     onReviewAiInsight={(id,action,statement)=>perform({run:()=>api.reviewAiInsight(id,action,profile.generation,statement),done:async()=>{await refresh();},label:'Suggestion updated.'})}
     onFeedback={(insightId,feedback)=>{const input={requestId:randomUUID(),expectedGeneration:profile.generation,insightId,feedback};return disabled?Promise.resolve(false):perform({run:()=>api.feedback(input),done:()=>{},label:'Reflection updated.'});}}
     onSettings={settings=>disabled?Promise.resolve(false):perform({run:()=>api.settings({...settings,expectedGeneration:profile.generation}),done:()=>{setNext(null);initialQuestion.current=false;},label:'Question preferences saved.'})}
     onToday={()=>setTab('today')} onExit={()=>setTab('you')}/>}
    {tab==='privacy'&&<PrivacyPolicy theme={theme}/>}
    {tab==='you'&&<View style={ui.stack}>
     <View style={styles.youHeader}>
      <View style={[styles.avatar,{backgroundColor:theme.highlightSurface}]}><Text style={[typography.cardTitle,{color:theme.accent}]}>{initials}</Text></View>
      <View style={styles.youHeaderText}>
       <Copy theme={theme} kind="title">{userLabel}</Copy>
       {!!userEmail&&<Copy theme={theme} kind="caption">{userEmail}</Copy>}
      </View>
     </View>
     <Copy theme={theme} kind="caption">{t('you.history')}</Copy>
     <Card theme={theme} style={ui.rowCard}>
      <ListRow divider icon="sparkles-outline" label={t('you.reflections')} description={t('you.reflectionsDesc')} theme={theme} onPress={()=>setTab('about')}/>
      <ListRow icon="reader-outline" label={t('you.answers')} description={t('you.answersDesc')} theme={theme} onPress={()=>setTab('recent')}/>
     </Card>
     <Copy theme={theme} kind="caption">{t('you.data')}</Copy>
     <Card theme={theme} style={ui.rowCard}>
      <ListRow icon="grid-outline" label={t('you.tools')} description={t('you.toolsDesc')} theme={theme} onPress={()=>setTab('tools')}/>
     </Card>
     <Copy theme={theme} kind="caption">{t('you.account')}</Copy>
     <Card theme={theme} style={ui.rowCard}>
      <ListRow divider icon="settings-outline" label={t('you.settings')} description={t('you.settingsDesc')} status={checksDue>0?{tone:'due',text:t('account.due',{count:checksDue})}:undefined} theme={theme} onPress={()=>setTab('account')}/>
      <ListRow divider icon="document-text-outline" label={t('you.privacy')} description={t('you.privacyDesc')} theme={theme} onPress={()=>setTab('privacy')}/>
      <ListRow icon="exit-outline" label={t('you.exit')} description={t('you.exitDesc')} theme={theme} onPress={()=>setTab('exit')}/>
     </Card>
    </View>}
    </FadeIn>}
   </View>
  </ScrollView></View>}
  {tab==='today'&&!previewNeedsSave&&questionShown&&next?.question&&<View style={[ui.pageFooter,{backgroundColor:theme.surface,borderColor:theme.line}]}><View style={ui.pageFooterRow}>
   {next.question.allowedResponses.includes('skip')&&<View style={{flex:1}}><Action label={t('act.skip')} variant="quiet" hint={t('hint.skip')} theme={theme} disabled={disabled} onPress={()=>saveAnswer({kind:'skip'},'up')}/></View>}
   <View style={{flex:2}}><Action label={t('act.save')} theme={theme} primary selected={savedFlash} busy={busy} disabled={disabled||!value} onPress={()=>saveAnswer()}/></View>
  </View></View>}
  {tab==='today'&&snack&&<Snackbar text={snack} theme={theme} onDone={()=>setSnack(null)} style={{bottom:questionShown?76:layout.space.md}}/>}
  </ScreenTransition>
  {celebrate&&<Confetti theme={theme} onDone={()=>setCelebrate(false)}/>}
  </View>
  {profile&&<TopicSheet visible={showTopics} topic={topic} mode={mode} mood={mood} profile={profile} theme={theme} disabled={disabled} onClose={()=>setShowTopics(false)} onApply={applyQuestionSettings}/>}
  <ActionMenu visible={!!termsPrompt} dismissible={false} title={t('screen.agreementTitle')} theme={theme} onClose={()=>{}} footer={
   <>
    {termsError?<StatusBanner tone="danger" theme={theme}>{termsError}</StatusBanner>:null}
    <Action label={t('screen.agree')} theme={theme} primary busy={termsBusy} disabled={!termsEligible||!termsAccepted||termsBusy} onPress={()=>void saveTerms()}/>
   </>
  }>
   <Copy theme={theme}>{t('screen.termsBody')}</Copy>
   <ListRow label={t('screen.readTerms')} theme={theme} icon="document-text-outline" onPress={()=>openLegal('/terms')}/>
   <ListRow label={t('screen.readPrivacy')} theme={theme} icon="shield-checkmark-outline" onPress={()=>openLegal('/privacy')}/>
   <ListRow label={`I am ${termsPrompt?.minimumAge??16} or older`} theme={theme} toggle={{value:termsEligible,onChange:setTermsEligible}}/>
   <ListRow label={t('screen.acceptBoth')} theme={theme} toggle={{value:termsAccepted,onChange:setTermsAccepted}}/>
  </ActionMenu>
  <BottomTabBar value={bottomTab} dots={tabDots} theme={theme} onChange={next=>{if(next==='today'){if(tab==='today')closeQuestion();setTab('today');}else if(next==='decide')openDecision('compare');else if(next==='journal')openDecision('journal');else setTab('you');}}/>
  {profile?.available&&<AnswerMilestone userId={userId} count={new Set(profile.answers.filter(answer=>answer.response.kind!=='skip').map(answer=>answer.questionId)).size} theme={theme}/>}
 </View>;
}
const domainIcons:Record<DiscoveryDomain,keyof typeof Ionicons.glyphMap>={
 rest:'moon-outline',time:'time-outline',values:'compass-outline',relationships:'people-outline',work:'briefcase-outline',
 learning:'school-outline',money:'wallet-outline',food:'restaurant-outline',culture:'globe-outline',play:'game-controller-outline',
 creativity:'color-palette-outline',childhood:'balloon-outline',uncertainty:'help-circle-outline',community:'chatbubbles-outline',
 places:'location-outline',movement:'bicycle-outline',digital:'phone-portrait-outline',future:'rocket-outline',home:'home-outline',
 style:'shirt-outline',nature:'leaf-outline',
};
const styles=StyleSheet.create({
 shell:{flex:1},region:{flex:1},page:{flex:1},
 scrollFill:{paddingBottom:0},
 contentFill:{flex:1,minHeight:0},
 todayBody:{flex:1,minHeight:0,gap:layout.space.sm},
 todayStage:{flex:1,minHeight:0},
 todayCard:{flex:1,minHeight:0},
 doneHead:{flexDirection:'row',alignItems:'center',gap:layout.space.sm},
 doneBadge:{width:44,height:44,borderRadius:22,alignItems:'center',justifyContent:'center'},
 doneText:{flex:1,gap:2},
 streakPanel:{borderRadius:layout.radius.control,padding:layout.space.sm,gap:layout.space.sm},
 streakHead:{flexDirection:'row',alignItems:'center',gap:layout.space.xs},
 weekRow:{flexDirection:'row',gap:6,height:18,alignItems:'stretch'},
 weekBar:{flex:1,borderRadius:4},
 doneHalf:{flex:1},
 doneAnswers:{gap:layout.space.xs,borderTopWidth:1,borderTopColor:'transparent',paddingTop:2},
 doneAnswer:{gap:1},
 goalTrack:{height:6,borderRadius:3,overflow:'hidden'},
 goalFill:{height:6,borderRadius:3},
 youHeader:{flexDirection:'row',alignItems:'center',gap:layout.space.md,paddingVertical:layout.space.xs},
 offlineRow:{flexDirection:'row',alignItems:'center',gap:layout.space.sm},
 offlineText:{flex:1},
 avatar:{width:44,height:44,borderRadius:22,alignItems:'center',justifyContent:'center'},
 youHeaderText:{flex:1,gap:2},
  askingMoreRow:{flexDirection:'row',alignItems:'center',gap:layout.space.sm,paddingVertical:layout.space.sm},
});
