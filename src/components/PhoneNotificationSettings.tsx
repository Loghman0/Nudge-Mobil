import {useEffect,useState} from 'react';
import {Linking,TextInput,View} from 'react-native';
import type {Theme} from '../theme';
import {quietLabel,quietMinute} from '../push-registration';
import {useNativePushControls} from '../use-native-push';
import {Action,ActionMenu,Choice,Copy,StatusBanner,ui} from './native-ui';
export function PhoneNotificationSettings({theme}:{theme:Theme}){
 const push=useNativePushControls(),[quiet,setQuiet]=useState(true),[start,setStart]=useState('22:00'),[end,setEnd]=useState('08:00'),[zone,setZone]=useState('UTC'),[error,setError]=useState(''),[fixedTime,setFixedTime]=useState('12:00');
 useEffect(()=>{if(push?.settingsVisible&&push.registration){const p=push.registration.preferences,on=p.quietStart!==p.quietEnd;setQuiet(on);setStart(on?quietLabel(p.quietStart):'22:00');setEnd(on?quietLabel(p.quietEnd):'08:00');setZone(p.timeZone);setError('');}if(push?.settingsVisible){setFixedTime(quietLabel(push.reminder.fixedMinute));setError('');}},[push?.settingsVisible,push?.registration?.installationId]);
 if(!push)return null;
 function enable(){const a=quiet?quietMinute(start):0,b=quiet?quietMinute(end):0;if(a===null||b===null){setError('Use a 24-hour time such as 22:00.');return;}if(quiet&&a===b){setError('Choose different times, or turn quiet hours off.');return;}setError('');void push!.enable({timeZone:zone,quietStart:a,quietEnd:b});}
 function saveFixedTime(){const minute=quietMinute(fixedTime);if(minute===null){setError('Use a 24-hour time such as 19:30.');return;}setError('');void push!.saveReminder({mode:'fixed',fixedMinute:minute});}
 return <ActionMenu title="Phone notifications" theme={theme} visible={push.settingsVisible} onClose={push.closeSettings}>
  <Copy theme={theme}>{push.registration?.pending?'A device change needs confirmation':push.error?'Could not confirm phone notifications':push.registration?.desired&&push.permission==='granted'?'Enabled on this phone':push.ready?'Off on this phone':'Checking this phone…'}</Copy>
  <Copy theme={theme} kind="muted">Daily question reminders are scheduled on this phone. Check-ins are delivered by Nudge. Your answers stay inside Nudge.</Copy>
  <Copy theme={theme} kind="title">Daily question reminder</Copy>
  <Choice label="Random daytime time" hint="A different time each day between 09:00 and 20:00." theme={theme} selected={push.reminder.mode==='random'} disabled={push.busy} onPress={()=>void push.saveReminder({...push.reminder,mode:'random'})}/>
  <Choice label="Fixed time" hint="The same time every day." theme={theme} selected={push.reminder.mode==='fixed'} disabled={push.busy} onPress={()=>void push.saveReminder({...push.reminder,mode:'fixed'})}/>
  {push.reminder.mode==='fixed'&&<View style={ui.smallStack}><Copy theme={theme}>Time (HH:MM)</Copy><TextInput accessibilityLabel="Reminder time (HH:MM)" value={fixedTime} onChangeText={setFixedTime} autoCapitalize="none" autoCorrect={false} maxLength={5} editable={!push.busy} style={[ui.input,{color:theme.text,borderColor:theme.controlLine,backgroundColor:theme.card}]}/><Action label="Save reminder time" theme={theme} disabled={push.busy} onPress={saveFixedTime}/></View>}
  <Choice label="Off" hint="No daily question reminders on this phone." theme={theme} selected={push.reminder.mode==='off'} disabled={push.busy} onPress={()=>void push.saveReminder({...push.reminder,mode:'off'})}/>
  <Copy theme={theme} kind="muted">{push.permission==='granted'?'Reminders open Today with your daily question. Android battery settings can delay them.':'Allow notifications in Android settings to receive reminders. Reminders apply to signed-in daily questions.'}</Copy>
  {!push.ready&&<Copy theme={theme} live>Checking this device…</Copy>}
  {push.ready&&!push.configured&&!push.error&&<Copy theme={theme}>Phone notifications are not configured yet. In-app check-ins still work.</Copy>}
  <Copy theme={theme} kind="title">Check-in quiet hours</Copy>
  <Action label="Quiet hours" theme={theme} selected={quiet} disabled={push.busy} onPress={()=>setQuiet(!quiet)}/>
  {quiet&&<View style={ui.row}>{([['From (HH:MM)',start,setStart],['Until (HH:MM)',end,setEnd]] as const).map(([label,value,change])=><View key={label} style={[ui.smallStack,{flex:1}]}><Copy theme={theme}>{label}</Copy><TextInput accessibilityLabel={label} value={value} onChangeText={change} autoCapitalize="none" autoCorrect={false} maxLength={5} editable={!push.busy} style={[ui.input,{color:theme.text,borderColor:theme.controlLine,backgroundColor:theme.card}]}/></View>)}</View>}
  <Copy theme={theme} kind="muted">{zone}</Copy>
  <Action label="Use current device time zone" theme={theme} disabled={push.busy} onPress={()=>{try{setZone(Intl.DateTimeFormat().resolvedOptions().timeZone);}catch{setError('Could not read the device time zone.');}}}/>
  {!!(error||push.error)&&<StatusBanner theme={theme} tone="danger">{error||push.error}</StatusBanner>}
  <Action label={push.registration?.desired?'Save phone settings':'Enable phone notifications'} theme={theme} primary busy={push.busy} disabled={!push.ready||!push.configured} onPress={enable}/>
  {!!push.registration?.pending&&<Action label="Check same device change" theme={theme} disabled={push.busy} onPress={()=>void push.retry()}/>}
  {(push.registration?.desired||push.registration?.pending)&&<Action label="Turn off phone notifications" theme={theme} disabled={push.busy} onPress={()=>void push.disable()}/>}
  <View style={ui.row}><Action label="Android settings" theme={theme} disabled={push.busy} onPress={()=>void Linking.openSettings().catch(()=>setError('Could not open Android settings.'))}/><Action label="Refresh status" theme={theme} disabled={push.busy} onPress={()=>void push.reload()}/></View>
 </ActionMenu>;
}
