import {Pressable,StyleSheet,Text,View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import {layout,typography,type Theme} from '../theme';

export type BottomTab='today'|'decide'|'journal'|'you';
const tabs:readonly {id:BottomTab;label:string;icon: keyof typeof Ionicons.glyphMap;activeIcon: keyof typeof Ionicons.glyphMap}[]=[
 {id:'today',label:'Today',icon:'sunny-outline',activeIcon:'sunny'},
 {id:'decide',label:'Decide',icon:'options-outline',activeIcon:'options'},
 {id:'journal',label:'Journal',icon:'journal-outline',activeIcon:'journal'},
 {id:'you',label:'You',icon:'person-outline',activeIcon:'person'},
];
export function BottomTabBar({value,theme,onChange}:{value:BottomTab;theme:Theme;onChange:(tab:BottomTab)=>void}){
 const insets=useSafeAreaInsets();
 return <View accessibilityRole="tablist" style={[styles.bar,{backgroundColor:theme.surface,borderTopColor:theme.line,paddingBottom:Math.max(insets.bottom,layout.space.sm)}]}>
  {tabs.map(tab=>{
   const selected=value===tab.id;
   return <Pressable key={tab.id} accessibilityRole="tab" accessibilityLabel={tab.label} accessibilityState={{selected}} onPress={()=>onChange(tab.id)}
    style={({pressed})=>[styles.tab,{opacity:pressed?0.7:1}]}>
    <View style={[styles.iconPill,{backgroundColor:selected?theme.selection:'transparent'}]}>
     <Ionicons name={selected?tab.activeIcon:tab.icon} size={22} color={selected?theme.accent:theme.muted}/>
    </View>
    <Text style={[typography.caption,{color:selected?theme.accent:theme.muted,fontWeight:selected?'600':'400'}]}>{tab.label}</Text>
   </Pressable>;
  })}
 </View>;
}
const styles=StyleSheet.create({
 bar:{flexDirection:'row',borderTopWidth:1,paddingTop:layout.space.xs},
 tab:{flex:1,alignItems:'center',justifyContent:'center',minHeight:layout.target,gap:2},
 iconPill:{paddingHorizontal:layout.space.md,paddingVertical:2,borderRadius:layout.radius.pill},
});