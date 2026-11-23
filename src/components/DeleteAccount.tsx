import {useState} from 'react';
import {Pressable,StyleSheet,TextInput,View} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import {layout,typography,type Theme} from '../theme';
import {Action,Card,Copy,StatusBanner,ui} from './native-ui';

const reasons:{id:string;label:string}[]=[
 {id:'not_using',label:'I’m not using Nudge anymore'},
 {id:'not_helpful',label:'The suggestions didn’t help my decisions'},
 {id:'too_many',label:'Too many questions or notifications'},
 {id:'privacy',label:'I’m not comfortable with my data being stored'},
 {id:'confusing',label:'The app was confusing to use'},
 {id:'other',label:'Something else'},
];
/** Exit page: optional reasons (for aggregate statistics), then pause or permanent delete. */
export function DeleteAccount({theme,busy,onRecordReasons,onPause,onDelete}:{theme:Theme;busy:boolean;onRecordReasons:(reasons:string[],kind:'pause'|'delete')=>Promise<void>;onPause:()=>Promise<void>;onDelete:()=>Promise<void>}){
 const [picked,setPicked]=useState<string[]>([]);
 const [other,setOther]=useState('');
 const [confirming,setConfirming]=useState(false);
 const [keyword,setKeyword]=useState('');
 const [error,setError]=useState('');
 const [working,setWorking]=useState(false);
 const toggle=(id:string)=>setPicked(current=>current.includes(id)?current.filter(x=>x!==id):[...current,id]);
 const collect=()=>{const list=picked.filter(id=>id!=='other');if(picked.includes('other')&&other.trim())list.push(`other:${other.trim().slice(0,200)}`);return list;};
 async function run(kind:'pause'|'delete'){
  if(working||busy)return;
  setWorking(true);setError('');
  try{
   await onRecordReasons(collect(),kind).catch(()=>{});
   if(kind==='pause')await onPause();else await onDelete();
  }catch(e){setError(e instanceof Error?e.message:'Could not finish this step. Try again.');}
  finally{setWorking(false);}
 }
 return <View style={ui.stack}>
  <Copy theme={theme} kind="hero">Leave Nudge</Copy>
  <Copy theme={theme} kind="muted">We’re sorry to see you go. Before you choose, tell us why — it helps us fix what went wrong. Reasons are stored without your name and only used as totals.</Copy>
  <Card theme={theme}>
   {reasons.map(reason=>{
    const selected=picked.includes(reason.id);
    return <Pressable key={reason.id} accessibilityRole="checkbox" accessibilityState={{checked:selected}} onPress={()=>toggle(reason.id)} style={({pressed})=>[styles.row,{opacity:pressed?0.7:1}]}>
     <Ionicons name={selected?'checkbox':'square-outline'} size={22} color={selected?theme.accent:theme.controlLine}/>
     <Copy theme={theme}>{reason.label}</Copy>
    </Pressable>;
   })}
   {picked.includes('other')&&<TextInput style={[styles.input,{color:theme.text,borderColor:theme.controlLine,backgroundColor:theme.card}]} placeholder="Tell us more (optional)" placeholderTextColor={theme.muted} value={other} onChangeText={setOther} multiline/>}
  </Card>
  {error?<StatusBanner theme={theme} tone="danger">{error}</StatusBanner>:null}
  {!confirming?<>
   <Action label="Pause my account" hint="Sign out and keep your data. Sign back in anytime to resume." theme={theme} disabled={busy||working} onPress={()=>{void run('pause');}}/>
   <Action label="Delete permanently" hint="Erase your account and saved data. This cannot be undone." theme={theme} variant="danger" disabled={busy||working} onPress={()=>setConfirming(true)}/>
  </>:<>
   <StatusBanner theme={theme} tone="danger">Deleting erases your account, answers and decision history. This cannot be undone.</StatusBanner>
   <TextInput style={[styles.input,{color:theme.text,borderColor:theme.controlLine,backgroundColor:theme.card}]} placeholder="Type DELETE to confirm" placeholderTextColor={theme.muted} value={keyword} onChangeText={setKeyword} autoCapitalize="characters"/>
   <Action label="Permanently delete my account" theme={theme} variant="danger" disabled={busy||working||keyword!=='DELETE'} onPress={()=>{void run('delete');}}/>
   <Action label="Keep my account" theme={theme} variant="quiet" disabled={busy||working} onPress={()=>{setConfirming(false);setKeyword('');}}/>
  </>}
 </View>;
}
const styles=StyleSheet.create({
 row:{flexDirection:'row',alignItems:'center',gap:layout.space.sm,minHeight:layout.target,paddingVertical:layout.space.xs},
 input:{borderWidth:1,borderRadius:layout.radius.control,padding:layout.space.md,...typography.body,minHeight:layout.target},
});