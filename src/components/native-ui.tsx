import {useRef,useState,type ReactNode} from 'react';
import {AccessibilityInfo,ActivityIndicator,Animated,KeyboardAvoidingView,Modal,Platform,Pressable,ScrollView,StyleSheet,Text,View,useWindowDimensions,type StyleProp,type ViewStyle} from 'react-native';
import {SafeAreaView,useSafeAreaInsets} from 'react-native-safe-area-context';
import {elevation,layout,motion,typography,type Theme} from '../theme';
import {useReducedMotion} from './motion';
import {useFeedback} from '../feedback';

type ActionProps={label:string;onPress:()=>void;theme:Theme;primary?:boolean;variant?:'secondary'|'quiet'|'danger';disabled?:boolean;busy?:boolean;selected?:boolean;hint?:string;role?:'button'|'tab';style?:StyleProp<ViewStyle>};
export function CheckMark({color}:{color:string}){
 return <View accessible={false} style={ui.indicator}><View style={[ui.checkStroke,{borderColor:color}]}/></View>;
}
export function Action({label,onPress,theme,primary=false,variant='secondary',disabled=false,busy=false,selected,hint,role='button',style}:ActionProps){
 const {fontScale}=useWindowDimensions(),[focused,setFocused]=useState(false);
 const reduced=useReducedMotion(),scale=useRef(new Animated.Value(1)).current,{play}=useFeedback();
 const press=(toValue:number)=>{scale.stopAnimation();if(reduced){scale.setValue(1);return;}Animated.timing(scale,{toValue,duration:toValue===1?motion.pressOut:motion.pressIn,useNativeDriver:true}).start();};
 const foreground=variant==='danger'?theme.danger:primary?theme.onAccent:theme.accent;
 return <Animated.View style={[{transform:[{scale}]},style]}><Pressable accessibilityRole={role} accessibilityLabel={label} accessibilityHint={hint}
  accessibilityState={{disabled:disabled||busy,busy,...(selected===undefined?{}:{selected})}} disabled={disabled||busy} onPress={()=>{play();onPress();}} onPressIn={()=>press(motion.pressScale)} onPressOut={()=>press(1)} onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)}
  style={({pressed})=>[ui.action,{paddingHorizontal:fontScale>=1.5?layout.space.sm:layout.space.md,backgroundColor:variant==='danger'?theme.dangerSurface:primary?theme.accent:pressed||selected?theme.selection:'transparent',
   borderColor:focused?theme.text:variant==='danger'?theme.danger:primary||selected?theme.accent:variant==='quiet'?'transparent':theme.line,opacity:disabled&&!busy?motion.disabledOpacity:1}]}>
  <Text style={[ui.actionText,{color:foreground,textAlign:selected===undefined?'center':'left'}]}>{label}</Text>
  {busy?<ActivityIndicator accessible={false} color={foreground}/>:selected?<CheckMark color={foreground}/>:null}
 </Pressable></Animated.View>;
}
export function Choice({label,onPress,theme,disabled=false,busy=false,selected=false,hint,style}:Omit<ActionProps,'primary'|'variant'|'role'>){
 const [focused,setFocused]=useState(false),{play}=useFeedback();
 return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityHint={hint} accessibilityState={{selected,disabled:disabled||busy,busy}} disabled={disabled||busy} onPress={()=>{play();onPress();}} onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)}
  style={({pressed})=>[ui.choice,{backgroundColor:pressed||selected?theme.selection:theme.card,borderColor:focused?theme.text:selected?theme.accent:theme.controlLine,opacity:disabled&&!busy?motion.disabledOpacity:1},style]}>
  <Text style={[ui.actionText,{color:theme.text}]}>{label}</Text>
  {busy?<ActivityIndicator accessible={false} color={theme.accent}/>:<View accessible={false} style={[ui.choiceIndicator,{borderColor:selected?theme.accent:theme.controlLine,backgroundColor:selected?theme.accent:'transparent'}]}>{selected&&<CheckMark color={theme.onAccent}/>}</View>}
 </Pressable>;
}
export function NavigationRow({label,children,onPress,theme,disabled=false}:{label:string;children?:ReactNode;onPress:()=>void;theme:Theme;disabled?:boolean}){
 const {play}=useFeedback(),[focused,setFocused]=useState(false);
 return <Pressable accessibilityRole="button" accessibilityState={{disabled}} disabled={disabled} onPress={()=>{play();onPress();}} onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)} style={({pressed})=>[ui.navigationRow,{backgroundColor:pressed?theme.selection:'transparent',borderColor:focused?theme.accent:theme.line,opacity:disabled?motion.disabledOpacity:1}]}>
  <View style={ui.navigationContent}><Text style={[typography.button,{color:theme.text}]}>{label}</Text>{children}</View><View accessible={false} style={[ui.chevron,{borderColor:theme.muted}]}/>
 </Pressable>;
}
export function Copy({children,theme,kind='body',live=false}:{children:ReactNode;theme:Theme;kind?:'body'|'muted'|'title'|'hero'|'question'|'caption';live?:boolean}){
 return <Text accessibilityRole={kind==='title'||kind==='hero'||kind==='question'?'header':undefined} accessibilityLiveRegion={live?'polite':undefined}
  style={[kind==='hero'?ui.hero:kind==='question'?typography.question:kind==='title'?ui.title:kind==='caption'?typography.caption:ui.copy,{color:kind==='muted'||kind==='caption'?theme.muted:theme.text}]}>{children}</Text>;
}
export function Card({children,theme,variant='group'}:{children:ReactNode;theme:Theme;variant?:'group'|'task'}){
 return <View style={[ui.card,variant==='task'&&ui.taskCard,{backgroundColor:theme.card}]}>{children}</View>;
}
export function StatusBanner({children,theme,tone='info'}:{children:ReactNode;theme:Theme;tone?:'info'|'success'|'warning'|'danger'}){
 const color=tone==='info'?theme.accent:theme[tone],backgroundColor=tone==='info'?theme.selection:theme[`${tone}Surface`];
 return <View accessibilityLiveRegion={tone==='danger'?'assertive':'polite'} style={[ui.status,{backgroundColor}]}><Text style={[typography.body,{color}]}>{children}</Text></View>;
}
export function ProgressIndicator({value,total,theme}:{value:number;total:number;theme:Theme}){
 return <View accessible accessibilityRole="progressbar" accessibilityLabel="Question progress" accessibilityValue={{min:0,max:total,now:value,text:`Question ${value} of ${total}`}} style={ui.smallStack}>
  <Text style={[typography.caption,{color:theme.muted}]}>{value} of {total}</Text><View accessible={false} style={ui.progressTrack}>{Array.from({length:total},(_,index)=><View key={index} style={[ui.progressSegment,{backgroundColor:index<value?theme.accent:theme.line}]}/>)}</View>
 </View>;
}
export function LoadingCard({label,theme}:{label:string;theme:Theme}){
 return <Card theme={theme}><View accessibilityState={{busy:true}}><Copy theme={theme} live>{label}</Copy></View><View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={ui.stack}>
  {[100,80,60].map(width=><View key={width} style={{height:layout.space.md,width:`${width}%`,borderRadius:layout.radius.small,backgroundColor:theme.selection}}/>)}
 </View></Card>;
}
export function ActionMenu({visible,title,theme,onClose,onShown,children,footer}:{visible:boolean;title:string;theme:Theme;onClose:()=>void;onShown?:()=>void;children:ReactNode;footer?:ReactNode}){
 const reduced=useReducedMotion(),insets=useSafeAreaInsets(),{height}=useWindowDimensions();
 return <Modal transparent visible={visible} animationType={reduced?'none':'slide'} onRequestClose={onClose} onShow={()=>{AccessibilityInfo.announceForAccessibility(title);onShown?.();}}><KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':'height'} style={[ui.menuOverlay,{backgroundColor:theme.scrim,paddingTop:insets.top+layout.space.lg}]}><Pressable accessibilityRole="button" accessibilityLabel={`Close ${title}`} onPress={onClose} style={StyleSheet.absoluteFill}/><SafeAreaView edges={['bottom','left','right']} accessibilityViewIsModal style={[ui.menuSheet,{maxHeight:height-insets.top-layout.space.lg,backgroundColor:theme.card}]}><View style={ui.row}><View style={ui.navigationContent}><Copy theme={theme} kind="title">{title}</Copy></View><Action label="Close" variant="quiet" theme={theme} onPress={onClose}/></View><ScrollView style={{flexShrink:1}} keyboardShouldPersistTaps="handled" contentContainerStyle={ui.stack}>{children}</ScrollView>{footer?<View style={[ui.sheetFooter,{borderColor:theme.line}]}>{footer}</View>:null}</SafeAreaView></KeyboardAvoidingView></Modal>;
}
export const ui=StyleSheet.create({
 stack:{gap:layout.space.md},smallStack:{gap:layout.space.sm},row:{flexDirection:'row',flexWrap:'wrap',gap:layout.space.sm,alignItems:'center'},
 action:{minHeight:layout.target,minWidth:layout.target,borderWidth:1,borderRadius:layout.radius.small,paddingHorizontal:layout.space.md,paddingVertical:layout.space.sm,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:layout.space.sm},
 actionText:{...typography.button,flexShrink:1},indicator:{width:layout.icon,height:layout.icon,alignItems:'center',justifyContent:'center'},checkStroke:{width:7,height:12,borderRightWidth:2,borderBottomWidth:2,transform:[{rotate:'45deg'},{translateY:-2}]},
 choice:{minHeight:layout.choiceHeight,borderWidth:1,borderRadius:layout.radius.control,padding:layout.space.md,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:layout.space.md},choiceIndicator:{width:layout.icon,height:layout.icon,borderWidth:1,borderRadius:layout.radius.pill,alignItems:'center',justifyContent:'center'},
 navigationRow:{minHeight:layout.choiceHeight,paddingVertical:layout.space.md,paddingHorizontal:layout.space.sm,borderBottomWidth:1,flexDirection:'row',alignItems:'center',gap:layout.space.md},navigationContent:{flex:1,gap:layout.space.xs,justifyContent:'center'},chevron:{width:8,height:8,borderTopWidth:2,borderRightWidth:2,transform:[{rotate:'45deg'}],marginRight:layout.space.xs},
 copy:typography.body,title:typography.title,hero:typography.hero,
 card:{padding:layout.space.md,borderRadius:layout.radius.control,gap:layout.space.md},taskCard:{padding:layout.space.lg,borderRadius:layout.radius.card,boxShadow:elevation.task},
 status:{padding:layout.space.md,borderRadius:layout.radius.small},progressTrack:{flexDirection:'row',gap:layout.space.xs},progressSegment:{height:layout.space.xs,flex:1,borderRadius:layout.radius.pill},
 input:{...typography.body,borderWidth:1,borderRadius:layout.radius.small,padding:layout.space.md,minHeight:layout.target,textAlignVertical:'top'},
 menuOverlay:{flex:1,justifyContent:'flex-end',alignItems:'center'},menuSheet:{flexShrink:1,width:'100%',maxWidth:layout.maxWidth,borderTopLeftRadius:layout.radius.card,borderTopRightRadius:layout.radius.card,padding:layout.space.md,gap:layout.space.md,boxShadow:elevation.sheet},sheetFooter:{borderTopWidth:1,paddingTop:layout.space.md,gap:layout.space.sm},
});
