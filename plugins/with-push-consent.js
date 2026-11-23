const {withAndroidManifest,AndroidConfig}=require('expo/config-plugins');

// getDevicePushTokenAsync explicitly requests a token after opt-in. Keep Firebase
// from generating one during anonymous onboarding or recreating it after opt-out.
module.exports=config=>{
 // Android 13+ only shows notifications when POST_NOTIFICATIONS is declared in
 // the manifest. The plugin does not add it, and an undeclared permission is
 // reported as already granted, so the allow prompt would never appear.
 config=AndroidConfig.Permissions.withPermissions(config,['android.permission.POST_NOTIFICATIONS']);
 return withAndroidManifest(config,result=>{
  const application=AndroidConfig.Manifest.getMainApplicationOrThrow(result.modResults);
  for(const name of ['firebase_messaging_auto_init_enabled','firebase_analytics_collection_enabled']){
   AndroidConfig.Manifest.addMetaDataItemToMainApplication(application,name,'false');
  }
  return result;
 });
};
