const fs=require('node:fs');
const path=require('node:path');
const {withAndroidColors,withAndroidStyles,withDangerousMod}=require('expo/config-plugins');

module.exports=config=>{
 const background=config.splash?.backgroundColor??'#edf2f7';
 config=withAndroidColors(config,result=>{
  const resources=result.modResults.resources;
  resources.color=(resources.color??[]).filter(color=>color.$.name!=='splashscreen_background');
  resources.color.push({$:{name:'splashscreen_background'},_:background});
  return result;
 });
 config=withAndroidStyles(config,result=>{
  const styles=result.modResults.resources.style??[];
  const set=(style,name,value)=>{
   style.item=(style.item??[]).filter(item=>item.$.name!==name);
   style.item.push({$:{name},_:value});
  };
  const app=styles.find(style=>style.$.name==='AppTheme');
  const splash=styles.find(style=>style.$.name==='Theme.App.SplashScreen');
  if(!app||!splash)throw Error('Nudge Android opening themes are missing.');
  set(app,'android:windowBackground','@color/splashscreen_background');
  set(app,'android:windowLightStatusBar','true');
  // Never draw a launch bitmap. The placeholder that shipped with the React
  // Native template showed a grid of circles before the app's own opening
  // motion; the launch window is now only the Nudge background colour.
  set(splash,'android:windowBackground','@color/splashscreen_background');
  set(splash,'android:windowSplashScreenBackground','@color/splashscreen_background');
  set(splash,'android:windowSplashScreenAnimatedIcon','@drawable/nudge_transparent');
  set(splash,'android:windowSplashScreenIconBackgroundColor','@color/splashscreen_background');
  set(splash,'android:windowLightStatusBar','false');
  return result;
 });
 // The template placeholder image is not used by the Nudge launcher icon.
 // Remove it so the grid of circles can never be packaged or shown again.
 return withDangerousMod(config,['android',async config=>{
  const res=path.join(config.modRequest.platformProjectRoot,'app/src/main/res');
  fs.writeFileSync(path.join(res,'drawable/nudge_transparent.xml'),'<inset xmlns:android="http://schemas.android.com/apk/res/android"/>\n');
  fs.rmSync(path.join(res,'drawable/ic_launcher_background.xml'),{force:true});
  for(const density of ['hdpi','mdpi','xhdpi','xxhdpi','xxxhdpi'])
   fs.rmSync(path.join(res,`drawable-${density}/splashscreen_logo.png`),{force:true});
  return config;
 }]);
};
