import {Linking,StyleSheet,View} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import {layout,type Theme} from '../theme';
import {Action,Card,Copy,ui} from './native-ui';

const sections:{icon:keyof typeof Ionicons.glyphMap;title:string;body:string}[]=[
 {icon:'person-outline',title:'What we collect',body:'Sign-in email, saved answers and decisions. Name and country are optional.'},
 {icon:'sparkles-outline',title:'How we use it',body:'Answers shape private comparisons. We never sell data or show ads.'},
 {icon:'options-outline',title:'Your controls',body:'Review or delete answers, reset patterns, or delete your account.'},
 {icon:'lock-closed-outline',title:'Protection',body:'Encrypted in transit and access-controlled at rest. Previews stay encrypted.'},
];
/** Short in-app privacy notice. The full legal notice opens in the browser. */
export function PrivacyPolicy({theme}:{theme:Theme}){
 return <View style={ui.smallStack}>
  {sections.map(section=><Card key={section.title} theme={theme} style={styles.card}>
   <View style={styles.row}>
    <View style={[styles.badge,{backgroundColor:theme.highlightSurface}]}><Ionicons name={section.icon} size={18} color={theme.accent}/></View>
    <Copy theme={theme} kind="title">{section.title}</Copy>
   </View>
   <Copy theme={theme} kind="muted">{section.body}</Copy>
  </Card>)}
  <Action label="Full privacy notice" hint="Opens in your browser" theme={theme} onPress={()=>{void Linking.openURL('https://projectnudge.vercel.app/privacy').catch(()=>{});}}/>
 </View>;
}
const styles=StyleSheet.create({card:{padding:layout.space.sm+4,gap:6},row:{flexDirection:'row',alignItems:'center',gap:layout.space.sm},badge:{width:32,height:32,borderRadius:16,alignItems:'center',justifyContent:'center'}});
