import {useEffect,useRef,useState} from 'react';
import {View} from 'react-native';
import {MoreApi,MoreApiError,type RecapResult,type RecapReason} from '../more-api';
import type {Theme} from '../theme';
import {t,useLocale} from '../i18n';
import {formatDate} from '../i18n/format';
import {Action,Copy,ui} from './native-ui';
const reasons:Record<RecapReason,string>={
 off:'recap.off',
 unavailable:'recap.unavailable',
 capacity:'recap.capacity',
 no_data:'recap.no_data',
 failed:'recap.failed',
 timed_out:'recap.timed_out',
 changed:'recap.changed',
};
export function MonthlyRecap({api,theme,onBusyChange}:{api:MoreApi;theme:Theme;onBusyChange:(busy:boolean)=>void}){
 useLocale();
 const [result,setResult]=useState<RecapResult|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const mounted=useRef(true),locked=useRef(false);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
 async function generate(){
  if(locked.current)return;locked.current=true;setBusy(true);onBusyChange(true);setResult(null);setError('');
  try{const value=await api.recap();if(mounted.current)setResult(value);}
  catch(e){if(mounted.current)setError(e instanceof MoreApiError?e.message:t('recap.loadError'));}
  finally{locked.current=false;if(mounted.current){setBusy(false);onBusyChange(false);}}
 }
 return <View style={ui.stack}>
  {result?.text?<><Copy theme={theme}>{result.text}</Copy><Copy theme={theme} kind="muted">{t('recap.summary',{prefix:result.sampled?t('recap.sampleOf'):t('recap.basedOn'),count:result.sampleSize,date:formatDate(result.asOf),note:result.sampled?t('recap.sampleNote'):''})}</Copy></>:<Copy theme={theme} kind="muted">{t('recap.privacy')}</Copy>}
  {result?.text===null&&<Copy theme={theme} live>{t(reasons[result.reason])}</Copy>}
  {!!error&&<Copy theme={theme} live>{error}</Copy>}
  <Action label={result?.text?t('recap.writeNew'):t('recap.writeMine')} theme={theme} primary busy={busy} onPress={()=>void generate()}/>
  {(result||error)&&<Action label={t('recap.dismiss')} theme={theme} disabled={busy} onPress={()=>{setResult(null);setError('');}}/>}
 </View>;
}
