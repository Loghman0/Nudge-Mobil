import {createContext,useContext,useEffect,useState,type ReactNode} from 'react';
import {AccessibilityInfo,BackHandler,Pressable,ScrollView,StyleSheet,Text,TextInput,View} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import {randomUUID} from 'expo-crypto';
import {layout,typography,type Theme} from '../theme';
import {Action,Card,Copy,StatusBanner,ui} from './native-ui';
import {Stagger} from './motion';
import {parseCriteria,criteriaForOptions,type ComparisonCriterion,type CreateDecisionInput,type DecisionSuggestion,type DecisionApi} from '../decision-api';
import {decisionInput,detachDraftSetting,patchDecisionDraft,type DecisionDraft} from '../decision-draft';
import {SETTING_CATEGORIES,type SettingCategory} from '../settings-api';
import {DISCOVERY_MOODS,type DiscoveryMood} from '../discovery-api';
import {moodDecisionPriorities} from '../core/mood';
import {MoodChoices} from './MoodChoices';
import {t,useLocale} from '../i18n';
export {decisionInput,emptyDecisionDraft,type DecisionDraft} from '../decision-draft';
const FormDisabled=createContext(false);
export function DecisionField({label,value,onChange,theme,maxLength=100,multiline=false,numeric=false,placeholder,disabled=false,compact=false,hideLabel=false,autoFocus=false,returnKeyType,onSubmitEditing}:{label:string;value:string;onChange:(value:string)=>void;theme:Theme;maxLength?:number;multiline?:boolean;numeric?:boolean;placeholder?:string;disabled?:boolean;compact?:boolean;hideLabel?:boolean;autoFocus?:boolean;returnKeyType?:'done'|'search';onSubmitEditing?:()=>void}){
 const locked=useContext(FormDisabled)||disabled,[focused,setFocused]=useState(false);
 return <View style={ui.smallStack}>{!hideLabel&&<Copy theme={theme} kind={compact?'caption':'body'}>{label}</Copy>}<TextInput accessibilityLabel={label} editable={!locked} value={value} onChangeText={onChange} maxLength={maxLength} multiline={multiline} autoFocus={autoFocus} returnKeyType={returnKeyType} onSubmitEditing={onSubmitEditing}
  keyboardType={numeric?'numbers-and-punctuation':'default'} autoCapitalize={numeric?'none':'sentences'} placeholder={placeholder} placeholderTextColor={theme.muted} selectionColor={theme.accent} onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)}
  style={[ui.input,compact&&styles.compactInput,{color:theme.text,backgroundColor:theme.card,borderColor:focused?theme.accent:theme.controlLine}]}/></View>;
}
function freshCriterion(label=''):ComparisonCriterion{return {id:randomUUID(),label,unit:'points',weight:3,direction:'higher',low:0,high:10,values:{}};}
export function DecisionForm({theme,api,draft,onChange,onCreate,disabled,error,onStageChange,step,onStepChange,sessionMood=null,onMoodChange,savedPriorities,pinned=false}:{theme:Theme;api:DecisionApi;draft:DecisionDraft;onChange:(draft:DecisionDraft)=>void;onCreate:(input:CreateDecisionInput)=>void;disabled:boolean;error:string;onStageChange?:()=>void;step:0|1|2|3;onStepChange:(step:0|1|2|3)=>void;sessionMood?:DiscoveryMood|null;onMoodChange?:(mood:DiscoveryMood|null)=>void;savedPriorities?:ReactNode;pinned?:boolean}){
 const [localError,setLocalError]=useState(''),[details,setDetails]=useState(false),[advanced,setAdvanced]=useState<string|null>(null),[sources,setSources]=useState<string|null>(null),[categories,setCategories]=useState(false);
 const [suggestions,setSuggestions]=useState<{generation:number;suggestions:DecisionSuggestion[]}|null>(null),[suggesting,setSuggesting]=useState(false),[showTitle,setShowTitle]=useState(false);
 const [showMood,setShowMood]=useState(false),[changeMood,setChangeMood]=useState(false);
 const [showFullPriorities,setShowFullPriorities]=useState(false);
 const [customSetting,setCustomSetting]=useState(()=>!!draft.domain.trim()&&!canonicalSetting(draft.domain));
 useLocale();
 useEffect(()=>{const canonical=canonicalSetting(draft.domain);if(canonical)setCustomSetting(false);else if(draft.domain.trim())setCustomSetting(true);},[draft.domain]);
 const patch=(value:Partial<DecisionDraft>)=>{onChange(patchDecisionDraft(draft,{...value,...(value.options?{criteria:criteriaForOptions(draft.criteria,value.options.map(label=>label.trim()).filter(Boolean))}:{})}));setLocalError('');};
 const labels=draft.options.map(label=>label.trim()).filter(Boolean);
 const back=()=>{if(disabled)return;onStepChange(0);setLocalError('');onStageChange?.();};
 useEffect(()=>{const listener=BackHandler.addEventListener('hardwareBackPress',()=>{if(disabled)return true;if(step>0){back();return true;}return false;});return()=>listener.remove();},[step,disabled]);
 useEffect(()=>{AccessibilityInfo.announceForAccessibility(step===2?t('form.announce.priorities'):step===3?t('form.announce.review'):t('form.announce.options'));},[step]);
 function changeCriterion(index:number,value:Partial<ComparisonCriterion>){patch({criteria:draft.criteria.map((c,i)=>i===index?{...c,...value}:c)});}
 const firstPriority=draft.criteria[0];
 const quickPriority=draft.basis==='criteria'&&!showFullPriorities&&draft.criteria.length<=1&&(!firstPriority||
  (firstPriority.unit==='points'&&firstPriority.low===0&&firstPriority.high===10&&firstPriority.direction==='higher'));
 async function loadSuggestions(){setSuggesting(true);setLocalError('');try{setSuggestions(await api.suggestions(draft.domain,draft.category));}catch(reason){setLocalError(reason instanceof Error?reason.message:t('form.suggestError'));}finally{setSuggesting(false);}}
 const optionRows=draft.options.map((label,index)=><Stagger key={index} index={index}>
   <View style={styles.optionRow}>
    <View style={styles.optionField}><DecisionField compact hideLabel label={t('form.optionLabel',{letter:optionLetters[index]??String(index+1)})} placeholder={t('form.optionLabel',{letter:optionLetters[index]??''})} value={label} onChange={value=>patch({options:draft.options.map((v,i)=>i===index?value:v)})} theme={theme} maxLength={80}/></View>
    {draft.options.length>2&&<Pressable accessibilityRole="button" accessibilityLabel={t('form.removeOption',{letter:optionLetters[index]??String(index+1)})} accessibilityHint={t('form.removeOptionHint')} disabled={disabled} hitSlop={6} onPress={()=>patch({options:draft.options.filter((_,i)=>i!==index)})}
     style={({pressed})=>[styles.removeOption,{backgroundColor:pressed?theme.selection:'transparent',opacity:disabled?0.45:1}]}><Ionicons name="close" size={20} color={theme.muted}/></Pressable>}
   </View>
  </Stagger>);
  return <FormDisabled.Provider value={disabled}><View style={[ui.stack,step<=1&&styles.optionStack]}>
  <View accessibilityRole="tablist" style={styles.stages}>
   <StageChip label={t('form.stage.options')} selected={step<=1} valid={labels.length>=2} theme={theme} disabled={disabled} onPress={()=>{onStepChange(0);setLocalError('');onStageChange?.();}}/>
   <StageChip label={t('form.stage.priorities')} selected={step===2} valid={draft.basis==='journal'||draft.criteria.some(criterion=>criterion.label.trim().length>0)} theme={theme} disabled={disabled} onPress={()=>{onStepChange(2);setLocalError('');onStageChange?.();}}/>
   <StageChip label={t('form.stage.review')} selected={step===3} theme={theme} disabled={disabled} onPress={()=>{onStepChange(3);setLocalError('');onStageChange?.();}}/>
  </View>
  {(step===0||step===1)&&<>
   <Copy theme={theme} kind="title">{t('form.choosing')}</Copy>
   <Copy theme={theme} kind="muted">{t('form.choosingHelper')}</Copy>
   {draft.options.length>4
    ? <ScrollView nestedScrollEnabled showsVerticalScrollIndicator={false} style={styles.optionList} contentContainerStyle={ui.smallStack}>{optionRows}</ScrollView>
    : <View style={ui.smallStack}>{optionRows}</View>}
   {draft.options.length<8&&<Action icon="add" label={t('form.addOption')} theme={theme} disabled={disabled} onPress={()=>patch({options:[...draft.options,'']})}/>}
   <View accessibilityRole="radiogroup" accessibilityLabel={t('form.setting')} style={styles.chips}>
    {settingChoices.map(choice=><SettingChip key={choice.id} label={t(choice.label)} theme={theme} disabled={disabled} selected={!customSetting&&draft.domain.trim().toLowerCase()===choice.domain.toLowerCase()}
     onPress={()=>{setCustomSetting(false);patch({domain:choice.domain,category:choice.category});setSuggestions(null);}}/>)}
    <SettingChip label={t('form.setting.other')} theme={theme} disabled={disabled} selected={customSetting}
     onPress={()=>{setCustomSetting(true);patch({domain:'',category:undefined});setSuggestions(null);}}/>
   </View>
   {customSetting&&<DecisionField label={t('form.settingOtherLabel')} placeholder={t('form.settingOtherPlaceholder')} value={draft.domain} onChange={domain=>{patch({domain});setSuggestions(null);}} theme={theme}/>}
  </>}
  {step===2&&quickPriority&&<>
   <Copy theme={theme} kind="hero">{t('form.priorityHero')}</Copy>
   <DecisionField label={t('form.priorityLabel')} placeholder={t('form.priorityPlaceholder')} value={firstPriority?.label??''} theme={theme}
    onChange={label=>patch({criteria:[firstPriority?{...firstPriority,label,discoverySuggestion:undefined}:freshCriterion(label)]})}/>
   <Copy theme={theme} kind="muted">{t('form.priorityHint')}</Copy>
   {labels.map(label=><DecisionField key={label} label={label} placeholder={t('form.unknown')} numeric theme={theme} disabled={!firstPriority?.label.trim()}
    maxLength={20} value={firstPriority?.values[label]?.value?.toString()??''}
    onChange={value=>{if(firstPriority)changeCriterion(0,{values:{...firstPriority.values,[label]:{...firstPriority.values[label],value:value.trim()===''?null:Number(value)}}});}}/>)}
   <Action label={t('form.moreOptions')} theme={theme} disabled={disabled} onPress={()=>setShowFullPriorities(true)}/>
  </>}
  {step===2&&!quickPriority&&<>
   <Copy theme={theme} kind="hero">{t('form.prioritiesHero')}</Copy>
   <Action label={t('form.basisJournal')} theme={theme} selected={draft.basis==='journal'} disabled={disabled} onPress={()=>patch({basis:'journal'})}/>
   <Action label={t('form.basisCriteria')} theme={theme} selected={draft.basis==='criteria'} disabled={disabled} onPress={()=>patch({basis:'criteria'})}/>
   {onMoodChange&&<Action label={showMood?t('form.hideMood'):t('form.considerMood')} theme={theme} disabled={disabled} onPress={()=>setShowMood(!showMood)}/>}
   {showMood&&onMoodChange&&<Card theme={theme}>
    {sessionMood?<><Copy theme={theme} kind="title">{t('form.currentMood',{label:DISCOVERY_MOODS.find(item=>item.id===sessionMood)!.label})}</Copy><Action label={changeMood?t('form.keepMood'):t('form.changeMood')} theme={theme} disabled={disabled} onPress={()=>setChangeMood(!changeMood)}/></>:null}
    {(!sessionMood||changeMood)&&<MoodChoices value={sessionMood} onChange={onMoodChange} theme={theme} disabled={disabled}/>}
    {!!sessionMood&&<Copy theme={theme} kind="muted">{t('form.moodHint')}</Copy>}
    {moodDecisionPriorities(sessionMood).map(priority=><Action key={priority.id} label={t('form.usePriority',{label:priority.label})} theme={theme} disabled={disabled||draft.criteria.length>=5||draft.criteria.some(item=>item.label.trim().toLowerCase()===priority.label.toLowerCase())} onPress={()=>patch({basis:'criteria',criteria:[...draft.criteria,{...freshCriterion(priority.label),direction:priority.direction}]})}/>)}
   </Card>}
   {draft.basis==='journal'?<Copy theme={theme} kind="muted">{t('form.journalBasis')}</Copy>:<>
    <Copy theme={theme} kind="muted">{t('form.criteriaBasis')}</Copy>
    <Action label={t('form.suggest')} busy={suggesting} theme={theme} disabled={disabled||suggesting} onPress={()=>void loadSuggestions()}/>
    {suggestions&&!suggestions.suggestions.length&&<Copy theme={theme} kind="muted">{t('form.noSuggestions')}</Copy>}
    {suggestions?.suggestions.map(suggestion=><Card key={suggestion.id} theme={theme}><Copy theme={theme} kind="title">{suggestion.label}</Copy><Copy theme={theme}>{suggestion.statement}</Copy><Copy theme={theme} kind="muted">{t('form.suggestionScope',{scope:suggestion.scope})}</Copy><Action label={t('form.usePriority',{label:suggestion.label})} theme={theme} disabled={disabled||draft.criteria.length>=5||draft.criteria.some(c=>c.discoverySuggestion?.id===suggestion.id)} onPress={()=>patch({criteria:[...draft.criteria,{...freshCriterion(suggestion.label),discoverySuggestion:{id:suggestion.id,generation:suggestions.generation}}]})}/></Card>)}
    {draft.criteria.map((criterion,index)=><Card key={criterion.id} theme={theme}>
     <DecisionField label={t('form.criterion',{index:index+1})} value={criterion.label} onChange={label=>changeCriterion(index,{label,discoverySuggestion:undefined})} theme={theme}/>
     {labels.map(label=><View key={label} style={ui.smallStack}><DecisionField label={`${label} · ${criterion.unit||t('form.value')}`} placeholder={t('form.unknown')} numeric value={criterion.values[label]?.value==null?'':String(criterion.values[label].value)} onChange={value=>changeCriterion(index,{values:{...criterion.values,[label]:{...criterion.values[label],value:value.trim()===''?null:Number(value)}}})} theme={theme} maxLength={20}/>
      {sources===criterion.id&&<><DecisionField label={t('form.sourceLink',{label})} value={criterion.values[label]?.sourceUrl??''} onChange={sourceUrl=>changeCriterion(index,{values:{...criterion.values,[label]:{...(criterion.values[label]??{value:null}),sourceUrl}}})} theme={theme} maxLength={2048}/><DecisionField label={t('form.valueNote',{label})} value={criterion.values[label]?.note??''} onChange={note=>changeCriterion(index,{values:{...criterion.values,[label]:{...(criterion.values[label]??{value:null}),note}}})} theme={theme} maxLength={500} multiline/></>}
     </View>)}
     <Copy theme={theme} kind="muted">{t('form.criterionSummary',{low:criterion.low,high:criterion.high,unit:criterion.unit,direction:criterion.direction==='higher'?t('form.higher'):t('form.lower'),weight:criterion.weight})}</Copy>
     <Action label={advanced===criterion.id?t('form.hideScale'):t('form.scale')} theme={theme} disabled={disabled} onPress={()=>setAdvanced(advanced===criterion.id?null:criterion.id)}/>
     {advanced===criterion.id&&<View style={ui.stack}><DecisionField label={t('form.unit')} value={criterion.unit} onChange={unit=>changeCriterion(index,{unit})} theme={theme} maxLength={40}/><DecisionField label={t('form.lowest')} numeric value={String(criterion.low)} onChange={value=>changeCriterion(index,{low:Number(value)})} theme={theme} maxLength={20}/><DecisionField label={t('form.highest')} numeric value={String(criterion.high)} onChange={value=>changeCriterion(index,{high:Number(value)})} theme={theme} maxLength={20}/>
      <Action label={t('form.higherSuits')} theme={theme} selected={criterion.direction==='higher'} disabled={disabled} onPress={()=>changeCriterion(index,{direction:'higher'})}/><Action label={t('form.lowerSuits')} theme={theme} selected={criterion.direction==='lower'} disabled={disabled} onPress={()=>changeCriterion(index,{direction:'lower'})}/>
      <Copy theme={theme}>{t('form.importance')}</Copy><View style={ui.row}>{[1,2,3,4,5].map(weight=><Action key={weight} label={String(weight)} theme={theme} selected={criterion.weight===weight} disabled={disabled} onPress={()=>changeCriterion(index,{weight})}/>)}</View>
     </View>}
     <Action label={sources===criterion.id?t('form.hideNotes'):t('form.addNotes')} theme={theme} disabled={disabled} onPress={()=>setSources(sources===criterion.id?null:criterion.id)}/>
     <Action label={t('form.removeCriterion')} theme={theme} disabled={disabled} onPress={()=>patch({criteria:draft.criteria.filter((_,i)=>i!==index)})}/>
    </Card>)}
    {draft.criteria.length<5&&<Action label={t('form.addCriterion')} theme={theme} disabled={disabled} onPress={()=>patch({criteria:[...draft.criteria,freshCriterion()]})}/>}
   </>}
  </>}
  {step===2&&<>
   {draft.appliedSource&&<Card theme={theme}><Copy theme={theme}>{t('form.usingSetting',{name:draft.appliedSource.name})}</Copy><Copy theme={theme} kind="muted">{t('form.settingReview')}</Copy><Action label={t('form.removeSetting')} theme={theme} disabled={disabled} onPress={()=>onChange(detachDraftSetting(draft,true))}/></Card>}
   {savedPriorities}
   <Action label={details?t('form.hideContext'):t('form.addContext')} theme={theme} disabled={disabled} onPress={()=>setDetails(!details)}/>
   {details&&<><DecisionField label={t('form.goal')} value={draft.goal} onChange={goal=>patch({goal})} theme={theme} maxLength={300}/>
   <Action label={draft.category?t('form.typePrefix',{name:categoryName(draft.category)}):t('form.chooseType')} theme={theme} disabled={disabled} onPress={()=>setCategories(!categories)}/>
   {categories&&<View style={ui.smallStack}>{SETTING_CATEGORIES.map(category=><Action key={category} label={categoryName(category)} theme={theme} selected={draft.category===category} disabled={disabled} onPress={()=>{patch({category});setCategories(false);}}/>)}</View>}
   {labels.map(label=><DecisionField key={label} label={t('form.meaningHere',{label})} value={draft.details[label]??''} onChange={value=>patch({details:{...draft.details,[label]:value}})} theme={theme} maxLength={500} multiline/>)}
   </>}
  </>}
  {step===3&&<>
   <Copy theme={theme} kind="hero">{t('form.reviewHero')}</Copy>
   <Action label={showTitle?t('form.hideTitle'):t('form.addTitle')} theme={theme} disabled={disabled} onPress={()=>setShowTitle(!showTitle)}/>
   {showTitle&&<DecisionField label={t('form.titleLabel')} value={draft.title} onChange={title=>patch({title})} theme={theme} maxLength={120}/>}
   <Card theme={theme}><Copy theme={theme} kind="title">{draft.domain}</Copy>{!!draft.goal&&<Copy theme={theme}>{draft.goal}</Copy>}{labels.map(label=><View key={label} style={ui.smallStack}><Copy theme={theme}>{label}</Copy>{!!draft.details[label]&&<Copy theme={theme} kind="muted">{draft.details[label]}</Copy>}</View>)}</Card>
   <Copy theme={theme}>{draft.basis==='criteria'?t('form.reviewCriteria'):t('form.reviewJournal')}</Copy>
   {draft.basis==='criteria'&&draft.criteria.map(c=><Card key={c.id} theme={theme}><Copy theme={theme} kind="title">{c.label}</Copy><Copy theme={theme} kind="muted">{t('form.reviewCriterion',{low:c.low,high:c.high,unit:c.unit,direction:c.direction,weight:c.weight})}</Copy>{labels.map(label=><Copy key={label} theme={theme}>{label}: {c.values[label]?.value==null?t('form.unknown'):c.values[label].value}{c.unit?' '+c.unit:''}</Copy>)}</Card>)}
   <DecisionField label={t('form.expected')} value={draft.expectedOutcome} onChange={expectedOutcome=>patch({expectedOutcome})} theme={theme} maxLength={300} multiline/>
  </>}
  {!!(localError||error)&&<StatusBanner theme={theme} tone="danger">{localError||error}</StatusBanner>}
  {!pinned&&<Action label={t('form.compareThese')} theme={theme} primary disabled={disabled} onPress={()=>{try{onCreate(decisionInput(draft,randomUUID()));}catch(reason){setLocalError(reason instanceof Error?reason.message:t('decide.reviewFirst'));}}}/>}
  {(step===0||step===1)&&<Action label={draft.basis==='criteria'?t('form.editPriorities'):t('form.chooseOnePriority')} theme={theme} disabled={disabled} onPress={()=>{setShowFullPriorities(false);patch({basis:'criteria'});onStepChange(2);onStageChange?.();}}/>}
  {step>=2&&<Action label={t('form.backToOptions')} theme={theme} disabled={disabled} onPress={back}/>}
 </View></FormDisabled.Provider>;
}
const optionLetters=['A','B','C','D','E','F','G','H'];
const settingChoices=[
 {id:'game',label:'form.setting.game',domain:'Game',category:'entertainment'},
 {id:'project',label:'form.setting.project',domain:'Project',category:'work'},
 {id:'work',label:'form.setting.work',domain:'Work',category:'work'},
 {id:'everyday',label:'form.setting.everyday',domain:'Everyday life',category:'lifestyle'},
] as const satisfies readonly {id:string;label:string;domain:string;category:SettingCategory}[];
const canonicalSetting=(domain:string)=>settingChoices.find(choice=>choice.domain.toLowerCase()===domain.trim().toLowerCase());
const categoryName=(category:SettingCategory)=>t(`cat.${category}`);
function SettingChip({label,selected,onPress,theme,disabled}:{label:string;selected:boolean;onPress:()=>void;theme:Theme;disabled:boolean}){
 return <Pressable accessibilityRole="radio" accessibilityState={{checked:selected,disabled}} disabled={disabled} onPress={onPress} hitSlop={4}
  style={({pressed})=>[styles.settingChip,{backgroundColor:selected?theme.accent:theme.card,borderColor:selected?theme.accent:theme.controlLine,opacity:disabled?0.45:pressed?0.75:1}]}>
  {selected&&<Ionicons name="checkmark" size={14} color={theme.onAccent}/>}
  <Text style={[typography.caption,{color:selected?theme.onAccent:theme.text,fontWeight:selected?'600':'400'}]}>{label}</Text>
 </Pressable>;
}
function StageChip({label,selected,valid=false,onPress,theme,disabled}:{label:string;selected:boolean;valid?:boolean;onPress:()=>void;theme:Theme;disabled:boolean}){
 return <Pressable accessibilityRole="tab" accessibilityState={{selected,disabled}} disabled={disabled} onPress={onPress}
  style={({pressed})=>[styles.stageChip,{backgroundColor:selected?theme.selection:'transparent',borderColor:selected?theme.accent:theme.controlLine,opacity:disabled?0.45:pressed?0.7:1}]}>
  <Text numberOfLines={1} style={[typography.tab,{color:selected?theme.accent:theme.text,fontWeight:selected?'600':'500'}]}>{label}</Text>
  {valid&&<Ionicons name="checkmark" size={14} color={theme.accent}/>}
 </Pressable>;
}
const styles=StyleSheet.create({
 stages:{flexDirection:'row',gap:8},
 stageChip:{flex:1,minHeight:layout.target,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:3,borderWidth:1,borderRadius:layout.radius.small,paddingHorizontal:6},
 optionStack:{gap:10},
 optionList:{maxHeight:216},
 compactInput:{paddingVertical:10,paddingHorizontal:12},
 optionRow:{flexDirection:'row',alignItems:'flex-end',gap:8},
 optionField:{flex:1,minWidth:0},
 removeOption:{width:44,height:44,borderRadius:22,alignItems:'center',justifyContent:'center'},
 chips:{flexDirection:'row',flexWrap:'wrap',gap:6},
 settingChip:{flexDirection:'row',alignItems:'center',gap:4,minHeight:40,paddingHorizontal:12,borderRadius:999,borderWidth:1},
});
