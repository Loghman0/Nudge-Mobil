import {useEffect,useRef} from 'react';
import {Animated,Dimensions,Easing,StyleSheet,View} from 'react-native';
import {type Theme} from '../theme';
import {useReducedMotion} from './motion';

const PIECES=28;
const {width,height}=Dimensions.get('window');

/** One celebratory burst for a first account; never loops, never blocks input. */
export function Confetti({theme,onDone}:{theme:Theme;onDone:()=>void}){
 const reduced=useReducedMotion();
 const clock=useRef(new Animated.Value(0)).current;
 useEffect(()=>{
  if(reduced){onDone();return;}
  clock.setValue(0);
  const animation=Animated.timing(clock,{toValue:1,duration:1500,easing:Easing.out(Easing.quad),useNativeDriver:true,isInteraction:false});
  animation.start(({finished})=>{if(finished)onDone();});
  return()=>animation.stop();
 },[clock,reduced,onDone]);
 if(reduced)return null;
 const colors=[theme.accent,theme.success,'#e08a3c',theme.danger,'#a6bff0'];
 return <View pointerEvents="none" style={StyleSheet.absoluteFill}>
  {Array.from({length:PIECES},(_,i)=>{
   const delay=(i%7)*0.05;
   const left=((i*53)%94)+3;
   const drift=((i%2?1:-1)*(20+(i*13)%40));
   const spin=(i%2?1:-1)*(180+(i*29)%240);
   const style={
    opacity:clock.interpolate({inputRange:[0,delay,0.8,1],outputRange:[0,1,1,0],extrapolate:'clamp'}),
    transform:[
     {translateY:clock.interpolate({inputRange:[delay,1],outputRange:[-30,height+30],extrapolate:'clamp'})},
     {translateX:clock.interpolate({inputRange:[delay,0.5,1],outputRange:[0,drift,drift*1.5],extrapolate:'clamp'})},
     {rotate:clock.interpolate({inputRange:[delay,1],outputRange:['0deg',`${spin}deg`],extrapolate:'clamp'})},
    ],
   };
   return <Animated.View key={i} style={[styles.piece,{left:`${left}%`,backgroundColor:colors[i%colors.length]},style]}/>;
  })}
 </View>;
}
const styles=StyleSheet.create({piece:{position:'absolute',top:0,width:8,height:12,borderRadius:2}});