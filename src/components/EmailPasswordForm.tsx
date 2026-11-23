import {useRef,useState,type ComponentRef} from 'react';
import {StyleSheet,TextInput,View} from 'react-native';
import {layout,type Theme} from '../theme';
import {Action,Copy,StatusBanner,ui} from './native-ui';
import {TextField} from './TextField';
import {ScreenTransition} from './motion';
import {authSubmitLabel,friendlyAuthError,validateAuthFields,type AuthFieldErrors,type AuthMode} from '../auth-form';

type EmailPasswordFormProps={
 theme:Theme;busy?:boolean;signInOnly?:boolean;
 onSignIn:(email:string,password:string)=>Promise<void>;
 onSignUp:(email:string,password:string)=>Promise<{needsConfirmation:boolean}>;
};
export function EmailPasswordForm({theme,busy=false,signInOnly=false,onSignIn,onSignUp}:EmailPasswordFormProps){
 const [mode,setMode]=useState<AuthMode>('signin');
 const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[confirm,setConfirm]=useState('');
 const [errors,setErrors]=useState<AuthFieldErrors>({}),[formError,setFormError]=useState(''),[notice,setNotice]=useState('');
 const [submitting,setSubmitting]=useState(false);
 const emailRef=useRef<ComponentRef<typeof TextInput>>(null),passwordRef=useRef<ComponentRef<typeof TextInput>>(null),confirmRef=useRef<ComponentRef<typeof TextInput>>(null);
 const blocked=busy||submitting,values={email,password,confirm};
 function switchMode(next:AuthMode){
  if(blocked||next===mode)return;
  setMode(next);setErrors({});setFormError('');setNotice('');setPassword('');setConfirm('');
 }
 function change(field:'email'|'password'|'confirm',value:string){
  if(field==='email')setEmail(value);else if(field==='password')setPassword(value);else setConfirm(value);
  setErrors(current=>({...current,[field]:undefined}));setFormError('');
 }
 function blur(field:'email'|'password'|'confirm'){
  const next=validateAuthFields(mode,values);setErrors(current=>({...current,[field]:next[field]}));
 }
 async function submit(){
  if(blocked)return;
  const next=validateAuthFields(mode,values);setErrors(next);setFormError('');setNotice('');
  if(Object.keys(next).length){
   if(next.email)emailRef.current?.focus();else if(next.password)passwordRef.current?.focus();else if(next.confirm)confirmRef.current?.focus();
   return;
  }
  setSubmitting(true);
  try{
   const trimmed=email.trim();
   if(mode==='signin'){await onSignIn(trimmed,password);setPassword('');}
   else{
    const result=await onSignUp(trimmed,password);setPassword('');setConfirm('');
    if(result.needsConfirmation){setNotice('Check your inbox to confirm your email, then sign in.');setMode('signin');}
   }
  }catch(e){setFormError(e instanceof Error?e.message:friendlyAuthError(e,mode));}
  finally{setSubmitting(false);}
 }
 return <View style={ui.stack}>
  <View style={styles.divider}><View style={[styles.line,{backgroundColor:theme.line}]}/><Copy theme={theme} kind="caption">or use email</Copy><View style={[styles.line,{backgroundColor:theme.line}]}/></View>
  {!signInOnly&&<View style={ui.row} accessibilityRole="tablist">
   <View style={styles.tab}><Action role="tab" label="Sign in" theme={theme} selected={mode==='signin'} disabled={blocked} onPress={()=>switchMode('signin')}/></View>
   <View style={styles.tab}><Action role="tab" label="Create account" theme={theme} selected={mode==='signup'} disabled={blocked} onPress={()=>switchMode('signup')}/></View>
  </View>}
  <ScreenTransition identity={mode}>
   <View style={ui.stack}>
    <TextField label="Email" value={email} onChange={value=>change('email',value)} onBlur={()=>blur('email')} theme={theme} error={errors.email} disabled={blocked}
     keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="emailAddress" placeholder="you@example.com"
     returnKeyType="next" onSubmitEditing={()=>passwordRef.current?.focus()} inputRef={emailRef}/>
    <TextField key={`password-${mode}`} label="Password" value={password} onChange={value=>change('password',value)} onBlur={()=>blur('password')} theme={theme} error={errors.password}
     hint={mode==='signup'?'At least 8 characters.':undefined} secure disabled={blocked}
     autoComplete={mode==='signup'?'new-password':'password'} textContentType={mode==='signup'?'newPassword':'password'}
     placeholder={mode==='signup'?'Create a password':'Your password'} returnKeyType={mode==='signup'?'next':'done'}
     onSubmitEditing={mode==='signup'?()=>confirmRef.current?.focus():()=>void submit()} inputRef={passwordRef}/>
    {mode==='signup'&&<TextField label="Confirm password" value={confirm} onChange={value=>change('confirm',value)} onBlur={()=>blur('confirm')} theme={theme} error={errors.confirm}
     secure disabled={blocked} autoComplete="new-password" textContentType="newPassword" placeholder="Repeat your password" returnKeyType="done"
     onSubmitEditing={()=>void submit()} inputRef={confirmRef}/>}
   </View>
  </ScreenTransition>
  {formError?<StatusBanner theme={theme} tone="danger">{formError}</StatusBanner>:null}
  {notice?<StatusBanner theme={theme} tone="success">{notice}</StatusBanner>:null}
  <Action primary label={authSubmitLabel(mode)} theme={theme} busy={submitting} disabled={blocked}
   hint={mode==='signin'?'Sign in with your email and password to keep these answers.':'Create an account with your email and password to keep these answers.'}
   onPress={()=>void submit()}/>
  <Copy theme={theme} kind="caption">{signInOnly?'Use the email and password you signed up with.':mode==='signin'?'New to Nudge? Create an account above.':'We’ll email you a confirmation link before you can sign in.'}</Copy>
 </View>;
}
const styles=StyleSheet.create({
 divider:{flexDirection:'row',alignItems:'center',gap:layout.space.sm},
 line:{flex:1,height:1},
 tab:{flex:1},
});