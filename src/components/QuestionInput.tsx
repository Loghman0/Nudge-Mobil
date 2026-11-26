import {useEffect} from 'react';
import {AccessibilityInfo,ScrollView,Text,TextInput,View} from 'react-native';
import type {DiscoveryQuestion,DiscoveryResponse} from '../core/types';
import {describeDiscoveryResponse} from '../core/validation';
import {layout as layoutTokens,typography,type Theme} from '../theme';
import {Action,Choice,Copy,ui} from './native-ui';
import {Stagger} from './motion';

/**
 * The question and its answers. `layout="fill"` keeps the prompt fixed and lets a long
 * option list scroll on its own, so the pinned Save/Skip row never covers an answer.
 */
export function QuestionInput({question,value,onChange,theme,disabled=false,writtenAllowed=true,includeSkip=true,submitOnTap=false,layout='flow',compact=false}:{question:DiscoveryQuestion;value:DiscoveryResponse|null;onChange:(value:DiscoveryResponse|null)=>void;theme:Theme;disabled?:boolean;writtenAllowed?:boolean;includeSkip?:boolean;submitOnTap?:boolean;layout?:'flow'|'fill';compact?:boolean}){
 useEffect(()=>{AccessibilityInfo.announceForAccessibility(question.prompt);},[question.id,question.version,question.prompt]);
 const groups=value?.kind==='ranking'?value.groups:[];
 const optionMinHeight=compact?50:layoutTokens.choiceHeight;
 const multi=question.format==='choice'&&question.allowedResponses.includes('both');
 const picked=multi?(value?.kind==='both'?question.choices?.map(choice=>choice.id)??[]:value?.kind==='choice'?[value.optionId]:[]):[];
 function toggleMulti(id:string){
  const next=picked.includes(id)?picked.filter(item=>item!==id):[...picked,id];
  if(!next.length)onChange(null);
  else if(question.choices&&next.length===question.choices.length)onChange({kind:'both'});
  else onChange({kind:'choice',optionId:next[0]});
 }
 function rank(id:string){
  const without=groups.map(group=>group.filter(item=>item!==id)).filter(group=>group.length);
  onChange({kind:'ranking',groups:groups.flat().includes(id)?without:[...without,[id]]});
 }
 const promptSize=question.prompt.length>110?20:question.prompt.length>60?22:24;
 const prompt=<Text accessibilityRole="header" numberOfLines={layout==='fill'?4:undefined}
  style={[typography.question,{fontSize:promptSize,lineHeight:promptSize+8,color:theme.text}]}>{question.prompt}</Text>;
 const choices=question.format==='choice'?question.choices?.map((choice,index)=>{
  const chosen=multi?picked.includes(choice.id):value?.kind==='choice'&&value.optionId===choice.id;
  return <Stagger key={choice.id} index={index}><Choice label={choice.label} theme={theme} disabled={disabled} style={{minHeight:optionMinHeight}} multi={multi}
   hint={multi?'Select every answer that fits.':submitOnTap?'Saves this answer.':undefined} position={index+1} total={question.choices!.length}
   dimmed={!multi&&!!value&&value.kind==='choice'&&!chosen} selected={chosen} onPress={()=>multi?toggleMulti(choice.id):onChange({kind:'choice',optionId:choice.id})}/></Stagger>;
 }):null;
 const ranking=question.format==='ranking'?<View style={ui.stack}>
  <Copy theme={theme} kind="muted">Tap in your preferred order. Tap again to remove.</Copy>
  {question.choices?.map(choice=>{const index=groups.findIndex(group=>group.includes(choice.id));const chosen=index>=0;
   const full=!!question.ranking&&groups.flat().length>=Math.min(question.ranking.max,question.choices!.length);
   return <Choice key={choice.id} label={`${chosen?`${index+1}. `:''}${choice.label}`} theme={theme} disabled={disabled||(!chosen&&full)} style={{minHeight:optionMinHeight}} multi selected={chosen} onPress={()=>rank(choice.id)}/>;})}
  {question.ranking?.allowTies&&groups.length>1&&<Action label="Tie the last two places" theme={theme} disabled={disabled} onPress={()=>onChange({kind:'ranking',groups:[...groups.slice(0,-2),[...groups[groups.length-2],...groups[groups.length-1]]]})}/>}
  <Copy theme={theme} kind="muted" live>{groups.length?describeDiscoveryResponse(question,{kind:'ranking',groups}):`Choose up to ${Math.min(question.ranking?.max??question.choices?.length??0,question.choices?.length??0)}`}</Copy>
 </View>:null;
 const scrollable=layout==='fill'&&(question.format==='choice'||question.format==='ranking');
 const optionBody=question.format==='choice'?choices:ranking;
 return <View style={[ui.stack,layout==='fill'&&{flex:1,minHeight:0,gap:layoutTokens.space.sm}]}>
  {prompt}
  {scrollable?<ScrollView style={{flexGrow:1,flexShrink:1,minHeight:0}} contentContainerStyle={{gap:compact?6:layoutTokens.space.sm,paddingBottom:2}} showsVerticalScrollIndicator={false} bounces={false} nestedScrollEnabled>{optionBody}</ScrollView>:optionBody}
  {question.format==='scale'&&question.scale&&<View style={ui.stack}>
   <Copy theme={theme} kind="muted">{question.scale.min}: {question.scale.minLabel}{'\n'}{question.scale.max}: {question.scale.maxLabel}</Copy>
   <View style={ui.row}>{Array.from({length:Math.floor((question.scale.max-question.scale.min)/question.scale.step)+1},(_,index)=>question.scale!.min+index*question.scale!.step).map(point=><Action key={point} label={String(point)} hint={submitOnTap?`Saves ${point} on this scale.`:`Choose ${point} on this scale`} theme={theme} disabled={disabled}
    selected={value?.kind==='scale'&&value.value===point} onPress={()=>onChange({kind:'scale',value:point})}/>)}</View>
  </View>}
  {question.format==='text'&&writtenAllowed&&<View style={ui.smallStack}>
   <TextInput accessibilityLabel="Your answer, up to 140 characters" editable={!disabled} multiline maxLength={140} value={value?.kind==='text'?value.text:''}
    placeholder="A few words are enough" placeholderTextColor={theme.muted}
    onChangeText={text=>onChange({kind:'text',text})} style={[ui.input,{color:theme.text,backgroundColor:theme.card,borderColor:theme.controlLine}]} />
  </View>}
  {question.format==='text'&&!writtenAllowed&&<Copy theme={theme} kind="muted">Written answers are unavailable. Choose a response below.</Copy>}
  <View style={ui.row}>{question.allowedResponses.filter(kind=>(includeSkip||kind!=='skip')&&!(multi&&kind==='both')).map(kind=><View key={kind} style={{flexGrow:1,flexBasis:120}}><Action theme={theme} disabled={disabled}
   label={kind==='skip'?'Skip':describeDiscoveryResponse(question,{kind})} hint={submitOnTap?'Saves this response.':undefined} selected={value?.kind===kind||undefined} onPress={()=>onChange({kind})}/></View>)}</View>
 </View>;
}
