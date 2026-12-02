import {useEffect,useState} from 'react';
import {Pressable,StyleSheet,Text,View} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import {DISCOVERY_DOMAINS,DISCOVERY_MOODS,type DiscoveryDomain,type DiscoveryMood,type DiscoveryProfile} from '../discovery-api';
import {layout,motion,typography,type Theme} from '../theme';
import {t,useLocale} from '../i18n';
import {Action,ActionMenu,Copy,ui} from './native-ui';
import {MoodChoices} from './MoodChoices';
const topicKey=(domain:DiscoveryDomain)=>`topic.${domain}`;
type Pace='light'|'curious'|'reflect';
function Chip({label,selected,onPress,theme,disabled}:{label:string;selected:boolean;onPress:()=>void;theme:Theme;disabled:boolean}){
 return <Pressable accessibilityRole="radio" accessibilityState={{checked:selected,disabled}} disabled={disabled} onPress={onPress} hitSlop={4}
  style={({pressed})=>[ui.filterChip,{backgroundColor:selected?theme.accent:theme.card,borderColor:selected?theme.accent:theme.controlLine,opacity:disabled?motion.disabledOpacity:pressed?0.75:1}]}>
  {selected&&<Ionicons name="checkmark" size={14} color={theme.onAccent}/>}
  <Text style={[typography.caption,{color:selected?theme.onAccent:theme.text,fontWeight:selected?'600':'400'}]}>{label}</Text>
 </Pressable>;
}
/** Filter sheet: mood, pace and topic as tappable chips, applied in one step. */
export function TopicSheet({visible,topic,mode,mood,profile,theme,disabled,onClose,onApply}:{visible:boolean;topic:DiscoveryDomain|null;mode:Pace;mood:DiscoveryMood|null;profile:DiscoveryProfile;theme:Theme;disabled:boolean;onClose:()=>void;onApply:(topic:DiscoveryDomain|null,mode:Pace,mood:DiscoveryMood|null)=>void}){
 useLocale();
 const [selection,setSelection]=useState(topic),[pace,setPace]=useState(mode),[feeling,setFeeling]=useState(mood);
 // Snapshot the applied values on opening; a day change must not erase this draft.
 useEffect(()=>{if(visible){setSelection(topic);setPace(mode);setFeeling(mood);}},[visible]);
 const topics=DISCOVERY_DOMAINS.filter(domain=>!profile.settings.mutedTopics.includes(domain.id)&&(!domain.optional||profile.settings.optionalTopics&&profile.capabilities.optionalTopics));
 return <ActionMenu visible={visible} title={t('topicSheet.title')} theme={theme} onClose={()=>{if(!disabled)onClose();}} footer={<Action label={t('topicSheet.show')} theme={theme} primary disabled={disabled} onPress={()=>onApply(selection,pace,feeling)}/>}>
  <Copy theme={theme} kind="caption">{t('topicSheet.current',{mood:feeling?DISCOVERY_MOODS.find(item=>item.id===feeling)?.label??t('mood.none'):t('mood.none'),pace:t(`pace.${pace}`),topic:selection?t(topicKey(selection)):t('topic.any')})}</Copy>
  <Copy theme={theme} kind="caption">{t('topicSheet.mood')}</Copy>
  <MoodChoices value={feeling} onChange={setFeeling} theme={theme} disabled={disabled}/>
  <Copy theme={theme} kind="caption">{t('topicSheet.pace')}</Copy>
  <View style={ui.chipRow}>{(['light','curious','reflect'] as const).map(value=><Chip key={value} label={t(`pace.${value}`)} selected={pace===value} disabled={disabled} theme={theme} onPress={()=>setPace(value)}/>)}</View>
  <Copy theme={theme} kind="caption">{t('topicSheet.topic')}</Copy>
  <View style={ui.chipRow}>
   <Chip label={t('topic.any')} selected={selection===null} disabled={disabled} theme={theme} onPress={()=>setSelection(null)}/>
   {topics.map(domain=><Chip key={domain.id} label={t(topicKey(domain.id))} selected={selection===domain.id} disabled={disabled} theme={theme} onPress={()=>setSelection(domain.id)}/>)}
  </View>
 </ActionMenu>;
}
const styles=StyleSheet.create({
 chips:{flexDirection:'row',flexWrap:'wrap',gap:6},
 chip:{flexDirection:'row',alignItems:'center',gap:4,minHeight:40,paddingHorizontal:10,borderRadius:layout.radius.pill,borderWidth:1},
});