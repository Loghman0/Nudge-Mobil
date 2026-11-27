/* Builds the launcher, store, notification and splash bitmaps plus the mask preview
   from the brand tile in assets/mark.png. Run: node tools/make-icons.cjs */
const path=require('node:path');
const Jimp=require('jimp-compact');

const root=path.join(__dirname,'..');
const asset=name=>path.join(root,'assets',name);
const docs=name=>path.join(root,'docs',name);
const BLUE=0x355db9ff,MIST=0xf6f7f9ff;
const CANVAS=1024,SAFE=480,SHIFT=0;   // centred inside the 66dp safe zone, never touching the mask
const DENSITIES={mdpi:48,hdpi:72,xhdpi:96,xxhdpi:144,xxxhdpi:192};
const FOREGROUNDS={mdpi:108,hdpi:162,xhdpi:216,xxhdpi:324,xxxhdpi:432};
const isBlue=(r,g,b)=>b>r+40&&b>g+40;

function alphaBox(img){
 const {width,height,data}=img.bitmap;
 let minX=width,minY=height,maxX=-1,maxY=-1;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  if(data[(y*width+x)*4+3]>8){if(x<minX)minX=x;if(y<minY)minY=y;if(x>maxX)maxX=x;if(y>maxY)maxY=y;}
 }
 return maxX<0?null:{x:minX,y:minY,w:maxX-minX+1,h:maxY-minY+1};
}

/** The tile keeps its glyph in the white pixels; flood fill from the corners marks the mist outside it. */
async function loadGlyph(){
 const source=await Jimp.read(asset('mark.png'));
 const {width,height,data}=source.bitmap;
 const outside=new Uint8Array(width*height);
 const stack=[];
 const seed=(x,y)=>{const at=y*width+x;if(!outside[at]&&!isBlue(data[at*4],data[at*4+1],data[at*4+2])){outside[at]=1;stack.push(at);}};
 seed(0,0);seed(width-1,0);seed(0,height-1);seed(width-1,height-1);
 while(stack.length){
  const at=stack.pop(),x=at%width,y=(at-x)/width;
  const step=(nx,ny)=>{if(nx<0||ny<0||nx>=width||ny>=height)return;const next=ny*width+nx;
   if(!outside[next]&&!isBlue(data[next*4],data[next*4+1],data[next*4+2])){outside[next]=1;stack.push(next);}};
  step(x-1,y);step(x+1,y);step(x,y-1);step(x,y+1);
 }
 const glyph=new Jimp(width,height,0x00000000);
 glyph.scan(0,0,width,height,function(x,y,idx){
  const d=this.bitmap.data,at=y*width+x;
  const lum=(data[at*4]+data[at*4+1]+data[at*4+2])/3;
  const alpha=outside[at]?0:Math.max(0,Math.min(255,Math.round((lum-140)*(255/110))));
  d[idx]=255;d[idx+1]=255;d[idx+2]=255;d[idx+3]=alpha;
 });
 const box=alphaBox(glyph);
 if(!box)throw Error('assets/mark.png has no readable glyph.');
 return glyph.crop(box.x,box.y,box.w,box.h);
}

function fit(glyph,box){
 const scale=Math.min(box/glyph.bitmap.width,box/glyph.bitmap.height);
 return glyph.clone().resize(Math.max(1,Math.round(glyph.bitmap.width*scale)),Math.max(1,Math.round(glyph.bitmap.height*scale)));
}
function centre(canvas,image,shiftY=0){
 canvas.composite(image,Math.round((canvas.bitmap.width-image.bitmap.width)/2),Math.round((canvas.bitmap.height-image.bitmap.height)/2+shiftY));
}

const masks={
 circle:(u,v)=>u*u+v*v<=1,
 squircle:(u,v)=>Math.pow(Math.abs(u),4)+Math.pow(Math.abs(v),4)<=1,
 square:()=>true,
 teardrop:(u,v)=>(u>0&&v>0)?true:u*u+v*v<=1,
};

