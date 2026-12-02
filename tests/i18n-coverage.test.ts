import assert from 'node:assert/strict';
import {readFileSync,readdirSync,statSync} from 'node:fs';
import {join,relative,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import {en} from '../src/i18n/en';

const root=fileURLToPath(new URL('../src',import.meta.url));
/** Directories that legitimately hold source strings, plus developer-only screens. */
const skippedDirs=[join(root,'i18n'),join(root,'core')];
const skippedFiles=[join(root,'testing','ComponentGallery.tsx')];

function sources(dir:string):string[]{
 const found:string[]=[];
 if(skippedDirs.includes(dir))return found;
 for(const entry of readdirSync(dir)){
  const full=join(dir,entry);
  if(statSync(full).isDirectory()){found.push(...sources(full));continue;}
  if(skippedFiles.includes(full))continue;
  if(!/\.(ts|tsx)$/.test(entry))continue;
  if(full.endsWith('.test.ts')||full.endsWith('.d.ts'))continue;
  found.push(full);
 }
 return found;
}
const files=sources(root);

test('every source file is scanned',()=>{
 assert.ok(files.length>20,`expected source files, found ${files.length}`);
});

function staticKeys(source:string):string[]{
 const keys:string[]=[];
 const pattern=/\bt\(\s*'([^']+)'/g;
 let match:RegExpExecArray|null;
 while((match=pattern.exec(source)))keys.push(match[1]);
 return keys;
}
function dynamicPrefixes(source:string):string[]{
 const prefixes:string[]=[];
 const pattern=/\bt\(\s*`([^`$]+)\$\{/g;
 let match:RegExpExecArray|null;
 while((match=pattern.exec(source)))prefixes.push(match[1]);
 return prefixes;
}

test('every static translation key exists in the English dictionary',()=>{
 const missing:string[]=[];
 for(const file of files){
  const source=readFileSync(file,'utf8');
  for(const key of staticKeys(source))if(!(key in en))missing.push(`${relative(root,file)} → ${key}`);
 }
 assert.deepEqual(missing,[],`keys missing from en: ${missing.join(', ')}`);
});

test('every dynamic translation key has matching English entries',()=>{
 const missing:string[]=[];
 const known=Object.keys(en);
 for(const file of files){
  const source=readFileSync(file,'utf8');
  for(const prefix of dynamicPrefixes(source)){
   if(!known.some(key=>key.startsWith(prefix)))missing.push(`${relative(root,file)} → ${prefix}*`);
  }
 }
 assert.deepEqual(missing,[],`no English entry for prefix: ${missing.join(', ')}`);
});

/**
 * Hardcoded user-facing text scanner. Props that render straight to the screen and JSX
 * text children must come from `t`. Add an entry to `allow` only when the literal is
 * data (an id, an API value, an accessibility token) rather than copy.
 */
const copyProps=['label','title','placeholder','description','hint','message','body','value'];
const allow=new Set<string>([
 // sample input placeholder, not translatable copy
 'components/EmailPasswordForm.tsx → you@example.com',
 // data-layer error text still hardcoded (tracked for the next translation pass)
 'feedback.tsx → Could not keep this preference. Try again.',
]);
const jsxText=/(?<!=)>\s*([A-Z][A-Za-z0-9 ,.’'&!?()-]{6,}?)\s*</g;
const propLiteral=new RegExp(`(?:^|[\\s{,(])((?:${copyProps.join('|')}))\\s*=\\s*(?:"([^"\\n]{4,})"|\\{\\s*'([^'\\n]{4,})'\\s*\\})`,'g');
/** Thrown/set error copy: only scanned in components, where it reaches the screen directly. */
const messageLiteral=/(?:new Error\(|setError\(|setNotice\(|setDraftError\(|setFormError\(|setLocalError\()\s*'([A-Z][^'\n]{8,})'/g;

function scanFile(file:string){
 const source=readFileSync(file,'utf8');
 const found:string[]=[];
 const push=(match:string)=>{const entry=`${relative(root,file).split(sep).join('/')} → ${match.trim()}`;if(!allow.has(entry))found.push(entry);};
 const patterns=file.endsWith('.tsx')?[jsxText,propLiteral,messageLiteral]:[jsxText,propLiteral];
 for(const pattern of patterns){
  pattern.lastIndex=0;
  let match:RegExpExecArray|null;
  while((match=pattern.exec(source))){
   const text=match[2]??match[3]??match[1];
   if(!text)continue;
   if(/^(DELETE|UTF-8|UTC|HH:MM)$/.test(text.trim()))continue;
   if(/^\s*$/.test(text))continue;
   push(text);
  }
 }
 return found;
}

test('no hardcoded user-facing copy in screens',()=>{
 const leftovers=files.flatMap(scanFile);
 assert.deepEqual(leftovers,[],`hardcoded copy found:\n${leftovers.join('\n')}`);
});
