import pool from './core/onboarding.json';
import type {DiscoveryAnswerInput,DiscoveryQuestion,DiscoveryResponse} from './core/types';
import {validateDiscoveryResponse} from './core/validation';
import {buildDiscoveryInsights} from './core/observation-core';
import {previewCopy} from './preview-copy';
export {describeDiscoveryResponse} from './core/validation';
export type {DiscoveryResponse,DiscoveryQuestion} from './core/types';

/** Every question a signed-out device may ask and later claim to an account. */
export const onboardingPool:DiscoveryQuestion[]=(pool as DiscoveryQuestion[]).map(source=>{
 const copy=previewCopy[`${source.id}@${source.version}`];
 if(!copy)return source;
 if(source.choices?.length!==copy.choices.length)throw new Error('Preview wording is unavailable.');
 return {...source,prompt:copy.prompt,choices:source.choices.map((choice,index)=>({...choice,label:copy.choices[index]}))};
});
export function onboardingQuestion(id:string,version:number):DiscoveryQuestion|undefined{
 return onboardingPool.find(question=>question.id===id&&question.version===version);
}
export type PreviewAnswers=Readonly<Record<string,DiscoveryResponse>>;

/** Records one answer against the question the user actually saw. */
export function answerPreview(answers:PreviewAnswers,question:DiscoveryQuestion,response:DiscoveryResponse):PreviewAnswers{
 const parsed=validateDiscoveryResponse(question,response);
 if(!parsed.value)throw new Error(parsed.error??'Choose an answer or skip.');
 return {...answers,[question.id]:parsed.value};
}
export function previewAnswerList(answers:PreviewAnswers,questions:readonly DiscoveryQuestion[]):DiscoveryAnswerInput[]{
 return questions.flatMap(question=>{
  const response=answers[question.id];
  if(!response)return [];
  const parsed=validateDiscoveryResponse(question,response);
  return parsed.value?[{questionId:question.id,questionVersion:question.version,response:parsed.value}]:[];
 });
}
export function previewInsights(answers:PreviewAnswers,questions:readonly DiscoveryQuestion[]){
 return buildDiscoveryInsights(previewAnswerList(answers,questions),questions);
}
