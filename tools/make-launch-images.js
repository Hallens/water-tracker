// Renders the opening screen to iPhone launch images (light + dark) and writes splash/launch-tags.html.
// One-time setup: npm install   (installs @resvg/resvg-js)   then: node tools/make-launch-images.js
const fs = require('fs');
const path = require('path');
const { Resvg } = require('@resvg/resvg-js');
const splash = require('../splash.js');

const root = path.join(__dirname, '..');
const out = path.join(root, 'splash');
fs.mkdirSync(out, { recursive: true });
const fontFiles = [path.join(__dirname, 'Fredoka-SemiBold.ttf'), path.join(__dirname, 'Nunito-Bold.ttf')];

// [css width, css height, pixel ratio]  (portrait)
const DEVICES = [
  [440, 956, 3], // 16 Pro Max, 17 Pro Max
  [402, 874, 3], // 16 Pro, 17, 17 Pro
  [430, 932, 3], // 14 Pro Max, 15 Plus/Pro Max, 16 Plus
  [393, 852, 3], // 14 Pro, 15, 15 Pro, 16, 16e
  [428, 926, 3], // 12/13 Pro Max, 14 Plus
  [390, 844, 3], // 12, 12 Pro, 13, 13 Pro, 14
  [375, 812, 3], // X, XS, 11 Pro, 12 mini, 13 mini
  [414, 896, 3], // XS Max, 11 Pro Max
  [414, 896, 2], // XR, 11
  [375, 667, 2]  // SE (2nd/3rd gen), 8
];

const tags = [];
for (const [w, h, r] of DEVICES) {
  for (const dark of [false, true]) {
    const name = 'launch-' + w * r + 'x' + h * r + '-' + (dark ? 'dark' : 'light') + '.png';
    const png = new Resvg(splash(w, h, dark, true), {
      fitTo: { mode: 'width', value: w * r },
      font: { fontFiles, loadSystemFonts: false, defaultFontFamily: 'Nunito' }
    }).render().asPng();
    fs.writeFileSync(path.join(out, name), png);
    tags.push('<link rel="apple-touch-startup-image" media="screen and (device-width: ' + w + 'px) and (device-height: ' + h +
      'px) and (-webkit-device-pixel-ratio: ' + r + ') and (orientation: portrait) and (prefers-color-scheme: ' + (dark ? 'dark' : 'light') +
      ')" href="splash/' + name + '">');
  }
}
fs.writeFileSync(path.join(out, 'launch-tags.html'), tags.join('\n') + '\n');
console.log('wrote', tags.length, 'launch images');
