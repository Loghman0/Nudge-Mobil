import {Linking,StyleSheet,View} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import {layout,type Theme} from '../theme';
import {Action,Card,Copy,ui} from './native-ui';

const sections:{icon:keyof typeof Ionicons.glyphMap;title:string;body:string}[]=[
 {icon:'person-outline',title:'What we collect',body:'Your account email or Google identity, the answers you choose to save, and the decisions you record. We do not ask for your name, contacts or location to use Nudge.'},
 {icon:'sparkles-outline',title:'How we use it',body:'Your answers build a private picture of your preferences so Nudge can compare options and explain why one may fit you better. Answers are stored as structured preferences, not as a score of your personality.'},
 {icon:'shield-checkmark-outline',title:'What we never do',body:'We do not sell your data, show you ads, or share your answers with other people. Optional AI assistance sends only the text needed for a comparison to our server-side provider, never your identity.'},
 {icon:'options-outline',title:'Your controls',body:'You can review, correct or delete any saved answer, reset learned patterns, delete your decision history, turn AI assistance off, or delete your account entirely from You → Account & settings.'},
 {icon:'lock-closed-outline',title:'How it is protected',body:'Data travels over encrypted connections and is stored in a access-controlled database. On this device your in-progress preview is kept in encrypted storage until you save or discard it.'},
];
/** Plain-language, in-app privacy notice. The full legal notice opens in the browser. */
export function PrivacyPolicy({theme}:{theme:Theme}){
 return <View style={ui.stack}>
  <Copy theme={theme} kind="hero">How we use your data</Copy>
  <Copy theme={theme} kind="muted">The short version, in plain language. Nudge is a self-knowledge tool, not a clinical or diagnostic service.</Copy>
  {sections.map(section=><Card key={section.title} theme={theme}>
   <View style={styles.row}>
    <View style={[styles.badge,{backgroundColor:theme.highlightSurface}]}><Ionicons name={section.icon} size={20} color={theme.accent}/></View>
    <Copy theme={theme} kind="title">{section.title}</Copy>
   </View>
   <Copy theme={theme} kind="muted">{section.body}</Copy>
  </Card>)}
  <Action label="Read the full privacy notice · opens browser" theme={theme} onPress={()=>{void Linking.openURL('https://projectnudge.vercel.app/privacy').catch(()=>{});}}/>
 </View>;
}
const styles=StyleSheet.create({row:{flexDirection:'row',alignItems:'center',gap:layout.space.sm},badge:{width:36,height:36,borderRadius:18,alignItems:'center',justifyContent:'center'}});