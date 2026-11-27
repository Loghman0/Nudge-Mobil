import {useState,type ComponentRef,type Ref} from 'react';
import {Pressable,StyleSheet,Text,TextInput,View,type KeyboardTypeOptions,type StyleProp,type TextInputProps,type ViewStyle} from 'react-native';
import {layout,typography,type Theme} from '../theme';
import {Copy,ui} from './native-ui';
import {t,useLocale} from '../i18n';

type TextFieldProps={
 label:string;value:string;onChange:(value:string)=>void;theme:Theme;
 error?:string;hint?:string;secure?:boolean;disabled?:boolean;
 keyboardType?:KeyboardTypeOptions;autoCapitalize?:'none'|'sentences'|'words'|'characters';
 autoCorrect?:boolean;maxLength?:number;placeholder?:string;
 autoComplete?:TextInputProps['autoComplete'];textContentType?:TextInputProps['textContentType'];
 returnKeyType?:TextInputProps['returnKeyType'];onSubmitEditing?:TextInputProps['onSubmitEditing'];
 onBlur?:()=>void;onFocus?:()=>void;inputRef?:Ref<ComponentRef<typeof TextInput>>;style?:StyleProp<ViewStyle>;
};
export function TextField({label,value,onChange,theme,error,hint,secure=false,disabled=false,keyboardType='default',autoCapitalize='sentences',autoCorrect=false,maxLength,placeholder,autoComplete,textContentType,returnKeyType,onSubmitEditing,onBlur,onFocus,inputRef,style}:TextFieldProps){
 useLocale();
 const [focused,setFocused]=useState(false),[revealed,setRevealed]=useState(false);
 const borderColor=error?theme.danger:focused?theme.accent:theme.controlLine;
 return <View style={[ui.smallStack,style]}>
  <Copy theme={theme} kind="caption">{label}</Copy>
  <View style={[field.row,{borderColor:disabled?theme.controlLine:borderColor,backgroundColor:disabled?theme.surface:theme.card}]}>
   <TextInput ref={inputRef} accessibilityLabel={label} accessibilityHint={hint} accessibilityState={{disabled}} editable={!disabled}
    value={value} onChangeText={onChange} secureTextEntry={secure&&!revealed} keyboardType={keyboardType} autoCapitalize={autoCapitalize} autoCorrect={autoCorrect}
    maxLength={maxLength} placeholder={placeholder} placeholderTextColor={theme.muted} selectionColor={theme.accent}
    autoComplete={autoComplete} textContentType={textContentType} returnKeyType={returnKeyType} onSubmitEditing={onSubmitEditing}
    onFocus={()=>{setFocused(true);onFocus?.();}} onBlur={()=>{setFocused(false);onBlur?.();}}
    style={[field.input,{color:theme.text}]}/>
   {secure?<Pressable accessibilityRole="button" accessibilityLabel={`${revealed?t('field.hide'):t('field.show')} ${label}`} accessibilityState={{disabled}} disabled={disabled}
    onPress={()=>setRevealed(current=>!current)} style={({pressed})=>[field.toggle,{backgroundColor:pressed?theme.selection:'transparent'}]}>
    <Text style={[typography.caption,{color:theme.accent,fontWeight:'600'}]}>{revealed?t('field.hide'):t('field.show')}</Text>
   </Pressable>:null}
  </View>
  {error?<Text accessibilityLiveRegion="polite" style={[typography.caption,{color:theme.danger}]}>{error}</Text>:hint?<Copy theme={theme} kind="caption">{hint}</Copy>:null}
 </View>;
}
const field=StyleSheet.create({
 row:{flexDirection:'row',alignItems:'center',borderWidth:1,borderRadius:layout.radius.small,minHeight:layout.target},
 input:{flex:1,...typography.body,paddingHorizontal:layout.space.md,paddingVertical:layout.space.sm,minHeight:layout.target},
 toggle:{minWidth:layout.target,minHeight:layout.target,alignItems:'center',justifyContent:'center',paddingHorizontal:layout.space.sm,borderRadius:layout.radius.small},
});