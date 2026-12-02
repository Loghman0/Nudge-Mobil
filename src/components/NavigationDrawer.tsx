import {useEffect,useRef} from 'react';
import {AccessibilityInfo,Animated,Modal,Pressable,ScrollView,StyleSheet,Text,View,useWindowDimensions} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {layout,motion,typography,type Theme} from '../theme';
import {Action,CheckMark} from './native-ui';
import {useReducedMotion} from './motion';
import {t,useLocale} from '../i18n';
import {useFeedback} from '../feedback';

export type NativePage='today'|'about'|'decide'|'journal'|'recent'|'tools'|'account'|'you'|'privacy'|'exit';
const destinations:readonly {id:NativePage;label:string;description:string}[]=[
 {id:'today',label:'Today',description:'One question at a time'},
 {id:'about',label:'About you',description:'Reflections and preferences'},
 {id:'decide',label:'Decide',description:'Compare your options'},
 {id:'journal',label:'Journal',description:'Choices and check-ins'},
 {id:'recent',label:'Recent answers',description:'Review or change an answer'},
 {id:'tools',label:'Tools',description:'Memories, patterns and circles'},
 {id:'account',label:'Account',description:'Profile, privacy and terms'},
];
export function NavigationDrawer({visible,value,theme,onClose,onChange}:{visible:boolean;value:NativePage;theme:Theme;onClose:()=>void;onChange:(page:NativePage)=>void}){
 const reduced=useReducedMotion(),progress=useRef(new Animated.Value(0)).current,{width}=useWindowDimensions();
 const {play}=useFeedback();
 const panelWidth=Math.min(width*.88,360);
 useEffect(()=>{progress.stopAnimation();if(!visible){progress.setValue(0);return;}if(reduced){progress.setValue(1);return;}const animation=Animated.timing(progress,{toValue:1,duration:motion.enter,useNativeDriver:true});animation.start();return()=>animation.stop();},[visible,reduced,progress]);
 function close(page?:NativePage,feedback=true){if(feedback)play();const finish=()=>{onClose();if(page)onChange(page);};if(reduced){finish();return;}Animated.timing(progress,{toValue:0,duration:motion.exit,useNativeDriver:true}).start(({finished})=>{if(finished)finish();});}
 return <Modal visible={visible} transparent animationType="none" onRequestClose={()=>close()} onShow={()=>AccessibilityInfo.announceForAccessibility('Nudge menu')}>
  <View style={styles.overlay} accessibilityViewIsModal>
   <Animated.View style={[StyleSheet.absoluteFill,{backgroundColor:theme.scrim,opacity:progress}]}><Pressable accessibilityRole="button" accessibilityLabel={t('ui.closeMenu')} style={{flex:1}} onPress={()=>close()}/></Animated.View>
   <Animated.View style={{width:panelWidth,height:'100%',backgroundColor:theme.surface,transform:[{translateX:progress.interpolate({inputRange:[0,1],outputRange:[panelWidth,0]})}]}}>
    <SafeAreaView edges={['top','right','bottom']} style={styles.panel}>
     <View style={styles.heading}><Text accessibilityRole="header" style={[typography.title,{color:theme.text,flex:1}]}>Nudge</Text><Action label={t('ui.closeMenu')} variant="quiet" theme={theme} onPress={()=>close(undefined,false)}/></View>
     <ScrollView contentContainerStyle={{gap:layout.space.xs}}>
      {destinations.map(item=><Pressable key={item.id} accessibilityRole="button" accessibilityLabel={item.label} accessibilityHint={item.description} accessibilityState={{selected:value===item.id}} onPress={()=>close(item.id)} style={({pressed})=>[styles.destination,{backgroundColor:pressed||value===item.id?theme.selection:theme.surface}]}>
       <View style={{flex:1,gap:layout.space.xs}}><Text style={[typography.cardTitle,{color:value===item.id?theme.accent:theme.text}]}>{item.label}</Text><Text style={[typography.caption,{color:theme.muted}]}>{item.description}</Text></View>{value===item.id&&<CheckMark color={theme.accent}/>}
      </Pressable>)}
     </ScrollView>
    </SafeAreaView>
   </Animated.View>
  </View>
 </Modal>;
}
const styles=StyleSheet.create({overlay:{flex:1,alignItems:'flex-end'},panel:{flex:1,padding:layout.space.md,gap:layout.space.lg},heading:{flexDirection:'row',alignItems:'center'},destination:{minHeight:56,padding:layout.space.md,borderRadius:layout.radius.small,flexDirection:'row',alignItems:'center',gap:layout.space.md}});
