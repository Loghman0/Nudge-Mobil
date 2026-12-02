// Multiples of the 3/day goal so celebrations land on day boundaries (1, 3, 7, 20, 50, 120 days).
const steps=[3,9,21,60,150,360] as const;
/** Only newly crossed distinct-answer counts; edits and exclusions do not earn repeats. */
export function nextMilestone(previous:number,current:number):number|null{
 if(!Number.isSafeInteger(previous)||!Number.isSafeInteger(current)||previous<0||current<=previous)return null;
 return [...steps].reverse().find(step=>step>previous&&step<=current)??null;
}
