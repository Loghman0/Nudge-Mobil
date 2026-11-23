import {useEffect,useRef} from 'react';
import {Animated,Easing,Image,StyleSheet,View} from 'react-native';
import {layout,typography,type Theme} from '../theme';
import {useReducedMotion} from './motion';

/** Branded waiting state: a breathing mark plus shimmering placeholders, never a bare spinner. */
export function LoadingScreen({theme,label='Loading your space…'}:{theme:Theme;label?:string}){
 const reduced=useReducedMotion();
 const pulse=useRef(new Animated.Value(0)).current;
 const shimmer=useRef(new Animated.Value(0)).current;
 useEffect(()=>{
  if(reduced)return;
  const breathing=Animated.loop(Animated.sequence([
   Animated.timing(pulse,{toValue:1,duration:700,easing:Easing.inOut(Easing.quad),useNativeDriver:true,isInteraction:false}),
   Animated.timing(pulse,{toValue:0,duration:700,easing:Easing.inOut(Easing.quad),useNativeDriver:true,isInteraction:false}),
  ]));
  const sweep=Animated.loop(Animated.timing(shimmer,{toValue:1,duration:1100,easing:Easing.inOut(Easing.quad),useNativeDriver:true,isInteraction:false}));
  breathing.start();sweep.start();
  return()=>{breathing.stop();sweep.stop();};
 },[pulse,shimmer,reduced]);
 const markStyle=reduced?undefined:{transform:[{scale:pulse.interpolate({inputRange:[0,1],outputRange:[0.96,1.04]})}]};
 const barOpacity=reduced?0.6:shimmer.interpolate({inputRange:[0,0.5,1],outputRange:[0.35,0.8,0.35]});
 return <View style={[styles.wrap,{backgroundColor:theme.surface}]} accessibilityLiveRegion="polite" accessibilityLabel={label}>
  <Animated.View style={markStyle}><Image accessible={false} source={require('../../assets/mark.png')} style={styles.mark}/></Animated.View>
  <Animated.Text style={[typography.caption,{color:theme.muted}]}>{label}</Animated.Text>
  <View style={styles.skeleton}>
   {[0,1,2].map(i=><Animated.View key={i} style={[styles.bar,{backgroundColor:theme.line,opacity:barOpacity,width:i===2?'60%':'100%'}]}/>)}
  </View>
 </View>;
}
const styles=StyleSheet.create({
 wrap:{flex:1,alignItems:'center',justifyContent:'center',gap:layout.space.md,padding:layout.space.lg},
 mark:{width:64,height:64},
 skeleton:{width:'100%',maxWidth:layout.maxWidth,gap:layout.space.sm,marginTop:layout.space.lg},
 bar:{height:14,borderRadius:7},
});