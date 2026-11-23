import * as Notifications from 'expo-notifications';
import {dailyReminderContent,isDailyReminderId,planDailyReminders,type DailyReminderQuestion,type DailyReminderSettings} from './daily-reminder';
const CHANNEL='daily_questions';
async function cancelPlanned(){
 const scheduled=await Notifications.getAllScheduledNotificationsAsync();
 for(const request of scheduled)if(isDailyReminderId(request.identifier))await Notifications.cancelScheduledNotificationAsync(request.identifier);
}
export async function cancelDailyReminders(){await cancelPlanned();}
/** Pre-schedules two weeks of one-shot alarms; expo-notifications restores them after reboot/upgrade. */
export async function applyDailyReminders(settings:DailyReminderSettings,now:number,rng:()=>number,pool:readonly DailyReminderQuestion[]=[]){
 await Notifications.setNotificationChannelAsync(CHANNEL,{name:'Daily question',importance:Notifications.AndroidImportance.HIGH,lockscreenVisibility:Notifications.AndroidNotificationVisibility.PRIVATE});
 await cancelPlanned();
 for(const slot of planDailyReminders(settings,now,rng)){
  const question=pool.length?pool[Math.floor(rng()*pool.length)]:undefined;
  await Notifications.scheduleNotificationAsync({identifier:slot.id,content:dailyReminderContent(question),trigger:{type:Notifications.SchedulableTriggerInputTypes.DATE,date:slot.timestamp,channelId:CHANNEL}});
 }
}