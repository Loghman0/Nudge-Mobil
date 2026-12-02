import {useEffect,useState} from 'react';
import {Linking,TextInput,View} from 'react-native';
import type {Theme} from '../theme';
import {quietLabel,quietMinute} from '../push-registration';
import {useNativePushControls} from '../use-native-push';
import {t,useLocale} from '../i18n';
import {Action,ActionMenu,Choice,Copy,StatusBanner,ui} from './native-ui';
export function PhoneNotificationSettings({theme}:{theme:Theme}){
 useLocale();
 const push=useNativePushControls(),[quiet,setQuiet]=useState(true),[start,setStart]=useState('22:00'),[end,setEnd]=useState('08:00'),[zone,setZone]=useState('UTC'),[error,setError]=useState(''),[fixedTime,setFixedTime]=useState('12:00');
 useEffect(()=>{if(push?.settingsVisible&&push.registration){const p=push.registration.preferences,on=p.quietStart!==p.quietEnd;setQuiet(on);setStart(on?quietLabel(p.quietStart):'22:00');setEnd(on?quietLabel(p.quietEnd):'08:00');setZone(p.timeZone);setError('');}if(push?.settingsVisible){setFixedTime(quietLabel(push.reminder.fixedMinute));setError('');}},[push?.settingsVisible,push?.registration?.installationId]);
 if(!push)return null;
 function enable(){const a=quiet?quietMinute(start):0,b=quiet?quietMinute(end):0;if(a===null||b===null){setError(t('push.timeError'));return;}if(quiet&&a===b){setError(t('push.sameTimes'));return;}setError('');void push!.enable({timeZone:zone,quietStart:a,quietEnd:b});}
 function saveFixedTime(){const minute=quietMinute(fixedTime);if(minute===null){setError(t('push.timeError'));return;}setError('');void push!.saveReminder({mode:'fixed',fixedMinute:minute});}
 return <ActionMenu title={t('push.title')} theme={theme} visible={push.settingsVisible} onClose={push.closeSettings}>
  <Copy theme={theme}>{push.registration?.pending?t('push.pending'):push.error?t('push.unconfirmed'):push.registration?.desired&&push.permission==='granted'?t('push.enabled'):push.ready?t('push.offPhone'):t('push.checking')}</Copy>
  <Copy theme={theme} kind="muted">{t('push.body')}</Copy>
  <Copy theme={theme} kind="title">{t('push.dailyTitle')}</Copy>
  <Choice label={t('push.random')} hint={t('push.randomHint')} theme={theme} selected={push.reminder.mode==='random'} disabled={push.busy} onPress={()=>void push.saveReminder({...push.reminder,mode:'random'})}/>
  <Choice label={t('push.fixed')} hint={t('push.fixedHint')} theme={theme} selected={push.reminder.mode==='fixed'} disabled={push.busy} onPress={()=>void push.saveReminder({...push.reminder,mode:'fixed'})}/>
  {push.reminder.mode==='fixed'&&<View style={ui.smallStack}><Copy theme={theme}>{t('push.timeLabel')}</Copy><TextInput accessibilityLabel={t('push.reminderTimeLabel')} value={fixedTime} onChangeText={setFixedTime} autoCapitalize="none" autoCorrect={false} maxLength={5} editable={!push.busy} style={[ui.input,{color:theme.text,borderColor:theme.controlLine,backgroundColor:theme.card}]}/><Action label={t('push.saveReminder')} theme={theme} disabled={push.busy} onPress={saveFixedTime}/></View>}
  <Choice label={t('push.off')} hint={t('push.offHint')} theme={theme} selected={push.reminder.mode==='off'} disabled={push.busy} onPress={()=>void push.saveReminder({...push.reminder,mode:'off'})}/>
  <Copy theme={theme} kind="muted">{push.permission==='granted'?t('push.granted'):t('push.needed')}</Copy>
  {!push.ready&&<Copy theme={theme} live>{t('push.checkingDevice')}</Copy>}
  {push.ready&&!push.configured&&!push.error&&<Copy theme={theme}>{t('push.notConfigured')}</Copy>}
  <Copy theme={theme} kind="title">{t('push.quietTitle')}</Copy>
  <Action label={t('push.quiet')} theme={theme} selected={quiet} disabled={push.busy} onPress={()=>setQuiet(!quiet)}/>
  {quiet&&<View style={ui.row}>{([[t('push.from'),start,setStart],[t('push.until'),end,setEnd]] as const).map(([label,value,change])=><View key={label} style={[ui.smallStack,{flex:1}]}><Copy theme={theme}>{label}</Copy><TextInput accessibilityLabel={label} value={value} onChangeText={change} autoCapitalize="none" autoCorrect={false} maxLength={5} editable={!push.busy} style={[ui.input,{color:theme.text,borderColor:theme.controlLine,backgroundColor:theme.card}]}/></View>)}</View>}
  <Copy theme={theme} kind="muted">{zone}</Copy>
  <Action label={t('push.useZone')} theme={theme} disabled={push.busy} onPress={()=>{try{setZone(Intl.DateTimeFormat().resolvedOptions().timeZone);}catch{setError(t('push.zoneError'));}}}/>
  {!!(error||push.error)&&<StatusBanner theme={theme} tone="danger">{error||push.error}</StatusBanner>}
  <Action label={push.registration?.desired?t('push.saveSettings'):t('push.enable')} theme={theme} primary busy={push.busy} disabled={!push.ready||!push.configured} onPress={enable}/>
  {!!push.registration?.pending&&<Action label={t('push.checkPending')} theme={theme} disabled={push.busy} onPress={()=>void push.retry()}/>}
  {(push.registration?.desired||push.registration?.pending)&&<Action label={t('push.turnOff')} theme={theme} disabled={push.busy} onPress={()=>void push.disable()}/>}
  <View style={ui.row}><Action label={t('push.androidSettings')} theme={theme} disabled={push.busy} onPress={()=>void Linking.openSettings().catch(()=>setError(t('push.settingsError')))}/><Action label={t('push.refresh')} theme={theme} disabled={push.busy} onPress={()=>void push.reload()}/></View>
 </ActionMenu>;
}
