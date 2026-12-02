import {useEffect,useState} from 'react';
import {BackHandler,TextInput,View} from 'react-native';
import type {DiscoveryFeedback,DiscoveryProfile,DiscoverySettings,SavedDiscoveryAnswer,DiscoveryAiInsight} from '../core/contracts';
import type {DiscoveryResponse} from '../core/types';
import {DISCOVERY_DOMAINS,discoveryDomainLabel} from '../core/taxonomy';
import {describeDiscoveryResponse,validateDiscoveryResponse} from '../core/validation';
import type {Theme} from '../theme';
import {Action,ActionMenu,Card,Copy,ListRow,ui} from './native-ui';
import {QuestionInput} from './QuestionInput';
import {t,useLocale} from '../i18n';
import {formatDate} from '../i18n/format';

const stateLabels={you_said:'profile.stateYouSaid',early_signal:'profile.stateEarly',repeated_pattern:'profile.stateRepeated',mixed:'profile.stateMixed',user_confirmed:'profile.stateConfirmed'};
const depthLabels=['profile.depthEasy','profile.depthSome','profile.depthDeep'];
interface Props{
 theme:Theme;profile:DiscoveryProfile;disabled:boolean;
 preferencesSignal?:number;
 onEdit:(answer:SavedDiscoveryAnswer,response:DiscoveryResponse)=>Promise<boolean>;
 onToggle:(answer:SavedDiscoveryAnswer)=>Promise<boolean>;
 onDelete:(answer:SavedDiscoveryAnswer)=>Promise<boolean>;
 onFeedback:(id:string,feedback:DiscoveryFeedback)=>Promise<boolean>;
 onReviewAiInsight:(id:string,action:'confirm'|'reject'|'correct'|'delete',statement?:string)=>Promise<boolean>;
 onSettings:(settings:DiscoverySettings)=>Promise<boolean>;
 onToday:()=>void;
 onExit?:()=>void;
}
export function ProfilePanel({theme,profile,disabled,preferencesSignal=0,onEdit,onToggle,onDelete,onFeedback,onReviewAiInsight,onSettings,onToday,onExit}:Props){
 useLocale();
 const [showAnswers,setShowAnswers]=useState(false),[showSettings,setShowSettings]=useState(false),[evidence,setEvidence]=useState<string|null>(null);
 const [editing,setEditing]=useState<string|null>(null),[value,setValue]=useState<DiscoveryResponse|null>(null),[deleting,setDeleting]=useState<string|null>(null),[validationError,setValidationError]=useState('');
 const [answerPage,setAnswerPage]=useState(0),[insightPage,setInsightPage]=useState(0),[settings,setSettings]=useState(profile.settings),[depthOpen,setDepthOpen]=useState(false);
 const [aiEditing,setAiEditing]=useState<string|null>(null),[aiText,setAiText]=useState('');
 useEffect(()=>{if(preferencesSignal>0)setShowSettings(true);},[preferencesSignal]);
 useEffect(()=>{setSettings(profile.settings);},[profile.settings]);
 useEffect(()=>{setAnswerPage(page=>Math.min(page,Math.max(0,Math.ceil(profile.answers.length/10)-1)));setInsightPage(page=>Math.min(page,Math.max(0,profile.insights.length-1)));},[profile.answers.length,profile.insights.length]);
 useEffect(()=>{const listener=BackHandler.addEventListener('hardwareBackPress',()=>{
  if(disabled)return false;
  if(editing){setEditing(null);setValidationError('');return true;}
  if(deleting){setDeleting(null);return true;}
  if(evidence){setEvidence(null);return true;}
  if(showSettings){setShowSettings(false);return true;}
  if(showAnswers){setShowAnswers(false);return true;}
  if(onExit){onExit();return true;}return false;
 });return()=>listener.remove();},[disabled,editing,deleting,evidence,showSettings,showAnswers]);
 async function saveEdit(answer:SavedDiscoveryAnswer){
  const parsed=validateDiscoveryResponse(answer.question,value);
  if(!parsed.value){setValidationError(parsed.error??t('profile.chooseOrSkip'));return;}
  if((parsed.value.kind==='text'||parsed.value.kind==='depends'&&!!parsed.value.context)&&!writtenAllowed){
   setValidationError(t('profile.writtenUnavailableCancel'));return;
  }
  setValidationError('');if(await onEdit(answer,parsed.value))setEditing(null);
 }
 const writtenAllowed=profile.capabilities.writtenAnswers&&profile.settings.writtenAnswers;
 function startEdit(answer:SavedDiscoveryAnswer){setEditing(answer.id);setValue(answer.response);setValidationError('');setDeleting(null);}
 function editor(answer:SavedDiscoveryAnswer){return editing===answer.id&&<View style={ui.stack}>
  <QuestionInput question={answer.question} value={value} onChange={setValue} theme={theme} disabled={disabled} writtenAllowed={writtenAllowed}/>
  {value?.kind==='depends'&&writtenAllowed&&<>
   <Copy theme={theme}>{t('profile.dependsLabel')}</Copy>
   <TextInput accessibilityLabel={t('profile.dependsShort')} editable={!disabled} multiline maxLength={140} value={value.context??''}
    onChangeText={context=>setValue({kind:'depends',context})} style={[ui.input,{color:theme.text,backgroundColor:theme.card,borderColor:theme.controlLine}]}/>
  </>}
  {!!validationError&&<Copy theme={theme} live>{validationError}</Copy>}
  <Action label={t('profile.saveCorrection')} theme={theme} primary disabled={disabled||!value} onPress={()=>void saveEdit(answer)}/>
  <Action label={t('profile.cancelCorrection')} theme={theme} disabled={disabled} onPress={()=>{setEditing(null);setValidationError('');}}/>
 </View>;}
 return <View style={ui.stack}>
  {!showSettings&&<>
  {!showAnswers&&<>
  <Copy theme={theme} kind="muted">{t('profile.counts',{answers:profile.counts.answers,domains:profile.counts.domains})}</Copy>
  {!profile.insights.length&&<Card theme={theme}><Copy theme={theme} kind="muted">{t('profile.noReflections')}</Copy><Action label={t('profile.tryQuestion')} theme={theme} disabled={disabled} onPress={onToday}/></Card>}
  {profile.insights.slice(insightPage,insightPage+1).map(insight=><Card key={insight.id} theme={theme} variant="task">
   <Copy theme={theme} kind="muted">{discoveryDomainLabel(insight.domain)} · {t(stateLabels[insight.state])}{insight.feedback==='not_me'?t('profile.excludedSuffix'):insight.feedback==='sometimes'?t('profile.contextNeeded'):''}</Copy>
   {insight.title!==t('profile.fromAnswers')&&<Copy theme={theme} kind="title">{insight.title}</Copy>}{(()=>{const source=profile.answers.find(answer=>insight.evidenceIds.includes(answer.id));return insight.statement.startsWith('For “')&&source?<View style={ui.smallStack}><Copy theme={theme} kind="muted">{source.question.prompt}</Copy><Copy theme={theme}>{t('profile.youChose',{value:describeDiscoveryResponse(source.question,source.response)})}</Copy></View>:<Copy theme={theme}>{insight.statement}</Copy>;})()}
   {insight.state==='mixed'&&<Copy theme={theme} kind="muted">{t('profile.mixedDirections')}</Copy>}
   <Action label={evidence===insight.id?t('profile.hideSource'):t('profile.seeSource')} theme={theme} disabled={disabled} onPress={()=>setEvidence(evidence===insight.id?null:insight.id)}/>
   {evidence===insight.id&&profile.answers.filter(answer=>insight.evidenceIds.includes(answer.id)).map(answer=><View key={answer.id} style={ui.smallStack}>
    <Copy theme={theme}>{answer.question.prompt}</Copy><Copy theme={theme} kind="muted">{describeDiscoveryResponse(answer.question,answer.response)}</Copy>
    {answer.response.kind==='depends'&&!!answer.response.context&&<Copy theme={theme}>{answer.response.context}</Copy>}
    <Copy theme={theme} kind="muted">{formatDate(answer.answeredAt)}</Copy>
    {!profile.suppressedQuestionIds.includes(answer.questionId)&&editing!==answer.id&&<Action label={t('profile.correctAnswer')} hint={answer.question.prompt} theme={theme} disabled={disabled} onPress={()=>startEdit(answer)}/>}
    {editor(answer)}
   </View>)}
   <View style={ui.row}>{(['fits','sometimes','not_me'] as const).map(feedback=><View key={feedback} style={{flexGrow:1,flexBasis:100,minWidth:100}}><Action label={{fits:t('profile.fits'),sometimes:t('profile.sometimes'),not_me:t('profile.notMe')}[feedback]} theme={theme}
    disabled={disabled} selected={insight.feedback===feedback} onPress={()=>void onFeedback(insight.id,feedback)}/></View>)}</View>
  </Card>)}
  {!!profile.aiInsights.length&&<View style={ui.stack}><Copy theme={theme} kind="caption">{t('profile.ai.title')}</Copy>{profile.aiInsights.filter(i=>i.state!=='rejected').map((item:DiscoveryAiInsight)=><Card key={item.id} theme={theme}>
   <Copy theme={theme} kind="muted">{item.state==='confirmed'?t('profile.ai.confirmed'):t('profile.ai.inferred')} · {Math.round(item.confidence*100)}%</Copy><Copy theme={theme}>{item.statement}</Copy>
   {(()=>{const sources=item.sourceAnswerIds??[item.answerId];const first=profile.answers.find(a=>a.id===item.answerId)?.question.prompt??t('profile.ai.answerFallback');return <Copy theme={theme} kind="muted">{sources.length>1?t('profile.ai.fromMany',{count:sources.length,question:first}):t('profile.ai.fromOne',{question:first})}</Copy>;})()}
   {!!item.potentialContradictions?.length&&<Copy theme={theme} kind="muted">{t('profile.ai.tension',{reasons:item.potentialContradictions.map(c=>c.reason).join(' ')})}</Copy>}
   {item.state==='inferred'?<View style={ui.row}><Action label={t('profile.fits')} theme={theme} disabled={disabled} onPress={()=>void onReviewAiInsight(item.id,'confirm')}/><Action label={t('profile.notMe')} theme={theme} disabled={disabled} onPress={()=>void onReviewAiInsight(item.id,'reject')}/></View>:null}
   {aiEditing===item.id?<View style={ui.stack}><TextInput accessibilityLabel={t('profile.ai.correctLabel')} value={aiText} maxLength={240} onChangeText={setAiText} style={[ui.input,{color:theme.text,backgroundColor:theme.card,borderColor:theme.controlLine}]}/><Action label={t('profile.saveCorrection')} theme={theme} disabled={disabled||!aiText.trim()} onPress={()=>void onReviewAiInsight(item.id,'correct',aiText).then(ok=>ok&&setAiEditing(null))}/></View>:<Action label={t('profile.correct')} theme={theme} disabled={disabled} onPress={()=>{setAiText(item.statement);setAiEditing(item.id)}}/>}
   <Action label={t('profile.remove')} theme={theme} variant="danger" disabled={disabled} onPress={()=>void onReviewAiInsight(item.id,'delete')}/>
  </Card>)}</View>}
  {profile.insights.length>1&&<View style={ui.row}><Action label={t('profile.previous')} theme={theme} disabled={disabled||insightPage===0} onPress={()=>{setInsightPage(page=>page-1);setEvidence(null);}}/><View style={{justifyContent:'center'}}><Copy theme={theme} kind="muted">{t('profile.of',{index:insightPage+1,total:profile.insights.length})}</Copy></View><Action label={t('profile.next')} hint={t('profile.nextReflection')} theme={theme} disabled={disabled||insightPage+1>=profile.insights.length} onPress={()=>{setInsightPage(page=>page+1);setEvidence(null);}}/></View>}</>}
  <Copy theme={theme} kind="caption">{t('profile.yourData')}</Copy>
  <Card theme={theme} style={ui.rowCard}>
   <ListRow divider icon="reader-outline" label={showAnswers?t('profile.hideAnswersCount',{count:profile.answers.length}):t('profile.reviewAnswersCount',{count:profile.answers.length})} theme={theme} disabled={disabled} onPress={()=>setShowAnswers(!showAnswers)}/>
   <ListRow icon="options-outline" label={t('profile.questionPreferences')} theme={theme} disabled={disabled} onPress={()=>setShowSettings(true)}/>
  </Card>
  {showAnswers&&<View style={ui.stack}>
   <Copy theme={theme} kind="caption">{t('profile.yourAnswers')}</Copy>
   <Copy theme={theme} kind="muted">{t('profile.excludeHint')}</Copy>
   {profile.answers.slice(answerPage*10,(answerPage+1)*10).map(answer=>{
    const forgotten=profile.suppressedQuestionIds.includes(answer.questionId);
    return <Card key={answer.id} theme={theme}>
     <Copy theme={theme}>{answer.question.prompt}</Copy><Copy theme={theme} kind="muted">{describeDiscoveryResponse(answer.question,answer.response)}{forgotten?t('profile.forgottenSuffix'):!answer.active?t('profile.excludedShort'):''}</Copy>
     {!forgotten&&<>
      <Action label={t('profile.editAnswer')} theme={theme} disabled={disabled} hint={answer.question.prompt} onPress={()=>startEdit(answer)}/>
      <Action label={answer.active?t('profile.excludeFromProfile'):t('profile.useInProfile')} theme={theme} disabled={disabled} onPress={()=>void onToggle(answer)}/>
     </>}
     <Action label={t('profile.deleteAnswer')} theme={theme} variant="danger" disabled={disabled} hint={answer.question.prompt} onPress={()=>{setDeleting(answer.id);setEditing(null);}}/>
     {deleting===answer.id&&<View style={ui.stack}><Copy theme={theme}>{t('profile.deletePrompt')}</Copy>
      <Action label={t('profile.deleteForever')} theme={theme} variant="danger" disabled={disabled} onPress={()=>void onDelete(answer).then(saved=>{if(saved)setDeleting(null);})}/>
      <Action label={t('profile.keepIt')} theme={theme} disabled={disabled} onPress={()=>setDeleting(null)}/>
     </View>}
     {editor(answer)}
    </Card>;
   })}
   {profile.answers.length>10&&<View style={ui.smallStack}><Copy theme={theme} kind="muted">{t('profile.answersRange',{from:answerPage*10+1,to:Math.min((answerPage+1)*10,profile.answers.length),total:profile.answers.length})}</Copy><View style={ui.row}>
    <Action label={t('profile.previousAnswers')} theme={theme} disabled={disabled||answerPage===0} onPress={()=>{setAnswerPage(page=>page-1);setEditing(null);setDeleting(null);}}/>
    <Action label={t('profile.nextAnswers')} theme={theme} disabled={disabled||(answerPage+1)*10>=profile.answers.length} onPress={()=>{setAnswerPage(page=>page+1);setEditing(null);setDeleting(null);}}/>
   </View></View>}
  </View>}
  </>}
  {showSettings&&<>
  <Card theme={theme} style={ui.rowCard}>
   <ListRow icon="arrow-back-outline" label={t('profile.backAbout')} theme={theme} disabled={disabled} onPress={()=>setShowSettings(false)}/>
  </Card>
  <Copy theme={theme} kind="caption">{t('profile.questionPreferences')}</Copy>
  <Card theme={theme} style={ui.rowCard}>
   <ListRow divider icon="chatbox-ellipses-outline" label={t('profile.depth')} value={t(depthLabels[settings.maxDepth])} theme={theme} disabled={disabled} onPress={()=>setDepthOpen(true)}/>
   {profile.capabilities.optionalTopics&&<ListRow divider icon="time-outline" label={t('profile.includeChildhood')} theme={theme} disabled={disabled} toggle={{value:settings.optionalTopics,onChange:value=>setSettings({...settings,optionalTopics:value})}}/>}
   {profile.capabilities.writtenAnswers&&<ListRow divider icon="create-outline" label={t('profile.includeWritten')} theme={theme} disabled={disabled} toggle={{value:settings.writtenAnswers,onChange:value=>setSettings({...settings,writtenAnswers:value})}}/>}
   <ListRow icon="stats-chart-outline" label={t('profile.shareActivity')} description={t('profile.activityHint')} theme={theme} disabled={disabled} toggle={{value:settings.metricsEnabled,onChange:value=>setSettings({...settings,metricsEnabled:value})}}/>
  </Card>
  <Copy theme={theme} kind="caption">{t('profile.topicsOut')}</Copy>
  <Card theme={theme} style={ui.rowCard}>
   {DISCOVERY_DOMAINS.map((domain,index)=><ListRow key={domain.id} divider={index<DISCOVERY_DOMAINS.length-1} label={domain.label} theme={theme} disabled={disabled} toggle={{value:settings.mutedTopics.includes(domain.id),onChange:value=>setSettings({...settings,mutedTopics:value?[...settings.mutedTopics,domain.id]:settings.mutedTopics.filter(id=>id!==domain.id)})}}/>)}
  </Card>
  <Action label={t('profile.savePreferences')} theme={theme} primary disabled={disabled} onPress={()=>void onSettings({...settings,writtenAnswers:settings.writtenAnswers&&profile.capabilities.writtenAnswers,optionalTopics:settings.optionalTopics&&profile.capabilities.optionalTopics})}/>
  </>}
  <ActionMenu visible={depthOpen} title={t('profile.depth')} theme={theme} onClose={()=>setDepthOpen(false)}>
   {depthLabels.map((label,index)=><ListRow key={label} divider={index<depthLabels.length-1} icon={settings.maxDepth===index?'checkmark-circle-outline':'ellipse-outline'} label={t(label)} theme={theme} disabled={disabled} onPress={()=>{setSettings({...settings,maxDepth:index as 0|1|2});setDepthOpen(false);}}/>)}
  </ActionMenu>
 </View>;
}
