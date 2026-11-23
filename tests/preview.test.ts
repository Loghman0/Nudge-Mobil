import {describe,it} from 'node:test';
import assert from 'node:assert/strict';
import {answerPreview,onboardingPool,previewAnswerList,previewInsights} from '../src/preview';
import {buildOnboardingPlan,ONBOARDING_COUNT,parseOnboardingPlan,planQuestions} from '../src/onboarding';
import {themes} from '../src/theme';
describe('native preview uses the web evidence semantics',()=>{
 const plan=buildOnboardingPlan(()=>0.5);
 const questions=planQuestions(plan);
 it('uses claimable published preview questions and validates option identity',()=>{
  assert.equal(onboardingPool.length,16);
  for(const q of onboardingPool){
   assert.ok(q.version>=1&&q.version<=3);assert.equal(q.format,'choice');assert.equal(q.status,'published');assert.equal(q.preview,true);
   assert.throws(()=>answerPreview({},q,{kind:'choice',optionId:'unknown'}));
  }
 });
 it('gives each installation its own six questions in its own order',()=>{
  assert.equal(questions.length,ONBOARDING_COUNT);
  assert.equal(new Set(questions.map(q=>q.id)).size,ONBOARDING_COUNT);
  assert.deepEqual(buildOnboardingPlan(()=>0.42),buildOnboardingPlan(()=>0.42));
  assert.notDeepEqual(plan,buildOnboardingPlan(()=>0.91));
  // Every option of a question is still offered, just in another order.
  for(const q of questions){
   const source=onboardingPool.find(item=>item.id===q.id&&item.version===q.version)!;
   assert.deepEqual([...q.choices!].map(choice=>choice.id).sort(),[...source.choices!].map(choice=>choice.id).sort());
  }
  assert.equal(parseOnboardingPlan(JSON.stringify(plan))?.items.length,ONBOARDING_COUNT);
  assert.equal(parseOnboardingPlan('{"version":1,"items":[]}'),null);
 });
 it('does not infer a trait from skipped, dependent, neither or unknown answers',()=>{
  for(const kind of ['skip','depends','neither'] as const){let answers={};for(const q of questions)answers=answerPreview(answers,q,{kind});assert.deepEqual(previewInsights(answers,questions),[]);}
  assert.deepEqual(previewAnswerList({unknown:{kind:'choice',optionId:'a'}},questions),[]);
 });
 it('revises and retracts evidence rather than accumulating contradictory preview history',()=>{
  const q=questions[0],original=answerPreview({},q,{kind:'choice',optionId:q.choices![0].id});
  assert.ok(previewInsights(original,questions).length>0);
  const revised=answerPreview(original,q,{kind:'skip'});
  assert.equal(previewAnswerList(revised,questions).length,1);assert.deepEqual(previewInsights(revised,questions),[]);
  assert.equal(previewAnswerList(original,questions)[0].response.kind,'choice');
 });
});
function luminance(hex:string){const c=hex.slice(1).match(/../g)!.map(v=>parseInt(v,16)/255).map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4);return c[0]*0.2126+c[1]*0.7152+c[2]*0.0722;}
function contrast(a:string,b:string){const [lo,hi]=[luminance(a),luminance(b)].sort((a,b)=>a-b);return (hi+0.05)/(lo+0.05);}
it('keeps normal text, secondary text and primary buttons readable in both themes',()=>{
 for(const t of Object.values(themes)){
  for(const [text,bg] of [[t.text,t.surface],[t.text,t.card],[t.text,t.selection],[t.muted,t.surface],[t.muted,t.card],[t.accent,t.surface],[t.onAccent,t.accent],[t.muted,t.selection],[t.accent,t.selection],[t.success,t.successSurface],[t.danger,t.dangerSurface],[t.warning,t.warningSurface]])assert.ok(contrast(text,bg)>=4.5,`${text} on ${bg}`);
  assert.ok(contrast(t.controlLine,t.card)>=3);assert.ok(contrast(t.accent,t.selection)>=3);
 }
});
