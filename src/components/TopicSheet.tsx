import {useEffect,useState} from 'react';
import {Pressable,StyleSheet,Text,View} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import {DISCOVERY_DOMAINS,type DiscoveryDomain,type DiscoveryMood,type DiscoveryProfile} from '../discovery-api';
import {layout,motion,typography,type Theme} from '../theme';
import {Action,ActionMenu,Copy,ui} from './native-ui';
import {MoodChoices} from './MoodChoices';
const topicNames:Record<DiscoveryDomain,string>={rest:'Rest',time:'Time',values:'Values',relationships:'Relationships',work:'Work',learning:'Learning',money:'Money',food:'Food',culture:'Culture',play:'Play & humor',creativity:'Creativity',childhood:'Childhood',uncertainty:'Uncertainty',community:'Community',places:'Places',movement:'Movement',digital:'Digital life',future:'Goals',home:'Home',style:'Style',nature:'Nature'};
type Pace='light'|'curious'|'reflect';
function Chip({label,selected,onPress,theme,disabled}:{label:string;selected:boolean;onPress:()=>void;theme:Theme;disabled:boolean}){
 return <Pressable accessibilityRole="button" accessibilityState={{selected,disabled}} disabled={disabled} onPress={onPress}
  style={({pressed})=>[styles.chip,{backgroundColor:selected?theme.accent:theme.card,borderColor:selected?theme.accent:theme.controlLine,opacity:disabled?motion.disabledOpacity:pressed?0.75:1}]}>
  {selected&&<Ionicons name="checkmark" size={16} color={theme.onAccent}/>}
  <Text style={[typography.body,{color:selected?theme.onAccent:theme.text,fontWeight:selected?'600':'400'}]}>{label}</Text>
 </Pressable>;
}
/** Filter sheet: mood, pace and topic as tappable chips, applied in one step. */
export function TopicSheet({visible,topic,mode,mood,profile,theme,disabled,onClose,onApply}:{visible:boolean;topic:DiscoveryDomain|null;mode:Pace;mood:DiscoveryMood|null;profile:DiscoveryProfile;theme:Theme;disabled:boolean;onClose:()=>void;onApply:(topic:DiscoveryDomain|null,mode:Pace,mood:DiscoveryMood|null)=>void}){
 const [selection,setSelection]=useState(topic),[pace,setPace]=useState(mode),[feeling,setFeeling]=useState(mood);
 // Snapshot the applied values on opening; a day change must not erase this draft.
 useEffect(()=>{if(visible){setSelection(topic);setPace(mode);setFeeling(mood);}},[visible]);
 const topics=DISCOVERY_DOMAINS.filter(domain=>!profile.settings.mutedTopics.includes(domain.id)&&(!domain.optional||profile.settings.optionalTopics&&profile.capabilities.optionalTopics));
 return <ActionMenu visible={visible} title="Question settings" theme={theme} onClose={()=>{if(!disabled)onClose();}} footer={<Action label="Show a question" theme={theme} primary disabled={disabled} onPress={()=>onApply(selection,pace,feeling)}/>}>
  <Copy theme={theme} kind="title">How are you feeling?</Copy>
  <MoodChoices value={feeling} onChange={setFeeling} theme={theme} disabled={disabled}/>
  <Copy theme={theme} kind="title">How much do you feel like doing?</Copy>
  <View style={styles.chips}>{(['light','curious','reflect'] as const).map(value=><Chip key={value} label={{light:'Light',curious:'Curious',reflect:'Deeper'}[value]} selected={pace===value} disabled={disabled} theme={theme} onPress={()=>setPace(value)}/>)}</View>
  <Copy theme={theme} kind="title">Pick a topic</Copy>
  <View style={styles.chips}>
   <Chip label="Any topic" selected={selection===null} disabled={disabled} theme={theme} onPress={()=>setSelection(null)}/>
   {topics.map(domain=><Chip key={domain.id} label={topicNames[domain.id]} selected={selection===domain.id} disabled={disabled} theme={theme} onPress={()=>setSelection(domain.id)}/>)}
  </View>
  <Copy theme={theme} kind="muted">Muted topics stay hidden. Change them in You → Your reflections → question preferences.</Copy>
 </ActionMenu>;
}
const styles=StyleSheet.create({
 chips:{flexDirection:'row',flexWrap:'wrap',gap:layout.space.sm},
 chip:{flexDirection:'row',alignItems:'center',gap:layout.space.xs,minHeight:layout.target,paddingHorizontal:layout.space.md,borderRadius:layout.radius.pill,borderWidth:1},
});