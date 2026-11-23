import {onboardingPool,onboardingQuestion,type DiscoveryQuestion} from './preview';

/** The signed-out question set is chosen once per installation and kept stable. */
export const ONBOARDING_KEY='nudge.onboarding.v1';
export const ONBOARDING_COUNT=6;

export interface OnboardingItem{id:string;version:number;choices:number[]}
export interface OnboardingPlan{version:1;items:OnboardingItem[]}

const integer=(value:unknown):value is number=>typeof value==='number'&&Number.isInteger(value)&&value>=0;
const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);

function shuffled<T>(items:readonly T[],random:()=>number):T[]{
 const out=[...items];
 for(let index=out.length-1;index>0;index--){
  const pick=Math.min(index,Math.floor(random()*(index+1)));
  [out[index],out[pick]]=[out[pick],out[index]];
 }
 return out;
}

/**
 * Every install gets its own six: six of the available preview families, one
 * edition of each, a random question order and a random option order. The
 * account can still claim the answers because every pool question is a
 * published preview question.
 */
export function buildOnboardingPlan(random:()=>number=Math.random):OnboardingPlan{
 const ids=shuffled([...new Set(onboardingPool.map(question=>question.id))],random).slice(0,ONBOARDING_COUNT);
 const items=ids.map(id=>{
  const editions=onboardingPool.filter(question=>question.id===id);
  const edition=editions[Math.min(editions.length-1,Math.floor(random()*editions.length))];
  const choices=edition.choices? shuffled(edition.choices.map((_,index)=>index),random):[];
  return {id,version:edition.version,choices};
 });
 return {version:1,items:shuffled(items,random)};
}
export function validateOnboardingPlan(value:unknown):OnboardingPlan|null{
 if(!record(value)||value.version!==1||!Array.isArray(value.items)||value.items.length!==ONBOARDING_COUNT)return null;
 const seen=new Set<string>();
 for(const item of value.items){
  if(!record(item)||typeof item.id!=='string'||!integer(item.version))return null;
  const question=onboardingQuestion(item.id,item.version);
  if(!question||seen.has(item.id))return null;
  seen.add(item.id);
  const count=question.choices?.length??0;
  if(!Array.isArray(item.choices)||item.choices.length!==count||!item.choices.every(integer)||new Set(item.choices).size!==count)return null;
 }
 return {version:1,items:value.items as OnboardingItem[]};
}
export function parseOnboardingPlan(raw:string|null):OnboardingPlan|null{
 if(!raw||raw.length>4000)return null;
 try{return validateOnboardingPlan(JSON.parse(raw));}catch{return null;}
}
/** The questions in the order this installation sees them. */
export function planQuestions(plan:OnboardingPlan):DiscoveryQuestion[]{
 return plan.items.map(item=>{
  const question=onboardingQuestion(item.id,item.version);
  if(!question)throw new Error('This question is unavailable.');
  if(!question.choices?.length)return question;
  return {...question,choices:item.choices.map(index=>question.choices![index])};
 });
}
