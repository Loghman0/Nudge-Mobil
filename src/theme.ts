import type {TextStyle} from 'react-native';
// Runtime is light-only. Dark tokens are retained for a future, separately reviewed release.
// Clean & playful: near-white cool surfaces, one coherent brand-blue primary (matches the mark),
// blue-tinted selection states, limited semantic colors. Playfulness lives in radius + motion.
const palette={
 mist:'#f6f7f9',paper:'#ffffff',paleBlue:'#e8eefb',ink:'#182230',slate:'#5b6472',line:'#e3e6ea',blue:'#355db9',
 green:'#276b47',greenWash:'#e6f3ec',red:'#b23a48',redWash:'#f9e9eb',ochre:'#8a6116',ochreWash:'#f7efdd',
 lightGreen:'#a2d5bd',darkGreen:'#233e34',lightRed:'#f1b4bc',darkRed:'#472e38',lightOchre:'#ebca91',darkOchre:'#3e3525',
 night:'#152234',deep:'#203147',deepBlue:'#283c54',bright:'#e9eef5',soft:'#bac9db',darkLine:'#4a5e76',lightBlue:'#a6bff0',white:'#ffffff',scrim:'rgba(24,34,48,0.45)',
 amber:'#e08a3c',amberWash:'#fbeede',controlLine:'#7d8695',
};
export const themes={
 light:{surface:palette.mist,card:palette.paper,pressed:palette.paleBlue,text:palette.ink,muted:palette.slate,line:palette.line,controlLine:palette.controlLine,accent:palette.blue,onAccent:palette.white,selection:palette.paleBlue,scrim:palette.scrim,success:palette.green,successSurface:palette.greenWash,danger:palette.red,dangerSurface:palette.redWash,warning:palette.ochre,warningSurface:palette.ochreWash,highlight:palette.blue,highlightSurface:palette.paleBlue,
  status:{pending:{dot:palette.amber,surface:palette.amberWash,text:palette.ochre},due:{dot:palette.blue,surface:palette.paleBlue,text:palette.blue},done:{dot:palette.green,surface:palette.greenWash,text:palette.green},skipped:{dot:palette.slate,surface:palette.line,text:palette.slate},error:{dot:palette.red,surface:palette.redWash,text:palette.red}}},
 dark:{surface:palette.night,card:palette.deep,pressed:palette.deepBlue,text:palette.bright,muted:palette.soft,line:palette.darkLine,controlLine:palette.soft,accent:palette.lightBlue,onAccent:palette.night,selection:palette.deepBlue,scrim:palette.scrim,success:palette.lightGreen,successSurface:palette.darkGreen,danger:palette.lightRed,dangerSurface:palette.darkRed,warning:palette.lightOchre,warningSurface:palette.darkOchre,highlight:palette.lightOchre,highlightSurface:palette.darkOchre,
  status:{pending:{dot:palette.lightOchre,surface:palette.darkOchre,text:palette.lightOchre},due:{dot:palette.lightBlue,surface:palette.deepBlue,text:palette.lightBlue},done:{dot:palette.lightGreen,surface:palette.darkGreen,text:palette.lightGreen},skipped:{dot:palette.soft,surface:palette.deepBlue,text:palette.soft},error:{dot:palette.lightRed,surface:palette.darkRed,text:palette.lightRed}}},
};
export type Theme=typeof themes.light;
export const layout={space:{xs:4,sm:8,md:16,lg:24,xl:32,xxl:48},radius:{small:14,control:20,card:26,pill:999},target:48,choiceHeight:64,icon:24,maxWidth:560,gutter:20,topBar:56};
export const motion={pressIn:65,pressOut:120,selection:220,shimmer:1200,tab:200,screen:300,enter:240,exit:160,pressScale:0.97,disabledOpacity:0.45};
/** The one easing curve for enters and navigation: cubic-bezier(0.2, 0, 0, 1). */
export const easeStandard=[0.2,0,0,1] as const;
export const elevation={task:'0 6px 20px rgba(44,40,35,0.10)',sheet:'0 -4px 24px rgba(44,40,35,0.14)'};
// Derived from the existing Nudge screens; one ramp for preview and signed-in UI.
export const typography={
 body:{fontSize:16,lineHeight:25},button:{fontSize:16,lineHeight:24,fontWeight:'600'},
 caption:{fontSize:14,lineHeight:22},tab:{fontSize:13,lineHeight:20},
 title:{fontSize:22,lineHeight:32,fontWeight:'600'},question:{fontSize:28,lineHeight:38,fontWeight:'600',letterSpacing:-0.4},
 hero:{fontSize:30,lineHeight:40,fontWeight:'700',letterSpacing:-0.5},
 intro:{fontSize:18,lineHeight:28},cardTitle:{fontSize:18,lineHeight:27,fontWeight:'600'},
 brand:{fontSize:22,lineHeight:30,fontWeight:'700',letterSpacing:-0.8},check:{fontSize:20,lineHeight:24},
} as const satisfies Record<string,TextStyle>;
