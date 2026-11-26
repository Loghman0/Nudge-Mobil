import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from 'react';
import {AccessibilityInfo,Animated,Easing} from 'react-native';
import {easeStandard,motion} from '../theme';

const MotionContext=createContext(true);
export const useReducedMotion=()=>useContext(MotionContext);
export function MotionProvider({children}:{children:ReactNode}){
 // Starts false: the opening beat must play, and a one-frame guess of "reduced" would end it at once.
 const [reduced,setReduced]=useState(false);
 useEffect(()=>{let active=true;void AccessibilityInfo.isReduceMotionEnabled().then(value=>{if(active)setReduced(value);}).catch(()=>{});const listener=AccessibilityInfo.addEventListener('reduceMotionChanged',setReduced);return()=>{active=false;listener.remove();};},[]);
 return <MotionContext.Provider value={reduced}>{children}</MotionContext.Provider>;
}
/** Navigation response: tabs cross-fade, pushed sub-screens slide in from the right, previews rise. Reduce motion → fade. */
export function ScreenTransition({identity,children,mode='rise'}:{identity:string;children:ReactNode;mode?:'rise'|'fade'|'push'}){
 const reduced=useReducedMotion(),opacity=useRef(new Animated.Value(1)).current,shift=useRef(new Animated.Value(0)).current;
 const pushes=mode==='push'&&!reduced;
 useEffect(()=>{
  opacity.stopAnimation();shift.stopAnimation();
  opacity.setValue(0);shift.setValue(pushes?24:mode==='rise'&&!reduced?12:0);
  const animation=Animated.parallel([
   Animated.timing(opacity,{toValue:1,duration:motion.screen,easing:Easing.bezier(...easeStandard),useNativeDriver:true}),
   Animated.timing(shift,{toValue:0,duration:motion.screen,easing:Easing.bezier(...easeStandard),useNativeDriver:true}),
  ]);
  animation.start();return()=>animation.stop();
 },[identity,mode,pushes,reduced,opacity,shift]);
 return <Animated.View style={{flex:1,opacity,transform:pushes?[{translateX:shift}]:[{translateY:shift}]}}>{children}</Animated.View>;
}
/** Skeleton gate: appears only after 200ms of loading, stays at least 300ms so fast loads never flash. */
export function useSkeleton(visible:boolean){
 const [show,setShow]=useState(false);
 const shownAt=useRef(0);
 useEffect(()=>{
  if(visible){const timer=setTimeout(()=>{shownAt.current=Date.now();setShow(true);},200);return()=>clearTimeout(timer);}
  const timer=setTimeout(()=>setShow(false),Math.max(0,300-(Date.now()-shownAt.current)));
  return()=>clearTimeout(timer);
 },[visible]);
 return show;
}
/** 200ms cross-fade used when a skeleton hands over to real content. */
export function FadeIn({children,fill}:{children:ReactNode;fill?:boolean}){
 const opacity=useRef(new Animated.Value(0)).current;
 useEffect(()=>{const animation=Animated.timing(opacity,{toValue:1,duration:200,easing:Easing.bezier(...easeStandard),useNativeDriver:true});animation.start();return()=>animation.stop();},[opacity]);
 return <Animated.View style={fill?{flex:1,opacity}:{opacity}}>{children}</Animated.View>;
}
/** Per-item entrance offset so lists settle in sequence rather than all at once. */
export function Stagger({index,children}:{index:number;children:ReactNode}){
 const reduced=useReducedMotion(),opacity=useRef(new Animated.Value(1)).current,rise=useRef(new Animated.Value(0)).current;
 useEffect(()=>{
  opacity.stopAnimation();rise.stopAnimation();
  if(reduced){opacity.setValue(1);rise.setValue(0);return;}
  opacity.setValue(0);rise.setValue(10);
  const animation=Animated.parallel([
   Animated.timing(opacity,{toValue:1,duration:motion.enter,delay:index*40,easing:Easing.bezier(...easeStandard),useNativeDriver:true}),
   Animated.timing(rise,{toValue:0,duration:motion.enter,delay:index*40,easing:Easing.bezier(...easeStandard),useNativeDriver:true}),
  ]);
  animation.start();return()=>animation.stop();
 },[index,reduced,opacity,rise]);
 return <Animated.View style={{opacity,transform:[{translateY:rise}]}}>{children}</Animated.View>;
}
