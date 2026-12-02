import {StyleSheet,View} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import {layout,type Theme} from '../theme';
import {t,useLocale} from '../i18n';
import {Action,Copy,ui} from './native-ui';

function Illustration({theme,icon}:{theme:Theme;icon:keyof typeof Ionicons.glyphMap}){
 return <View style={[styles.badge,{backgroundColor:theme.highlightSurface}]}>
  <Ionicons name={icon} size={40} color={theme.accent}/>
 </View>;
}
/** Friendly lost-connection state with a clear cause and a single recovery action. */
export function OfflinePage({theme,onRetry}:{theme:Theme;onRetry:()=>void}){
 useLocale();
 return <View style={ui.stack}>
  <Illustration theme={theme} icon="cloud-offline-outline"/>
  <Copy theme={theme} kind="hero">{t('state.offlineTitle')}</Copy>
  <Copy theme={theme} kind="muted">{t('state.offlineBody')}</Copy>
  <Action label={t('state.retry')} hint={t('state.retryHint')} theme={theme} primary onPress={onRetry}/>
 </View>;
}
/** Generic failure state: what happened, and how to recover. */
export function ErrorPage({theme,message,onRetry}:{theme:Theme;message:string;onRetry:()=>void}){
 useLocale();
 return <View style={ui.stack}>
  <Illustration theme={theme} icon="alert-circle-outline"/>
  <Copy theme={theme} kind="hero">{t('state.errorTitle')}</Copy>
  <Copy theme={theme} kind="muted">{message}</Copy>
  <Action label={t('state.refresh')} hint={t('state.refreshHint')} theme={theme} primary onPress={onRetry}/>
 </View>;
}
const styles=StyleSheet.create({badge:{width:88,height:88,borderRadius:44,alignItems:'center',justifyContent:'center',alignSelf:'flex-start',marginBottom:layout.space.sm}});