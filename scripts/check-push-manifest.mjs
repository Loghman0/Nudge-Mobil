import {readFile} from 'node:fs/promises';
const root=new URL('../',import.meta.url);
const xml=await readFile(new URL('android/app/src/main/AndroidManifest.xml',root),'utf8');
for(const name of ['firebase_messaging_auto_init_enabled','firebase_analytics_collection_enabled']){
 const tag=xml.match(new RegExp('<meta-data\\b[^>]*android:name="'+name+'"[^>]*/?>','g'));
 if(tag?.length!==1||!tag[0].includes('android:value="false"'))throw Error('Firebase must remain opt-in: '+name);
}
// Android 13+ hides notifications unless this runtime permission is declared.
// Without it the system reports "granted" and the allow prompt never appears.
const notification=xml.match(/<uses-permission\b[^>]*android:name="android\.permission\.POST_NOTIFICATIONS"[^>]*\/>/g);
if(notification?.length!==1)throw Error('POST_NOTIFICATIONS must be declared so Android can show the allow prompt.');
// The launch window shows the Nudge background only. The React Native template
// placeholder bitmap showed a grid of circles before the app's own opening.
const styles=await readFile(new URL('android/app/src/main/res/values/styles.xml',root),'utf8');
const launch=styles.match(/<style\s+name="Theme\.App\.SplashScreen"[\s\S]*?<\/style>/)?.[0]??'';
if(!launch)throw Error('The launch theme is missing.');
if(/name="android:windowBackground"[^>]*>@drawable/.test(launch))throw Error('The launch window must not draw a placeholder bitmap.');
if(!/name="android:windowBackground"[^>]*>@color\/splashscreen_background/.test(launch))throw Error('The launch window must use the Nudge background colour.');
console.log('Generated manifest keeps Firebase opt-in, declares POST_NOTIFICATIONS and shows a plain launch window.');
