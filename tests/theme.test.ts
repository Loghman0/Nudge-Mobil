import assert from 'node:assert/strict';
import test from 'node:test';
import {themes,type Theme} from '../src/theme';

function luminance(hex:string){
 const channels=hex.replace('#','').match(/../g)!.map(pair=>parseInt(pair,16)/255)
  .map(value=>value<=0.03928?value/12.92:((value+0.055)/1.055)**2.4);
 return 0.2126*channels[0]+0.7152*channels[1]+0.0722*channels[2];
}
function contrast(foreground:string,background:string){
 const a=luminance(foreground),b=luminance(background);
 return (Math.max(a,b)+0.05)/(Math.min(a,b)+0.05);
}
function assertContrast(theme:Theme,label:string,foreground:string,background:string,minimum=4.5){
 const ratio=contrast(foreground,background);
 assert.ok(ratio>=minimum,`${label} contrast ${ratio.toFixed(2)} is below ${minimum}:1`);
}

for(const [name,theme] of Object.entries(themes)){
 test(`${name} theme keeps body copy readable on both surfaces`,()=>{
  assertContrast(theme,`${name} text on surface`,theme.text,theme.surface,7);
  assertContrast(theme,`${name} text on card`,theme.text,theme.card,7);
  assertContrast(theme,`${name} muted on surface`,theme.muted,theme.surface);
  assertContrast(theme,`${name} muted on card`,theme.muted,theme.card);
  assertContrast(theme,`${name} accent on surface`,theme.accent,theme.surface);
  assertContrast(theme,`${name} accent on card`,theme.accent,theme.card);
  assertContrast(theme,`${name} onAccent on accent`,theme.onAccent,theme.accent);
 });
 test(`${name} theme keeps status labels readable`,()=>{
  for(const [status,tone] of Object.entries(theme.status))assertContrast(theme,`${name} ${status}`,tone.text,tone.surface);
 });
}

test('dark surfaces share one cool hue family instead of brown blocks beside blue',()=>{
 const dark=themes.dark;
 assert.equal(dark.highlightSurface,dark.selection);
 for(const surface of [dark.surface,dark.card,dark.pressed,dark.selection,dark.highlightSurface]){
  const [red,green,blue]=surface.replace('#','').match(/../g)!.map(pair=>parseInt(pair,16));
  assert.ok(blue>=green&&green>=red,`${surface} should stay in the blue-slate family`);
 }
});
