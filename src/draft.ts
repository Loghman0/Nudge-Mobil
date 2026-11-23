import {type PreviewAnswers} from './preview';
import {validateDiscoveryResponse} from './core/validation';
import {parseOnboardingPlan,planQuestions,type OnboardingPlan} from './onboarding';
export const DRAFT_KEY='nudge.preview.v3',DRAFT_MAX_AGE=86400000;
export interface PreviewClaim {userId:string}
export interface NativeDraft {version:3;createdAt:number;plan:OnboardingPlan;answers:PreviewAnswers;claim?:PreviewClaim}
const uuid=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
export function parseNativeDraft(raw:string|null,now=Date.now()):NativeDraft|null{
 if(!raw||raw.length>16000)return null;
 try{
  const d=JSON.parse(raw);
  if(d.version!==3||!Number.isFinite(d.createdAt)||d.createdAt>now||now-d.createdAt>DRAFT_MAX_AGE||!d.answers||typeof d.answers!=='object'||Array.isArray(d.answers))return null;
  const plan=parseOnboardingPlan(JSON.stringify(d.plan??null));
  if(!plan)return null;
  const questions=planQuestions(plan);
  if(Object.keys(d.answers).some(id=>!questions.some(question=>question.id===id)))return null;
  const answers:Record<string,import('./core/types').DiscoveryResponse>={};
  for(const q of questions){if(d.answers[q.id]!==undefined){const r=validateDiscoveryResponse(q,d.answers[q.id]);if(!r.value)return null;answers[q.id]=r.value;}}
  if(d.claim&&(!uuid(d.claim.userId)||!Object.keys(answers).length))return null;
  return {version:3,createdAt:d.createdAt,plan,answers,...(d.claim?{claim:{userId:d.claim.userId}}:{})};
 }catch{return null;}
}
/**
 * Binds the preview to one account. The request identity and the account
 * generation are read again at every attempt, so a failed save can be retried
 * without stranding the answers.
 */
export function prepareClaim(draft:NativeDraft,userId:string):NativeDraft{
 if(!parseNativeDraft(JSON.stringify(draft)))throw new Error('This preview has expired. Start again before saving.');
 if(draft.claim){if(draft.claim.userId!==userId)throw new Error('These answers are attached to a different account. Discard this device preview to start again.');return draft;}
 const next={...draft,answers:JSON.parse(JSON.stringify(draft.answers)) as PreviewAnswers,claim:{userId}};
 if(!parseNativeDraft(JSON.stringify(next)))throw new Error('Review your preview again before saving.');return next;
}
