import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {createSourceArchive,inspectSourceArchive} from '../../Web/scripts/release-archive.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url));
const version=JSON.parse(fs.readFileSync(path.join(root,'Mobil/package.json'),'utf8')).version;
const output=path.join(root,'Mobil',`nudge-full-source-${version}.zip`);
if(fs.existsSync(output))throw Error('The versioned source archive already exists; do not overwrite it.');
const hash=data=>createHash('sha256').update(data).digest('hex');
const entries=[];
const forbiddenValues=[];
for(const name of ['.env.local','.env.staging.local']){
 const file=path.join(root,'Web',name);
 if(!fs.existsSync(file))continue;
 for(const line of fs.readFileSync(file,'utf8').split(/\r?\n/)){
  const match=/^([A-Z0-9_]+)=(.*)$/.exec(line);
  if(!match||match[1].startsWith('NEXT_PUBLIC_')||!/(SECRET|SERVICE_ROLE|SERVICE_ACCOUNT|PASSWORD|TOKEN|API_KEY)/.test(match[1]))continue;
  const value=match[2].trim().replace(/^(['"])(.*)\1$/,'$2');
  if(value.length>=16)forbiddenValues.push(value);
  if(match[1]==='FCM_SERVICE_ACCOUNT_JSON'){
   const credential=JSON.parse(value);
   if(typeof credential.private_key!=='string')throw Error('Cannot safely inspect sender configuration.');
   forbiddenValues.push(credential.private_key);
  }
 }
}
const skippedDirectories=new Set(['.git','.local','.next','.expo','.playwright-runtime','node_modules','android','dist','release','test-results','playwright-report']);
function collect(relative){
 const file=path.join(root,relative),stat=fs.lstatSync(file);
 if(stat.isSymbolicLink())throw Error('Source symlink requires review: '+relative);
 if(stat.isDirectory()){
  if(skippedDirectories.has(path.basename(file))||path.basename(file).startsWith('audit-'))return;
  for(const name of fs.readdirSync(file).sort())collect(`${relative}/${name}`);
  return;
 }
 const base=path.basename(file);
 if(base.endsWith('.tsbuildinfo')||/\.(?:zip|apk|aab|log)$/.test(base))return;
 if(base.startsWith('.env')&&base!=='.env.example')return;
 if(relative.startsWith('Mobil/design/evidence/'))return;
 const data=fs.readFileSync(file);
 if(/\.(?:keystore|jks|pem|key|p12|pfx|dump|bak)$/.test(base)||/(?:^|[._-])(?:credentials|secrets|storage-state|auth-state)(?:[._-]|$)/i.test(base))throw Error('Private source filename requires review: '+relative);
 entries.push({name:relative,data});
}
collect('Web');
collect('Mobil');
for(const name of ['launch','onboarding','preview-result','notification-permission']){
 const relative=`Mobil/design/evidence/native-${version}-${name}.png`;
 entries.push({name:relative,data:fs.readFileSync(path.join(root,relative))});
}
entries.push({name:'Mobil/dist/latest-preview.json',data:fs.readFileSync(path.join(root,'Mobil/dist/latest-preview.json'))});
entries.sort((a,b)=>a.name.localeCompare(b.name));
const inventory={
 version,notice:'Complete public source for the sibling Web and Mobil projects, not a private deployment backup. Excludes environments, credentials, sessions, .local, dependencies, caches, generated Android, APK/AAB and old binary evidence. Android regenerates through the preserved Expo configuration and plugins.',
 privateEnvironmentValueFound:false,
 files:entries.map(({name,data})=>({path:name,bytes:data.length,sha256:hash(data)})),
};
entries.push({name:'SOURCE-INVENTORY.json',data:Buffer.from(JSON.stringify(inventory,null,2)+'\n')});
const archive=createSourceArchive(entries,forbiddenValues);
const names=inspectSourceArchive(archive);
if(names.length!==entries.length||entries.some(entry=>!names.includes(entry.name)))throw Error('Archive inventory mismatch.');
for(const item of inventory.files){
 const source=fs.readFileSync(path.join(root,item.path));
 if(source.length!==item.bytes||hash(source)!==item.sha256)throw Error('Source changed while packaging: '+item.path);
}
fs.writeFileSync(output,archive,{flag:'wx'});
const written=fs.readFileSync(output);
if(hash(written)!==hash(archive)||inspectSourceArchive(written).length!==entries.length)throw Error('Written archive verification failed.');
console.log(JSON.stringify({file:output,version,entries:names.length,bytes:written.length,sha256:hash(written),privateEnvironmentValueFound:false,inventoryVerified:true},null,2));
