import {Linking,StyleSheet,View} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import {layout,type Theme} from '../theme';
import {Action,Card,Copy,ui} from './native-ui';
import {t,useLocale} from '../i18n';

const sections:{icon:keyof typeof Ionicons.glyphMap;title:string;body:string}[]=[
 {icon:'person-outline',title:'legal.collectTitle',body:'legal.collectBody'},
 {icon:'sparkles-outline',title:'legal.useTitle',body:'legal.useBody'},
 {icon:'options-outline',title:'legal.controlsTitle',body:'legal.controlsBody'},
 {icon:'lock-closed-outline',title:'legal.protectionTitle',body:'legal.protectionBody'},
];
/** Short in-app privacy notice. The full legal notice opens in the browser. */
export function PrivacyPolicy({theme}:{theme:Theme}){
 useLocale();
 return <View style={ui.stack}>
  <Copy theme={theme} kind="caption">{t('nav.privacy')}</Copy>
  <Card theme={theme} style={ui.rowCard}>
   {sections.map((section,index)=><View key={section.title} style={[styles.section,index<sections.length-1&&{borderBottomWidth:1,borderColor:theme.line}]}>
    <View style={styles.row}>
     <View style={[styles.badge,{backgroundColor:theme.highlightSurface}]}><Ionicons name={section.icon} size={18} color={theme.accent}/></View>
     <Copy theme={theme} kind="title">{t(section.title)}</Copy>
    </View>
    <Copy theme={theme} kind="muted">{t(section.body)}</Copy>
   </View>)}
  </Card>
  <Action label={t('legal.fullNotice')} hint={t('legal.opensBrowser')} theme={theme} onPress={()=>{void Linking.openURL('https://projectnudge.vercel.app/privacy').catch(()=>{});}}/>
 </View>;
}
const styles=StyleSheet.create({section:{gap:layout.space.xs,paddingVertical:layout.space.sm},row:{flexDirection:'row',alignItems:'center',gap:layout.space.sm},badge:{width:32,height:32,borderRadius:16,alignItems:'center',justifyContent:'center'}});
