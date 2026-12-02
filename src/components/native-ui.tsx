import {useEffect,useRef,useState,type ReactNode} from 'react';
import {AccessibilityInfo,ActivityIndicator,Animated,Easing,Image,KeyboardAvoidingView,Modal,Platform,Pressable,ScrollView,StyleSheet,Text,View,useWindowDimensions,type DimensionValue,type StyleProp,type ViewStyle} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import {SafeAreaView,useSafeAreaInsets} from 'react-native-safe-area-context';
import {elevation,easeStandard,layout,motion,typography,type Theme} from '../theme';
import {useReducedMotion} from './motion';
import {useFeedback} from '../feedback';
import {t,useLocale} from '../i18n';

type ActionProps={label:string;onPress:()=>void;theme:Theme;primary?:boolean;variant?:'secondary'|'quiet'|'danger';disabled?:boolean;busy?:boolean;selected?:boolean;check?:boolean;hint?:string;role?:'button'|'tab';icon?:keyof typeof Ionicons.glyphMap;style?:StyleProp<ViewStyle>};
export function CheckMark({color}:{color:string}){
 return <View accessible={false} style={ui.indicator}><View style={[ui.checkStroke,{borderColor:color}]}/></View>;
}
export function Action({label,onPress,theme,primary=false,variant='secondary',disabled=false,busy=false,selected,check,hint,role='button',icon,style}:ActionProps){
 const {fontScale,width}=useWindowDimensions(),[focused,setFocused]=useState(false);
 const reduced=useReducedMotion(),scale=useRef(new Animated.Value(1)).current,{play}=useFeedback();
 const press=(toValue:number)=>{scale.stopAnimation();if(reduced){scale.setValue(1);return;}Animated.timing(scale,{toValue,duration:toValue===1?motion.pressOut:motion.pressIn,useNativeDriver:true}).start();};
 const foreground=variant==='danger'?theme.danger:primary?theme.onAccent:theme.accent;
 return <Animated.View style={[{transform:[{scale}]},style]}><Pressable accessibilityRole={role} accessibilityLabel={label} accessibilityHint={hint}
  accessibilityState={{disabled:disabled||busy,busy,...(selected===undefined?{}:{selected})}} disabled={disabled||busy} onPress={()=>{play();onPress();}} onPressIn={()=>press(motion.pressScale)} onPressOut={()=>press(1)} onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)}
  style={({pressed})=>[ui.action,{paddingHorizontal:fontScale>=1.5?layout.space.sm:width<380?layout.space.sm+4:layout.space.md,backgroundColor:variant==='danger'?theme.dangerSurface:primary?theme.accent:pressed||selected?theme.selection:variant==='quiet'?'transparent':theme.card,
   borderColor:focused?theme.text:variant==='danger'?theme.danger:primary||selected?theme.accent:variant==='quiet'?'transparent':theme.controlLine,opacity:disabled&&!busy?motion.disabledOpacity:1}]}>
  {icon?<Ionicons accessible={false} name={icon} size={18} color={foreground}/>:null}
  <Text style={[ui.actionText,{color:foreground,textAlign:selected===undefined?'center':'left',opacity:busy?0:1}]}>{label}</Text>
  {selected===undefined?null:<View accessible={false} style={ui.actionSlot}>{!busy&&(check??selected)?<CheckMark color={foreground}/>:null}</View>}
  {busy?<View pointerEvents="none" style={ui.actionBusy}><ActivityIndicator accessible={false} size="small" color={foreground}/></View>:null}
 </Pressable></Animated.View>;
}
export function Choice({label,onPress,theme,disabled=false,busy=false,selected=false,hint,style,dimmed=false,position,total,multi=false}:Omit<ActionProps,'primary'|'variant'|'role'>&{dimmed?:boolean;position?:number;total?:number;multi?:boolean}){
 useLocale();
 const [focused,setFocused]=useState(false),{play}=useFeedback();
 const reduced=useReducedMotion(),pressScale=useRef(new Animated.Value(1)).current;
 const sel=useRef(new Animated.Value(selected?1:0)).current,check=useRef(new Animated.Value(selected?1:0)).current,dim=useRef(new Animated.Value(dimmed?1:0)).current;
 useEffect(()=>{
  sel.stopAnimation();check.stopAnimation();
  if(reduced){sel.setValue(selected?1:0);check.setValue(selected?1:0);return;}
  Animated.timing(sel,{toValue:selected?1:0,duration:motion.selection,easing:Easing.bezier(...easeStandard),useNativeDriver:false}).start();
  Animated.timing(check,{toValue:selected?1:0,duration:180,easing:Easing.bezier(...easeStandard),useNativeDriver:true}).start();
 },[selected,reduced,sel,check]);
 useEffect(()=>{dim.stopAnimation();if(reduced){dim.setValue(dimmed?1:0);return;}Animated.timing(dim,{toValue:dimmed?1:0,duration:motion.selection,easing:Easing.bezier(...easeStandard),useNativeDriver:true}).start();},[dimmed,reduced,dim]);
 const press=(toValue:number)=>{pressScale.stopAnimation();if(reduced){pressScale.setValue(1);return;}Animated.timing(pressScale,{toValue,duration:toValue===1?motion.pressOut:motion.pressIn,useNativeDriver:true}).start();};
 const spoken=position&&total?t(selected?'ui.optionSelected':'ui.option',{label,position,total}):label;
 return <Animated.View accessible={false} style={{opacity:dim.interpolate({inputRange:[0,1],outputRange:[1,0.72]}),transform:[{scale:pressScale}]}}>
  <Pressable accessibilityRole={multi?'checkbox':'radio'} accessibilityLabel={spoken} accessibilityHint={hint} accessibilityState={multi?{checked:selected,disabled:disabled||busy,busy}:{checked:selected,disabled:disabled||busy,busy}} disabled={disabled||busy} onPress={()=>{play();onPress();}} onPressIn={()=>press(0.98)} onPressOut={()=>press(1)} onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)}
   style={({pressed})=>[ui.choice,{backgroundColor:pressed?theme.selection:theme.card,borderColor:focused?theme.text:theme.controlLine,opacity:disabled&&!busy?motion.disabledOpacity:1},style]}>
   <Animated.View accessible={false} pointerEvents="none" style={[ui.choiceTint,{backgroundColor:theme.selection,opacity:sel}]}/>
   <Animated.View accessible={false} pointerEvents="none" style={[ui.choiceRing,{borderColor:sel.interpolate({inputRange:[0,1],outputRange:[focused?theme.text:theme.controlLine,theme.accent]})}]}/>
   <Text style={[ui.actionText,{color:theme.text}]}>{label}</Text>
   {busy?<ActivityIndicator accessible={false} color={theme.accent}/>:<Animated.View accessible={false} style={[ui.choiceIndicator,multi&&ui.choiceIndicatorSquare,{borderColor:sel.interpolate({inputRange:[0,1],outputRange:[theme.controlLine,theme.accent]}),backgroundColor:sel.interpolate({inputRange:[0,1],outputRange:['rgba(0,0,0,0)',theme.accent]})}]}>
    <Animated.View style={{opacity:check,transform:[{scale:check.interpolate({inputRange:[0,1],outputRange:[0.4,1]})}]}}>{selected?<CheckMark color={theme.onAccent}/>:null}</Animated.View>
   </Animated.View>}
  </Pressable>
 </Animated.View>;
}
/** Small category chip: icon plus label in a readable ink, never gray-on-gray. */
export function TagChip({icon,label,theme}:{icon:keyof typeof Ionicons.glyphMap;label:string;theme:Theme}){
 return <View accessible={false} style={[ui.chip,{backgroundColor:theme.highlightSurface}]}>
  <Ionicons name={icon} size={14} color={theme.accent}/>
  <Text style={[typography.caption,{color:theme.text,fontWeight:'600'}]}>{label}</Text>
 </View>;
}
/** Transient confirmation with one action; leaves on its own after four seconds. */
export function Snackbar({text,actionLabel,onAction,theme,onDone,style}:{text:string;actionLabel?:string;onAction?:()=>void;theme:Theme;onDone:()=>void;style?:StyleProp<ViewStyle>}){
 const reduced=useReducedMotion(),rise=useRef(new Animated.Value(0)).current,done=useRef(onDone);
 done.current=onDone;
 useEffect(()=>{
  if(reduced)rise.setValue(1);else Animated.timing(rise,{toValue:1,duration:motion.enter,easing:Easing.bezier(...easeStandard),useNativeDriver:true}).start();
  const timer=setTimeout(()=>done.current(),4000);
  return()=>clearTimeout(timer);
 },[rise,reduced]);
 return <Animated.View style={[ui.snackbar,{backgroundColor:theme.text,opacity:rise,transform:[{translateY:rise.interpolate({inputRange:[0,1],outputRange:[16,0]})}]},style]}>
  <Text style={[typography.caption,{color:theme.surface,flexShrink:1}]}>{text}</Text>
  {actionLabel?<Pressable accessibilityRole="button" accessibilityLabel={actionLabel} onPress={onAction} style={({pressed})=>[ui.snackbarAction,{opacity:pressed?0.7:1}]}><Text style={[typography.button,{color:theme.surface}]}>{actionLabel}</Text></Pressable>:null}
 </Animated.View>;
}
export function NavigationRow({label,children,onPress,theme,disabled=false}:{label:string;children?:ReactNode;onPress:()=>void;theme:Theme;disabled?:boolean}){
 const {play}=useFeedback(),[focused,setFocused]=useState(false);
 return <Pressable accessibilityRole="button" accessibilityState={{disabled}} disabled={disabled} onPress={()=>{play();onPress();}} onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)} style={({pressed})=>[ui.navigationRow,{backgroundColor:pressed?theme.selection:'transparent',borderColor:focused?theme.accent:theme.line,opacity:disabled?motion.disabledOpacity:1}]}>
  <View style={ui.navigationContent}><Text style={[typography.button,{color:theme.text}]}>{label}</Text>{children}</View><View accessible={false} style={[ui.chevron,{borderColor:theme.muted}]}/>
 </Pressable>;
}
export type StatusTone='pending'|'due'|'done'|'skipped'|'error';
export type TopBarAction={icon:keyof typeof Ionicons.glyphMap;label:string;onPress:()=>void;disabled?:boolean;active?:boolean};
export function IconButton({icon,label,theme,onPress,disabled=false,active=false}:{icon:keyof typeof Ionicons.glyphMap;label:string;theme:Theme;onPress:()=>void;disabled?:boolean;active?:boolean}){
 const {play}=useFeedback(),[focused,setFocused]=useState(false);
 return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{disabled,selected:active}} disabled={disabled} hitSlop={8} onPress={()=>{play();onPress();}} onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)}
  style={({pressed})=>[ui.iconButton,{backgroundColor:pressed||active?theme.selection:'transparent',borderColor:focused?theme.text:'transparent',opacity:disabled?motion.disabledOpacity:1}]}>
  <Ionicons accessible={false} name={icon} size={22} color={disabled?theme.muted:active?theme.accent:theme.text}/></Pressable>;
}
/** The one bar above every screen: back arrow or brand mark, page title, icon actions. */
export function TopBar({theme,title,subtitle,onBack,actions}:{theme:Theme;title?:string;subtitle?:string;onBack?:()=>void;actions?:readonly TopBarAction[]}){
 useLocale();
 return <View style={[ui.topBar,{backgroundColor:theme.surface}]}>
  {onBack?<IconButton icon="arrow-back" label={t('act.back')} theme={theme} onPress={onBack}/>:<Image accessible={false} source={require('../../assets/mark.png')} style={ui.brandMark}/>}
  <View style={ui.topBarText}>{title?<Text accessibilityRole="header" numberOfLines={1} style={[typography.title,{color:theme.text}]}>{title}</Text>:<Text accessibilityRole="header" numberOfLines={1} style={[typography.brand,{color:theme.text}]}>Nudge</Text>}
   {subtitle?<Text numberOfLines={1} style={[typography.caption,{color:theme.muted}]}>{subtitle}</Text>:null}</View>
  {actions?.map(action=><IconButton key={action.label} icon={action.icon} label={action.label} theme={theme} disabled={action.disabled} active={action.active} onPress={action.onPress}/>)}
 </View>;
}
export function StatusDot({tone,theme,size=8}:{tone:StatusTone;theme:Theme;size?:number}){
 return <View accessible={false} style={{width:size,height:size,borderRadius:size/2,backgroundColor:theme.status[tone].dot}}/>;
}
/** Status is always the tone's dot plus a short word, never color alone. */
export function StatusPill({tone,theme,children}:{tone:StatusTone;theme:Theme;children:ReactNode}){
 const color=theme.status[tone];
 return <View accessible={false} style={[ui.statusPill,{backgroundColor:color.surface}]}><StatusDot tone={tone} theme={theme} size={7}/><Text style={[typography.tab,{fontWeight:'600',color:color.text}]}>{children}</Text></View>;
}
function ToggleTrack({value,theme}:{value:boolean;theme:Theme}){
 const reduced=useReducedMotion(),position=useRef(new Animated.Value(value?1:0)).current;
 useEffect(()=>{position.stopAnimation();if(reduced){position.setValue(value?1:0);return;}Animated.timing(position,{toValue:value?1:0,duration:motion.selection,useNativeDriver:false}).start();},[value,reduced,position]);
 return <Animated.View accessible={false} pointerEvents="none" style={[ui.toggleTrack,{backgroundColor:position.interpolate({inputRange:[0,1],outputRange:[theme.line,theme.accent]}),borderColor:position.interpolate({inputRange:[0,1],outputRange:[theme.controlLine,theme.accent]})}]}>
  <Animated.View style={[ui.toggleKnob,{backgroundColor:theme.card,borderColor:position.interpolate({inputRange:[0,1],outputRange:[theme.controlLine,theme.accent]}),transform:[{translateX:position.interpolate({inputRange:[0,1],outputRange:[0,20]})}]}]}>
   {value?<Ionicons name="checkmark" size={12} color={theme.accent}/>:null}
  </Animated.View>
 </Animated.View>;
}
export function Toggle({value,onChange,theme,disabled=false}:{value:boolean;onChange:(value:boolean)=>void;theme:Theme;disabled?:boolean}){
 return <Pressable accessibilityRole="switch" accessibilityState={{checked:value,disabled}} disabled={disabled} hitSlop={10} onPress={()=>onChange(!value)} style={disabled?{opacity:motion.disabledOpacity}:undefined}><ToggleTrack theme={theme} value={value}/></Pressable>;
}
type ListRowProps={label:string;theme:Theme;icon?:keyof typeof Ionicons.glyphMap;description?:string;onPress?:()=>void;disabled?:boolean;divider?:boolean;value?:string;status?:{tone:StatusTone;text:string};toggle?:{value:boolean;onChange:(value:boolean)=>void};hint?:string;tone?:'default'|'danger';dot?:StatusTone};
/** One row for You and Account: icon circle, title, optional description, and one trailing affordance. */
export function ListRow({label,theme,icon,description,onPress,disabled=false,divider=false,value,status,toggle,hint,tone='default',dot}:ListRowProps){
 const labelColor=tone==='danger'?theme.danger:theme.text;
 const base=[ui.listRow,divider&&{borderBottomWidth:1,borderColor:theme.line},disabled&&{opacity:motion.disabledOpacity}];
 const body=<>
  {icon?<View accessible={false} style={[ui.rowIcon,{backgroundColor:theme.highlightSurface}]}><Ionicons name={icon} size={20} color={tone==='danger'?theme.danger:theme.accent}/></View>:null}
  <View style={ui.rowContent}><Text style={[typography.button,{color:labelColor}]}>{label}</Text>{description?<Text style={[typography.caption,{color:theme.muted}]}>{description}</Text>:null}</View>
  {dot?<StatusDot tone={dot} theme={theme} size={8}/>:null}
  {value?<Text style={[typography.caption,{color:theme.muted}]}>{value}</Text>:null}
  {status?<StatusPill tone={status.tone} theme={theme}>{status.text}</StatusPill>:null}
  {toggle?<ToggleTrack theme={theme} value={toggle.value}/>:onPress?<Ionicons accessible={false} name="chevron-forward" size={18} color={tone==='danger'?theme.danger:theme.muted}/>:null}
 </>;
 if(toggle)return <Pressable accessibilityRole="switch" accessibilityLabel={label} accessibilityHint={hint} accessibilityState={{checked:toggle.value,disabled}} disabled={disabled} onPress={()=>toggle.onChange(!toggle.value)} style={({pressed})=>[base,pressed&&{backgroundColor:theme.selection}]}>{body}</Pressable>;
 if(!onPress)return <View style={base}>{body}</View>;
 return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityHint={hint} accessibilityState={{disabled}} disabled={disabled} onPress={onPress} style={({pressed})=>[base,pressed&&{backgroundColor:theme.selection}]}>{body}</Pressable>;
}
const shimmerClock=new Animated.Value(0);
let shimmerUsers=0,shimmerLoop:Animated.CompositeAnimation|null=null;
/** One clock drives every skeleton so all bars pulse together. */
function useShimmerOpacity(){
 const reduced=useReducedMotion();
 useEffect(()=>{
  if(reduced)return;
  shimmerUsers+=1;
  if(!shimmerLoop){
   shimmerClock.setValue(0);
   shimmerLoop=Animated.loop(Animated.sequence([
    Animated.timing(shimmerClock,{toValue:1,duration:motion.shimmer/2,easing:Easing.inOut(Easing.quad),useNativeDriver:true}),
    Animated.timing(shimmerClock,{toValue:0,duration:motion.shimmer/2,easing:Easing.inOut(Easing.quad),useNativeDriver:true}),
   ]));shimmerLoop.start();
  }
  return()=>{shimmerUsers-=1;if(shimmerUsers<=0&&shimmerLoop){shimmerLoop.stop();shimmerLoop=null;}};
 },[reduced]);
 return reduced?1:shimmerClock.interpolate({inputRange:[0,1],outputRange:[0.45,1]});
}
export function SkeletonBar({theme,width='100%',height=16,radius=layout.radius.small,style}:{theme:Theme;width?:DimensionValue;height?:number;radius?:number;style?:StyleProp<ViewStyle>}){
 const opacity=useShimmerOpacity();
 return <Animated.View accessible={false} style={[{width,height,borderRadius:radius,backgroundColor:theme.selection,opacity},style]}/>;
}
export function SkeletonCircle({theme,size=40,style}:{theme:Theme;size?:number;style?:StyleProp<ViewStyle>}){
 const opacity=useShimmerOpacity();
 return <Animated.View accessible={false} style={[{width:size,height:size,borderRadius:size/2,backgroundColor:theme.selection,opacity},style]}/>;
}
export function SkeletonCard({theme,children,style}:{theme:Theme;children:ReactNode;style?:StyleProp<ViewStyle>}){
 return <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[ui.card,{backgroundColor:theme.card},style]}>{children}</View>;
}
export function Copy({children,theme,kind='body',live=false}:{children:ReactNode;theme:Theme;kind?:'body'|'muted'|'title'|'hero'|'question'|'caption';live?:boolean}){
 return <Text accessibilityRole={kind==='title'||kind==='hero'||kind==='question'?'header':undefined} accessibilityLiveRegion={live?'polite':undefined}
  style={[kind==='hero'?ui.hero:kind==='question'?typography.question:kind==='title'?ui.title:kind==='caption'?typography.caption:ui.copy,{color:kind==='muted'||kind==='caption'?theme.muted:theme.text}]}>{children}</Text>;
}
export function Card({children,theme,variant='group',style}:{children:ReactNode;theme:Theme;variant?:'group'|'task';style?:StyleProp<ViewStyle>}){
 return <View style={[ui.card,variant==='task'&&ui.taskCard,{backgroundColor:theme.card},style]}>{children}</View>;
}
export function StatusBanner({children,theme,tone='info'}:{children:ReactNode;theme:Theme;tone?:'info'|'success'|'warning'|'danger'}){
 const color=tone==='info'?theme.accent:theme[tone],backgroundColor=tone==='info'?theme.selection:theme[`${tone}Surface`];
 return <View accessibilityLiveRegion={tone==='danger'?'assertive':'polite'} style={[ui.status,{backgroundColor}]}><Text style={[typography.body,{color}]}>{children}</Text></View>;
}
export function ProgressIndicator({value,total,theme}:{value:number;total:number;theme:Theme}){
 useLocale();
 return <View accessible accessibilityRole="progressbar" accessibilityLabel={t('progress.label',{value,total})} accessibilityValue={{min:0,max:total,now:value,text:t('progress.label',{value,total})}} style={ui.smallStack}>
  <Text style={[typography.caption,{color:theme.muted}]}>{t('progress.of',{value,total})}</Text><View accessible={false} style={ui.progressTrack}>{Array.from({length:total},(_,index)=><View key={index} style={[ui.progressSegment,{backgroundColor:index<value?theme.accent:theme.line}]}/>)}</View>
 </View>;
}
export function ActionMenu({visible,title,theme,onClose,onShown,children,footer,dismissible=true}:{visible:boolean;title:string;theme:Theme;onClose:()=>void;onShown?:()=>void;children:ReactNode;footer?:ReactNode;dismissible?:boolean}){
 useLocale();
 const reduced=useReducedMotion(),insets=useSafeAreaInsets(),{height}=useWindowDimensions();
 return <Modal transparent visible={visible} animationType={reduced?'none':'slide'} onRequestClose={dismissible?onClose:()=>{}} onShow={()=>{AccessibilityInfo.announceForAccessibility(title);onShown?.();}}><KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':'height'} style={[ui.menuOverlay,{backgroundColor:theme.scrim,paddingTop:insets.top+layout.space.lg}]}>{dismissible&&<Pressable accessibilityRole="button" accessibilityLabel={t('ui.closeTitle',{title})} onPress={onClose} style={StyleSheet.absoluteFill}/>}<SafeAreaView edges={['bottom','left','right']} accessibilityViewIsModal style={[ui.menuSheet,{maxHeight:height-insets.top-layout.space.lg,backgroundColor:theme.card}]}><View style={ui.row}><View style={ui.navigationContent}><Copy theme={theme} kind="title">{title}</Copy></View>{dismissible&&<Action label={t('common.close')} variant="quiet" theme={theme} onPress={onClose}/>}</View><ScrollView style={{flexShrink:1}} keyboardShouldPersistTaps="handled" contentContainerStyle={ui.stack}>{children}</ScrollView>{footer?<View style={[ui.sheetFooter,{borderColor:theme.line}]}>{footer}</View>:null}</SafeAreaView></KeyboardAvoidingView></Modal>;
}
export const ui=StyleSheet.create({
 stack:{gap:layout.space.md},smallStack:{gap:layout.space.sm},row:{flexDirection:'row',flexWrap:'wrap',gap:layout.space.sm,alignItems:'center'},
 action:{minHeight:layout.target,minWidth:layout.target,borderWidth:1,borderRadius:layout.radius.small,paddingHorizontal:layout.space.md,paddingVertical:layout.space.sm,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:layout.space.sm},
 actionText:{...typography.button,flexShrink:1,flexGrow:1},indicator:{width:layout.icon,height:layout.icon,alignItems:'center',justifyContent:'center'},checkStroke:{width:7,height:12,borderRightWidth:2,borderBottomWidth:2,transform:[{rotate:'45deg'},{translateY:-2}]},
 choice:{minHeight:layout.choiceHeight,borderWidth:1,borderRadius:layout.radius.control,padding:layout.space.md,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:layout.space.md},choiceIndicator:{width:layout.icon,height:layout.icon,borderWidth:1,borderRadius:layout.radius.pill,alignItems:'center',justifyContent:'center'},choiceIndicatorSquare:{borderRadius:6},
 choiceTint:{position:'absolute',top:0,left:0,right:0,bottom:0,borderRadius:layout.radius.control},choiceRing:{position:'absolute',top:-1,left:-1,right:-1,bottom:-1,borderWidth:1,borderRadius:layout.radius.control},
 chip:{flexDirection:'row',alignItems:'center',gap:layout.space.xs,paddingHorizontal:layout.space.sm,paddingVertical:2,borderRadius:layout.radius.pill,alignSelf:'flex-start'},
 snackbar:{position:'absolute',left:layout.gutter,right:layout.gutter,bottom:layout.space.md,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:layout.space.md,paddingHorizontal:layout.space.md,paddingVertical:layout.space.sm,borderRadius:layout.radius.control},
 snackbarAction:{minHeight:layout.target,justifyContent:'center',paddingHorizontal:layout.space.sm},
 navigationRow:{minHeight:layout.choiceHeight,paddingVertical:layout.space.md,paddingHorizontal:layout.space.sm,borderBottomWidth:1,flexDirection:'row',alignItems:'center',gap:layout.space.md},navigationContent:{flex:1,gap:layout.space.xs,justifyContent:'center'},chevron:{width:8,height:8,borderTopWidth:2,borderRightWidth:2,transform:[{rotate:'45deg'}],marginRight:layout.space.xs},
 actionSlot:{width:layout.icon,height:layout.icon,alignItems:'center',justifyContent:'center'},actionBusy:{position:'absolute',top:0,left:0,right:0,bottom:0,alignItems:'center',justifyContent:'center'},
 listRow:{minHeight:56,paddingVertical:layout.space.sm,flexDirection:'row',alignItems:'center',gap:layout.space.md},rowIcon:{width:36,height:36,borderRadius:18,alignItems:'center',justifyContent:'center'},rowContent:{flex:1,gap:2},
 topBar:{minHeight:layout.topBar,flexDirection:'row',alignItems:'center',gap:layout.space.xs,paddingHorizontal:layout.gutter},topBarText:{flex:1,justifyContent:'center',paddingHorizontal:layout.space.xs},brandMark:{width:layout.icon,height:layout.icon},
 iconButton:{width:40,height:40,borderRadius:layout.radius.pill,borderWidth:1,alignItems:'center',justifyContent:'center'},
 statusPill:{flexDirection:'row',alignItems:'center',gap:6,paddingHorizontal:layout.space.sm,paddingVertical:2,borderRadius:layout.radius.pill},
 toggleTrack:{width:48,height:28,borderRadius:14,borderWidth:1,padding:2,justifyContent:'center'},toggleKnob:{width:22,height:22,borderRadius:11,borderWidth:1,alignItems:'center',justifyContent:'center'},
 copy:typography.body,title:typography.title,hero:typography.hero,
 card:{padding:layout.space.md,borderRadius:layout.radius.control,gap:layout.space.md},taskCard:{padding:layout.space.lg,borderRadius:layout.radius.card,boxShadow:elevation.task},
 status:{padding:layout.space.md,borderRadius:layout.radius.small},progressTrack:{flexDirection:'row',gap:layout.space.xs},progressSegment:{height:layout.space.xs,flex:1,borderRadius:layout.radius.pill},
 input:{...typography.body,borderWidth:1,borderRadius:layout.radius.small,padding:layout.space.md,minHeight:layout.target,textAlignVertical:'top'},
 menuOverlay:{flex:1,justifyContent:'flex-end',alignItems:'center'},menuSheet:{flexShrink:1,width:'100%',maxWidth:layout.maxWidth,borderTopLeftRadius:layout.radius.card,borderTopRightRadius:layout.radius.card,padding:layout.space.md,gap:layout.space.md,boxShadow:elevation.sheet},sheetFooter:{borderTopWidth:1,paddingTop:layout.space.md,gap:layout.space.sm},
 // One scaffold for every screen: gutter + rhythm, centered column, grouped rows, pinned footer.
 pageScroll:{flexGrow:1,paddingHorizontal:layout.gutter,paddingTop:layout.space.sm,paddingBottom:layout.space.md},
 pageContent:{width:'100%',maxWidth:layout.maxWidth,alignSelf:'center',gap:layout.space.md},
 rowCard:{paddingVertical:4,gap:0},formCard:{gap:12},
 pageFooter:{borderTopWidth:1,paddingHorizontal:layout.gutter,paddingVertical:layout.space.sm},
 pageFooterContent:{width:'100%',maxWidth:layout.maxWidth,alignSelf:'center'},
 pageFooterRow:{width:'100%',maxWidth:layout.maxWidth,alignSelf:'center',flexDirection:'row',gap:layout.space.sm},
 chipRow:{flexDirection:'row',flexWrap:'wrap',gap:6},
 filterChip:{flexDirection:"row",alignItems:"center",gap:4,minHeight:40,paddingHorizontal:12,borderRadius:layout.radius.pill,borderWidth:1},
 pickerRow:{minHeight:layout.target,flexDirection:'row',alignItems:'center',gap:layout.space.sm,paddingHorizontal:layout.space.sm,borderRadius:layout.radius.small},
});
