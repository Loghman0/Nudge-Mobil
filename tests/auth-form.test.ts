import {it} from 'node:test';
import assert from 'node:assert/strict';
import {authProviderOf,authSubmitLabel,friendlyAuthError,MIN_PASSWORD_LENGTH,validateAuthFields} from '../src/auth-form';

it('validates email and password before submission',()=>{
 assert.deepEqual(validateAuthFields('signin',{email:'',password:'',confirm:''}),{email:'Enter your email address.',password:'Enter your password.'});
 assert.equal(validateAuthFields('signin',{email:'not-an-email',password:'longenough',confirm:''}).email,'Enter a valid email address.');
 assert.equal(validateAuthFields('signin',{email:'a@b.co',password:'short',confirm:''}).password,`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
 assert.deepEqual(validateAuthFields('signin',{email:' a@b.co ',password:'longenough',confirm:''}),{});
});
it('requires matching confirmation only for signup',()=>{
 assert.equal(validateAuthFields('signup',{email:'a@b.co',password:'longenough',confirm:'different'}).confirm,'Passwords do not match.');
 assert.deepEqual(validateAuthFields('signup',{email:'a@b.co',password:'longenough',confirm:'longenough'}),{});
 assert.deepEqual(validateAuthFields('signin',{email:'a@b.co',password:'longenough',confirm:'different'}),{});
 assert.equal(authSubmitLabel('signup'),'Create account');
});
it('maps provider failures to recovery copy without raw details',()=>{
 assert.equal(friendlyAuthError({code:'invalid_credentials'},'signin'),'Email or password is incorrect. Try again.');
 assert.equal(friendlyAuthError({code:'email_not_confirmed'},'signin'),'Confirm your email address before signing in. Check your inbox.');
 assert.equal(friendlyAuthError({code:'user_already_exists'},'signup'),'An account already exists for this email. Sign in instead.');
 assert.equal(friendlyAuthError({code:'over_email_send_rate_limit'},'signup'),'Email signup is temporarily limited. Continue with Google instead.');
 assert.equal(friendlyAuthError({name:'AbortError'},'signin'),'Could not reach sign-in. Check your connection and try again.');
 assert.equal(friendlyAuthError({message:'secret provider detail'},'signup'),'Could not create the account. Try again or continue with Google.');
});
it('detects the sign-in provider for reauthentication',()=>{
 assert.equal(authProviderOf({app_metadata:{provider:'google'}}),'google');
 assert.equal(authProviderOf({app_metadata:{provider:'email'}}),'email');
 assert.equal(authProviderOf({identities:[{provider:'google'}]}),'google');
 assert.equal(authProviderOf({app_metadata:{provider:'email'},identities:[{provider:'email'}]}),'email');
 assert.equal(authProviderOf({}),'other');
 assert.equal(authProviderOf(null),'other');
 assert.equal(authProviderOf(undefined),'other');
});