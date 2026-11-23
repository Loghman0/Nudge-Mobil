import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from 'react';
import {AccessibilityInfo,Animated,Easing} from 'react-native';
import {motion} from '../theme';

const MotionContext=createContext(true);
export const useReducedMotion=()=>useContext(MotionContext);
export function MotionProvider({children}:{children:ReactNode}){
 const [reduced,setReduced]=useState(true);
 useEffect(()=>{let active=true;void AccessibilityInfo.isReduceMotionEnabled().then(value=>{if(active)setReduced(value);}).catch(()=>{});const listener=AccessibilityInfo.addEventListener('reduceMotionChanged',setReduced);return()=>{active=false;listener.remove();};},[]);
 return <MotionContext.Provider value={reduced}>{children}</MotionContext.Provider>;
}
/** Short, smooth response to an explicit navigation action: a gentle rise + fade, never a looping decoration. */
export function ScreenTransition({identity,children}:{identity:string;children:ReactNode}){
 const reduced=useReducedMotion(),opacity=useRef(new Animated.Value(1)).current,rise=useRef(new Animated.Value(0)).current;
 useEffect(()=>{
  opacity.stopAnimation();rise.stopAnimation();
  if(reduced){opacity.setValue(1);rise.setValue(0);return;}
  opacity.setValue(0);rise.setValue(12);
  const animation=Animated.parallel([
   Animated.timing(opacity,{toValue:1,duration:motion.screen,easing:Easing.out(Easing.cubic),useNativeDriver:true}),
   Animated.timing(rise,{toValue:0,duration:motion.screen,easing:Easing.out(Easing.cubic),useNativeDriver:true}),
  ]);
  animation.start();return()=>animation.stop();
 },[identity,reduced,opacity,rise]);
 return <Animated.View style={{flex:1,opacity,transform:[{translateY:rise}]}}>{children}</Animated.View>;
}
/** Per-item entrance offset so lists settle in sequence rather than all at once. */
export function Stagger({index,children}:{index:number;children:ReactNode}){
 const reduced=useReducedMotion(),opacity=useRef(new Animated.Value(1)).current,rise=useRef(new Animated.Value(0)).current;
 useEffect(()=>{
  opacity.stopAnimation();rise.stopAnimation();
  if(reduced){opacity.setValue(1);rise.setValue(0);return;}
  opacity.setValue(0);rise.setValue(10);
  const animation=Animated.parallel([
   Animated.timing(opacity,{toValue:1,duration:motion.enter,delay:index*40,easing:Easing.out(Easing.cubic),useNativeDriver:true}),
   Animated.timing(rise,{toValue:0,duration:motion.enter,delay:index*40,easing:Easing.out(Easing.cubic),useNativeDriver:true}),
  ]);
  animation.start();return()=>animation.stop();
 },[index,reduced,opacity,rise]);
 return <Animated.View style={{opacity,transform:[{translateY:rise}]}}>{children}</Animated.View>;
}
