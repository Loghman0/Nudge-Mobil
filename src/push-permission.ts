type Permission={status:string;canAskAgain?:boolean};
export function pushPromptKey(owner:string|null){return 'nudge.push.prompt.v1.'+(owner??'anonymous');}
/** Set only after a real answer is saved, so the system prompt arrives in context. */
export function pushAnsweredKey(owner:string|null){return 'nudge.push.answered.v1.'+(owner??'anonymous');}
// Android 13+ reports a never-asked notification permission as "denied", so canAskAgain and our own marker decide.
export function shouldAskPushOnce(permission:Permission,seen:boolean){return !seen&&permission.status!=='granted'&&permission.canAskAgain!==false;}
/** The user's time in the Android permission dialog is not a network timeout. */
export async function requestPushPermission(deps:{read:()=>Promise<Permission>;request:()=>Promise<Permission>;current:()=>boolean},ask:boolean){
 let status=await deps.read();if(!deps.current())return null;
 if(status.status!=='granted'&&ask&&status.canAskAgain!==false)status=await deps.request();
 if(!deps.current())return null;
 if(status.status!=='granted')throw Error('Phone notifications are off in Android settings. Your in-app check-ins still work.');
 return status;
}
