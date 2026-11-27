import {useEffect,useRef,useState} from 'react';
import {Animated,Easing,Pressable,StyleSheet,Text,View} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import {easeStandard,layout,motion,typography,type Theme} from '../theme';
import {StatusDot} from './native-ui';
import {useReducedMotion} from './motion';
import {t,useLocale} from '../i18n';

export type BottomTab='today'|'decide'|'journal'|'you';
/** A dot means that destination is waiting for something; it is announced, never color alone. */
export type TabDots=Partial<Record<BottomTab,boolean>>;
const tabs:readonly {id:BottomTab;label:string;icon: keyof typeof Ionicons.glyphMap;activeIcon: keyof typeof Ionicons.glyphMap}[]=[
 {id:'today',label:'tab.today',icon:'sunny-outline',activeIcon:'sunny'},
 {id:'decide',label:'tab.decide',icon:'options-outline',activeIcon:'options'},
 {id:'journal',label:'tab.journal',icon:'journal-outline',activeIcon:'journal'},
 {id:'you',label:'tab.you',icon:'person-outline',activeIcon:'person'},
];
const pillWidth=56,pillHeight=30;
export function BottomTabBar({value,theme,onChange,dots}:{value:BottomTab;theme:Theme;onChange:(tab:BottomTab)=>void;dots?:TabDots}){
 useLocale();
 const reduced=useReducedMotion(),[width,setWidth]=useState(0);
 const index=Math.max(0,tabs.findIndex(tab=>tab.id===value)),step=width/tabs.length;
 const position=useRef(new Animated.Value(index)).current;
 useEffect(()=>{
  position.stopAnimation();
  if(reduced||step<=0){position.setValue(index);return;}
  Animated.timing(position,{toValue:index,duration:motion.tab,easing:Easing.bezier(...easeStandard),useNativeDriver:true}).start();
 },[index,reduced,step,position]);
 const offset=(step-pillWidth)/2;
 return <View accessibilityRole="tablist" onLayout={event=>setWidth(event.nativeEvent.layout.width)} style={[styles.bar,{backgroundColor:theme.surface,borderTopColor:theme.line}]}>
  {step>0?<Animated.View accessible={false} pointerEvents="none" style={[styles.pill,{backgroundColor:theme.selection,width:pillWidth,transform:[{translateX:position.interpolate({inputRange:[0,tabs.length-1],outputRange:[offset,offset+step*(tabs.length-1)],extrapolate:'clamp'})}]}]}/>:null}
  {tabs.map((tab,at)=>{
   const selected=value===tab.id,attention=!!dots?.[tab.id],label=t(tab.label);
   return <Pressable key={tab.id} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{selected}} onPress={()=>onChange(tab.id)}
    style={({pressed})=>[styles.tab,{opacity:pressed?0.7:1}]}>
    <Animated.View style={[styles.iconPill,{transform:[{scale:position.interpolate({inputRange:tabs.map((_,place)=>place),outputRange:tabs.map((_,place)=>place===at?1.12:1),extrapolate:'clamp'})}]}]}>
     <Ionicons name={selected?tab.activeIcon:tab.icon} size={22} color={selected?theme.accent:theme.muted}/>
     {attention?<View accessible={false} style={styles.dot}><StatusDot tone="due" theme={theme} size={7}/></View>:null}
    </Animated.View>
    <Text style={[typography.caption,{color:selected?theme.accent:theme.muted,fontWeight:selected?'600':'400'}]}>{label}</Text>
   </Pressable>;
  })}
 </View>;
}
const styles=StyleSheet.create({
 bar:{flexDirection:'row',alignItems:'flex-start',borderTopWidth:1,paddingTop:layout.space.xs,paddingBottom:layout.space.xs},
 pill:{position:'absolute',top:layout.space.xs+1,height:pillHeight,borderRadius:layout.radius.pill},
 tab:{flex:1,alignItems:'center',justifyContent:'flex-start',minHeight:layout.target,paddingTop:1,gap:2},
 iconPill:{height:pillHeight,paddingHorizontal:layout.space.md,borderRadius:layout.radius.pill,alignItems:'center',justifyContent:'center'},
 dot:{position:'absolute',top:2,right:6},
});
