import * as Notifications from 'expo-notifications';
import {dailyReminderContent,isDailyReminderId,planDailyReminders,type DailyReminderQuestion,type DailyReminderSettings} from './daily-reminder';
import {notificationCopy} from './notification-copy';
import {t} from './i18n';
const CHANNEL='daily_question';
export const DAILY_CATEGORY='daily_question';
async function cancelPlanned(){
 const scheduled=await Notifications.getAllScheduledNotificationsAsync();
 for(const request of scheduled)if(isDailyReminderId(request.identifier))await Notifications.cancelScheduledNotificationAsync(request.identifier);
}
export async function cancelDailyReminders(){await cancelPlanned();}
/**
 * Pre-schedules two weeks of one-shot alarms; expo-notifications restores them after
 * reboot/upgrade. Each day gets a different short title and the question as the body.
 */
export async function applyDailyReminders(settings:DailyReminderSettings,now:number,rng:()=>number,pool:readonly DailyReminderQuestion[]=[],recent:readonly string[]=[]){
 await Notifications.setNotificationChannelAsync(CHANNEL,{name:t('notif.channel.daily'),importance:Notifications.AndroidImportance.DEFAULT,lockscreenVisibility:Notifications.AndroidNotificationVisibility.PRIVATE});
 await Notifications.setNotificationCategoryAsync(DAILY_CATEGORY,[{identifier:'answer',buttonTitle:t('notif.answer'),options:{opensAppToForeground:true}}]).catch(()=>{});
 await cancelPlanned();
 const used:string[]=[];
 for(const slot of planDailyReminders(settings,now,rng)){
  const question=pool.length?pool[Math.floor(rng()*pool.length)]:undefined;
  const at=new Date(slot.timestamp);
  const copy=notificationCopy(question?{id:question.id,prompt:question.prompt}:{id:slot.id,prompt:''},at,'en',[...recent,...used]);
  used.push(copy.title);
  await Notifications.scheduleNotificationAsync({identifier:slot.id,content:dailyReminderContent(question,copy.title),trigger:{type:Notifications.SchedulableTriggerInputTypes.DATE,date:slot.timestamp,channelId:CHANNEL}});
 }
 return used;
}
