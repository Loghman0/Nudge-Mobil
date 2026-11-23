export type AuthMode='signin'|'signup';
export const MIN_PASSWORD_LENGTH=8;
export interface AuthFieldValues{email:string;password:string;confirm:string}
export type AuthFieldErrors=Partial<Record<'email'|'password'|'confirm',string>>;
const EMAIL=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export function validateAuthFields(mode:AuthMode,values:AuthFieldValues):AuthFieldErrors{
 const errors:AuthFieldErrors={},email=values.email.trim();
 if(!email)errors.email='Enter your email address.';
 else if(!EMAIL.test(email))errors.email='Enter a valid email address.';
 if(!values.password)errors.password='Enter your password.';
 else if(values.password.length<MIN_PASSWORD_LENGTH)errors.password=`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
 if(mode==='signup'&&values.confirm!==values.password)errors.confirm='Passwords do not match.';
 return errors;
}
export function authSubmitLabel(mode:AuthMode){return mode==='signin'?'Sign in':'Create account';}
interface AuthErrorLike{code?:string;message?:string;name?:string}
/** User-facing recovery copy only; raw provider details stay out of the UI. */
export function friendlyAuthError(error:unknown,mode:AuthMode):string{
 const e=(error??{}) as AuthErrorLike,code=e.code??'',message=(e.message??'').toLowerCase();
 if(code==='invalid_credentials'||message.includes('invalid login credentials'))return 'Email or password is incorrect. Try again.';
 if(code==='email_not_confirmed'||message.includes('email not confirmed'))return 'Confirm your email address before signing in. Check your inbox.';
 if(code==='user_already_exists'||code==='email_exists'||message.includes('already registered')||message.includes('already exists'))return 'An account already exists for this email. Sign in instead.';
 if(code==='weak_password'||message.includes('weak password'))return 'Password is too weak. Use at least 8 characters.';
 if(code==='signup_disabled'||code==='email_address_not_authorized'||code==='over_email_send_rate_limit')return mode==='signup'?'Email signup is temporarily limited. Continue with Google instead.':'Too many email requests. Try again later.';
 if(code==='validation_failed'||message.includes('unable to validate email'))return 'Enter a valid email address.';
 if(e.name==='AbortError'||message.includes('network')||message.includes('fetch'))return 'Could not reach sign-in. Check your connection and try again.';
 return mode==='signup'?'Could not create the account. Try again or continue with Google.':'Could not sign in. Try again.';
}
export type AuthProvider='google'|'email'|'other';
interface AuthUserLike{app_metadata?:{provider?:string};identities?:{provider?:string}[]}
export function authProviderOf(user:AuthUserLike|null|undefined):AuthProvider{
 const providers=[user?.app_metadata?.provider,...(user?.identities??[]).map(identity=>identity.provider)].filter((value):value is string=>typeof value==='string');
 if(providers.includes('google'))return 'google';
 if(providers.includes('email'))return 'email';
 return 'other';
}