async function preview(launcher,glyph){
 const names=Object.keys(masks),tile=512,pad=24,label=48;
 const sheet=new Jimp(names.length*tile+(names.length+1)*pad,tile+pad*2+label,MIST);
 const layer=new Jimp(tile,tile,0x00000000);
 centre(layer,fit(glyph,SAFE*tile/CANVAS),SHIFT*tile/CANVAS);
 const lines=[];
 let font=null;
 try{font=await Jimp.loadFont(Jimp.FONT_SANS_32_BLACK);}catch{}
 for(const [at,name] of names.entries()){
  let clipped=0;
  layer.scan(0,0,tile,tile,function(x,y,idx){
   if(this.bitmap.data[idx+3]>8){
    const u=(x-tile/2)/(tile/2),v=(y-tile/2)/(tile/2);
    if(!masks[name](u,v))clipped++;
   }
  });
  const masked=launcher.clone();
  masked.scan(0,0,tile,tile,function(x,y,idx){
   const u=(x-tile/2)/(tile/2),v=(y-tile/2)/(tile/2);
   if(!masks[name](u,v)){const d=this.bitmap.data;d[idx]=0xf6;d[idx+1]=0xf7;d[idx+2]=0xf9;d[idx+3]=255;}
  });
  sheet.composite(masked,pad+at*(tile+pad),pad);
  if(font)sheet.print(font,pad+at*(tile+pad)+12,pad+tile+10,`${name.toUpperCase()} ${clipped?'CLIPPED':'OK'}`);
  lines.push(`${name}: ${clipped} glyph pixels outside the mask`);
 }
 await sheet.writeAsync(docs('icon-preview.png'));
 return lines;
}

/** Legacy launchers ignore the adaptive layers, so their bitmaps are written too. */
async function writeLauncher(glyph){
 const fs=require('node:fs');
 for(const [density,size] of Object.entries(DENSITIES)){
  const dir=path.join(root,'android/app/src/main/res',`mipmap-${density}`);
  fs.mkdirSync(dir,{recursive:true});
  for(const ext of ['webp','png'])fs.rmSync(path.join(dir,`ic_launcher.${ext}`),{force:true});
  for(const ext of ['webp','png'])fs.rmSync(path.join(dir,`ic_launcher_round.${ext}`),{force:true});
  const square=new Jimp(size,size,BLUE);
  centre(square,fit(glyph,Math.round(size*0.62)));
  await square.writeAsync(path.join(dir,'ic_launcher.png'));
  const round=new Jimp(size,size,BLUE);
  const radius=size/2,edge=0.5;
  round.scan(0,0,size,size,function(x,y,idx){
   const dx=x-radius+0.5,dy=y-radius+0.5,inside=Math.sqrt(dx*dx+dy*dy)<=radius-edge;
   if(!inside){const d=this.bitmap.data;d[idx+3]=0;}
  });
  centre(round,fit(glyph,Math.round(size*0.56)));
  await round.writeAsync(path.join(dir,'ic_launcher_round.png'));
 }
 for(const [density,size] of Object.entries(FOREGROUNDS)){
  const path2=path.join(root,`android/app/src/main/res/mipmap-${density}/ic_launcher_foreground.png`);
  fs.mkdirSync(path.dirname(path2),{recursive:true});
  await fit(glyph,Math.round(size*SAFE/CANVAS)).writeAsync(path2);
 }
}

async function main(){
 const glyph=await loadGlyph();
 const foreground=new Jimp(CANVAS,CANVAS,0x00000000);
 centre(foreground,fit(glyph,SAFE),SHIFT);
 await foreground.writeAsync(asset('adaptive-icon.png'));
 await foreground.clone().writeAsync(asset('adaptive-icon-monochrome.png'));
 const legacy=new Jimp(CANVAS,CANVAS,BLUE);
 centre(legacy,fit(glyph,580));
 await legacy.writeAsync(asset('icon.png'));
 await legacy.clone().resize(512,512).writeAsync(asset('store-icon-512.png'));
 await writeLauncher(glyph);
 const notice=new Jimp(96,96,0x00000000);
 centre(notice,fit(glyph,70));
 await notice.writeAsync(asset('notification-icon.png'));
 const mark=await Jimp.read(asset('mark.png'));
 const splash=new Jimp(1080,2340,MIST);
 centre(splash,mark.clone().resize(324,324),-320);
 await splash.writeAsync(asset('splash.png'));
 const placed=fit(glyph,SAFE);
 console.log(`glyph ${glyph.bitmap.width}x${glyph.bitmap.height}; adaptive placed ${placed.bitmap.width}x${placed.bitmap.height} on ${CANVAS} (safe zone ${SAFE}, ${(SAFE/CANVAS).toFixed(3)})`);
 for(const line of await preview(legacy.clone().resize(512,512),glyph))console.log(line);
}
main().catch(error=>{console.error(error);process.exit(1);});
