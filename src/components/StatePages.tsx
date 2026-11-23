import {StyleSheet,View} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import {layout,type Theme} from '../theme';
import {Action,Copy,ui} from './native-ui';

function Illustration({theme,icon}:{theme:Theme;icon:keyof typeof Ionicons.glyphMap}){
 return <View style={[styles.badge,{backgroundColor:theme.highlightSurface}]}>
  <Ionicons name={icon} size={40} color={theme.accent}/>
 </View>;
}
/** Friendly lost-connection state with a clear cause and a single recovery action. */
export function OfflinePage({theme,onRetry}:{theme:Theme;onRetry:()=>void}){
 return <View style={ui.stack}>
  <Illustration theme={theme} icon="cloud-offline-outline"/>
  <Copy theme={theme} kind="hero">You’re offline.</Copy>
  <Copy theme={theme} kind="muted">Nudge can’t reach the internet right now. Your saved answers stay on this device. Turn Wi-Fi or mobile data back on and we’ll reconnect automatically.</Copy>
  <Action label="Try again" hint="Retry loading your account." theme={theme} primary onPress={onRetry}/>
 </View>;
}
/** Generic failure state: what happened, and how to recover. */
export function ErrorPage({theme,message,onRetry}:{theme:Theme;message:string;onRetry:()=>void}){
 return <View style={ui.stack}>
  <Illustration theme={theme} icon="alert-circle-outline"/>
  <Copy theme={theme} kind="hero">Something went wrong.</Copy>
  <Copy theme={theme} kind="muted">{message}</Copy>
  <Action label="Refresh" hint="Reload your account." theme={theme} primary onPress={onRetry}/>
 </View>;
}
const styles=StyleSheet.create({badge:{width:88,height:88,borderRadius:44,alignItems:'center',justifyContent:'center',alignSelf:'flex-start',marginBottom:layout.space.sm}});