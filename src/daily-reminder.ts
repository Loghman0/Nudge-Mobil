export type DailyReminderMode='off'|'random'|'fixed';
export interface DailyReminderSettings{mode:DailyReminderMode;fixedMinute:number}
export const DAILY_REMINDER_KEY='nudge.daily.reminder.v1';
export const DEFAULT_DAILY_REMINDER:DailyReminderSettings={mode:'random',fixedMinute:720};
export const RANDOM_WINDOW_START=540,RANDOM_WINDOW_END=1200,REMINDER_HORIZON_DAYS=14;
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
export function parseDailyReminderSettings(raw:string|null):DailyReminderSettings{
 if(raw===null)return DEFAULT_DAILY_REMINDER;
 try{
  if(raw.length>200)throw Error();
  const v:unknown=JSON.parse(raw);
  if(!record(v)||(v.mode!=='off'&&v.mode!=='random'&&v.mode!=='fixed')||!Number.isInteger(v.fixedMinute)||Number(v.fixedMinute)<0||Number(v.fixedMinute)>1439)throw Error();
  return {mode:v.mode,fixedMinute:Number(v.fixedMinute)};
 }catch{return DEFAULT_DAILY_REMINDER;}
}
export function isDailyReminderId(id:string){return /^nudge-daily-\d{4}-\d{2}-\d{2}$/.test(id);}
export interface DailyReminderSlot{id:string;timestamp:number}
/** Local wall-clock slots; the OS normalizes clock-change gaps. Random mode re-rolls each day. */
export function planDailyReminders(settings:DailyReminderSettings,now:number,rng:()=>number,horizon=REMINDER_HORIZON_DAYS):DailyReminderSlot[]{
 if(settings.mode==='off')return [];
 const base=new Date(now),slots:DailyReminderSlot[]=[];
 const pad=(value:number)=>String(value).padStart(2,'0');
 for(let offset=0;offset<horizon;offset++){
  const minute=settings.mode==='fixed'?settings.fixedMinute:RANDOM_WINDOW_START+Math.floor(rng()*(RANDOM_WINDOW_END-RANDOM_WINDOW_START+1));
  const date=new Date(base.getFullYear(),base.getMonth(),base.getDate()+offset,Math.floor(minute/60),minute%60);
  if(date.getTime()<=now)continue;
  slots.push({id:`nudge-daily-${date.getFullYear()}-${pad(date.getMonth()+1)}-${pad(date.getDate())}`,timestamp:date.getTime()});
 }
 return slots;
}
export interface DailyReminderQuestion{id:string;version:number;prompt:string}
/**
 * The reminder carries the day's question so tapping it opens exactly that question.
 * The body is the full prompt; Android expands it with BigText when the shade is open.
 */
export function dailyReminderContent(question?:DailyReminderQuestion,title='Nudge'){
 const body=question?question.prompt:'A question is waiting in Nudge.';
 return {title,body,categoryIdentifier:'daily_question',data:{kind:'daily_reminder',...(question?{questionId:question.id,questionVersion:String(question.version)}:{})}};
}
export function localReminderQuestion(data:unknown):{questionId:string;questionVersion:number}|null{
 if(!record(data)||data.kind!=='daily_reminder')return null;
 const {questionId,questionVersion}=data;
 if(typeof questionId!=='string'||!/^[a-z0-9-]{1,96}$/.test(questionId)||typeof questionVersion!=='string'||!/^\d{1,8}$/.test(questionVersion)||Number(questionVersion)<1)return null;
 return {questionId,questionVersion:Number(questionVersion)};
}