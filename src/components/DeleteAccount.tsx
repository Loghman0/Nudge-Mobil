import {useState} from 'react';
import {Pressable,ScrollView,StyleSheet,Text,View} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import {layout,motion,typography,type Theme} from '../theme';
import {Action,ActionMenu,Card,Copy,StatusBanner,ui} from './native-ui';
import {TextField} from './TextField';
import {t,useLocale} from '../i18n';

const reasons:{id:string;label:string}[]=[
 {id:'not_using',label:'exit.reason.notUsing'},
 {id:'not_helpful',label:'exit.reason.notHelpful'},
 {id:'too_many',label:'exit.reason.tooMany'},
 {id:'privacy',label:'exit.reason.privacy'},
 {id:'confusing',label:'exit.reason.confusing'},
 {id:'other',label:'exit.reason.other'},
];
/** Exit page: optional reasons (for aggregate statistics), then pause or permanent delete. */
export function DeleteAccount({theme,busy,onRecordReasons,onPause,onDelete}:{theme:Theme;busy:boolean;onRecordReasons:(reasons:string[],kind:'pause'|'delete')=>Promise<void>;onPause:()=>Promise<void>;onDelete:()=>Promise<void>}){
 useLocale();
 const [picked,setPicked]=useState<string[]>([]);
 const [other,setOther]=useState('');
 const [confirming,setConfirming]=useState(false);
 const [keyword,setKeyword]=useState('');
 const [error,setError]=useState('');
 const [working,setWorking]=useState(false);
 const locked=busy||working;
 const toggle=(id:string)=>setPicked(current=>current.includes(id)?current.filter(x=>x!==id):[...current,id]);
 const collect=()=>{const list=picked.filter(id=>id!=='other');if(picked.includes('other')&&other.trim())list.push(`other:${other.trim().slice(0,200)}`);return list;};
 async function run(kind:'pause'|'delete'){
  if(working||busy)return;
  setWorking(true);setError('');
  try{
   await onRecordReasons(collect(),kind).catch(()=>{});
   if(kind==='pause')await onPause();else await onDelete();
  }catch(e){setError(e instanceof Error?e.message:t('exit.error'));}
  finally{setWorking(false);}
 }
 return <View style={styles.shell}>
  <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={ui.pageScroll}>
   <View style={ui.pageContent}>
    <Card theme={theme} style={styles.reasonCard}>
     {reasons.map(reason=>{
      const selected=picked.includes(reason.id);
      return <Pressable key={reason.id} accessibilityRole="checkbox" accessibilityState={{checked:selected,disabled:locked}} disabled={locked} onPress={()=>toggle(reason.id)}
       style={({pressed})=>[ui.pickerRow,{backgroundColor:selected?theme.selection:pressed?theme.pressed:'transparent'},locked&&{opacity:motion.disabledOpacity}]}>
       <Ionicons name={selected?'checkbox':'square-outline'} size={24} color={selected?theme.accent:theme.controlLine}/>
       <Text style={[typography.body,{color:theme.text,flex:1}]}>{t(reason.label)}</Text>
      </Pressable>;
     })}
     {picked.includes('other')&&<TextField label={t('exit.tellMore')} value={other} onChange={setOther} theme={theme} maxLength={200} placeholder={t('common.optional')} disabled={locked}/>}
    </Card>
    {error?<StatusBanner theme={theme} tone="danger">{error}</StatusBanner>:null}
   </View>
  </ScrollView>
  <View style={[ui.pageFooter,{backgroundColor:theme.surface,borderColor:theme.line}]}>
   <View style={ui.pageFooterRow}>
    <View style={styles.footerAction}><Action label={t('exit.pause')} theme={theme} disabled={locked} onPress={()=>void run('pause')}/></View>
    <View style={styles.footerAction}><Action label={t('exit.delete')} theme={theme} variant="danger" disabled={locked} onPress={()=>setConfirming(true)}/></View>
   </View>
  </View>
  <ActionMenu visible={confirming} title={t('exit.confirmTitle')} theme={theme} onClose={()=>{setConfirming(false);setKeyword('');}}
   footer={<><Action label={t('exit.delete')} theme={theme} variant="danger" disabled={locked||keyword!=='DELETE'} onPress={()=>void run('delete')}/><Action label={t('exit.keep')} theme={theme} variant="quiet" disabled={locked} onPress={()=>{setConfirming(false);setKeyword('');}}/></>}>
   <Copy theme={theme} kind="muted">{t('exit.confirmBody')}</Copy>
   <TextField label={t('exit.confirmLabel')} value={keyword} onChange={setKeyword} theme={theme} autoCapitalize="characters" autoCorrect={false} placeholder={t('exit.keyword')} disabled={locked}/>
  </ActionMenu>
 </View>;
}
const styles=StyleSheet.create({
 shell:{flex:1},
 scroll:{flexGrow:1,paddingHorizontal:layout.gutter,paddingTop:layout.space.sm,paddingBottom:layout.space.md},
 content:{width:'100%',maxWidth:layout.maxWidth,alignSelf:'center',gap:layout.space.md},
 reasonCard:{padding:8,gap:2},
 reasonRow:{minHeight:layout.target,flexDirection:'row',alignItems:'center',gap:layout.space.sm,paddingHorizontal:layout.space.sm,borderRadius:layout.radius.small},
 footer:{borderTopWidth:1,paddingHorizontal:layout.gutter,paddingVertical:layout.space.sm},
 footerContent:{width:'100%',maxWidth:layout.maxWidth,alignSelf:'center',flexDirection:'row',gap:layout.space.sm},
 footerAction:{flex:1},
});
