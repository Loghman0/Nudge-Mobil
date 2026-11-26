// Derives launcher foregrounds and the opening mark from the original brand
// glyph (assets/adaptive-icon.png, extracted from mark.png by tools/make-icons.cjs).
// No glyph is redrawn here: the pixels are the brand artwork.
import {createRequire} from 'node:module';
import {writeFileSync, mkdirSync} from 'node:fs';
import {dirname, resolve} from 'node:path';

const require = createRequire(import.meta.url);
const Jimp = require('jimp-compact');

const root = resolve('.');
const source = await Jimp.read(resolve(root, 'assets/adaptive-icon.png'));
const {width, height} = source.bitmap;

// The 1024 canvas already keeps the glyph inside the adaptive-icon safe zone.
const canvases = {'mdpi': 108, 'hdpi': 162, 'xhdpi': 216, 'xxhdpi': 324, 'xxxhdpi': 432};
for (const [density, size] of Object.entries(canvases)) {
  const path = resolve(root, `android/app/src/main/res/mipmap-${density}/ic_launcher_foreground.png`);
  mkdirSync(dirname(path), {recursive: true});
  const scaled = source.clone().resize(size, size);
  await scaled.writeAsync(path);
  console.log('wrote', path, size);
}

writeFileSync(resolve(root, 'assets/adaptive-icon-foreground.png'), await source.getBufferAsync(Jimp.MIME_PNG));
console.log('wrote assets/adaptive-icon-foreground.png');

// Opening mark: same glyph, tightly framed at 90% of the canvas so the beat
// reads at the current size while keeping the real letterform.
let minX = width, minY = height, maxX = -1, maxY = -1;
const data = source.bitmap.data;
for (let y = 0; y < height; y++) {
  for (let x = 0; x < width; x++) {
    if (data[(y * width + x) * 4 + 3] > 10) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
}
const glyph = source.clone().crop(minX, minY, maxX - minX + 1, maxY - minY + 1);
const target = 512;
const fit = Math.min((target * 0.9) / glyph.bitmap.width, (target * 0.9) / glyph.bitmap.height);
glyph.resize(Math.round(glyph.bitmap.width * fit), Math.round(glyph.bitmap.height * fit));
const mark = new Jimp(target, target, 0x00000000);
mark.composite(glyph, (target - glyph.bitmap.width) >> 1, (target - glyph.bitmap.height) >> 1);
await mark.writeAsync(resolve(root, 'assets/mark-white.png'));
console.log('wrote assets/mark-white.png');
