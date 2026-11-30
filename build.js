// Builds index.html from the design-canvas source (src/Main.dc.html).
// Run: node build.js
const fs = require('fs');
const path = require('path');
const here = __dirname;
const src = fs.readFileSync(path.join(here, 'src', 'Main.dc.html'), 'utf8');

const CLIPS = {
  '2480c99c78acffe96b511bcf54b473ae': 'idle',
  '99eab85f7fe79ffb71df919f26be1ddc': 'happy',
  '14b2cab4390c732888d575a272003228': 'sleepy',
  '26cf0eb11c5ac6c02ff07354666589ab': 'thirsty',
  'c925a23a2088e1b69d309bf47b3aa2a8': 'recovering',
  '53e8f68b32e979b85fe131e69f675fb6': 'curious',
  'a3c0bc3623c332dd5874f233e1f46bd8': 'excited'
};

function between(s, a, b) {
  const i = s.indexOf(a); if (i < 0) throw new Error('missing ' + a);
  const j = s.indexOf(b, i + a.length); if (j < 0) throw new Error('missing ' + b);
  return s.slice(i + a.length, j);
}

let helmet = between(src, '<helmet>', '</helmet>');
// Fonts are bundled (fonts.css) so the app works offline.
helmet = helmet.replace(/<link[^>]*fonts\.(googleapis|gstatic)\.com[^>]*>\s*/g, '');
const styles = [...helmet.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');

let markup = between(src, '</helmet>', '</x-dc>');
let script = between(src, '<script type="text/x-dc" data-dc-script', '</script>');
script = script.slice(script.indexOf('>') + 1);

for (const [id, name] of Object.entries(CLIPS)) {
  script = script.split('/_blob/' + id).join('clips/drip-' + name + '.mp4');
  markup = markup.split('/_blob/' + id).join('clips/drip-' + name + '.mp4');
}
if (/\/_blob\//.test(script + markup)) throw new Error('an uploaded file is still referenced by /_blob/');

// iPhone only shows notifications through the service worker.
const notifyOld = "new Notification('Time for some water', { body: 'Drip is getting thirsty.' });";
if (!script.includes(notifyOld)) throw new Error('notification call changed');
script = script.replace(notifyOld,
  "if (navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.ready.then(function (r) { r.showNotification('Time for some water', { body: 'Drip is getting thirsty.', icon: 'icons/icon-192.png' }); }); else new Notification('Time for some water', { body: 'Drip is getting thirsty.' });");

// Mark the cut-out canvas live once it has drawn a frame, and nudge playback if iPhone held it back.
const keyOld = "      try { wtCutout(c, v); } catch (err) { v.classList.add('wt-clip-raw'); c.style.display = 'none'; }";
if (!script.includes(keyOld)) throw new Error('cut-out call changed');
script = script.replace(keyOld,
  "      try { wtCutout(c, v); c.classList.add('wt-live'); } catch (err) { v.classList.add('wt-clip-raw'); c.style.display = 'none'; }");
const readyOld = "      if (!v || !c || v.readyState < 2 || v.classList.contains('wt-clip-raw')) return;";
if (!script.includes(readyOld)) throw new Error('cut-out ready check changed');
script = script.replace(readyOld,
  "      var tnow = Date.now();\n" +
  "      if (v && v.paused && (!v._lastTry || tnow - v._lastTry > 1000)) { v._lastTry = tnow; try { var pp = v.play(); if (pp && pp.catch) pp.catch(function () {}); } catch (e) {} }\n" +
  "      if (v && c && !c.classList.contains('wt-live')) wtSnapShow(c, v.getAttribute('src'));\n" + readyOld);
const liveOld = "      try { wtCutout(c, v); c.classList.add('wt-live'); }";
if (!script.includes(liveOld)) throw new Error('live patch missing');
script = script.replace(liveOld, "      try { wtCutout(c, v); c.classList.add('wt-live'); wtSnapKeep(c, v); }");

// Last good frame of each Drip clip, so coming back to Today (or a video iPhone holds back) shows the current Drip at once.
script = `var WT_SNAP = {};
function wtSnapShow(c, src) {
  if (!src) return;
  var sn = WT_SNAP[src];
  if (!sn) {
    try { var u = localStorage.getItem('wt-snap:' + src); if (u) { var im = new Image(); im.src = u; WT_SNAP[src] = sn = { img: im, t: 0, saved: true }; } } catch (e) {}
  }
  if (!sn) return;
  var w = sn.img.naturalWidth !== undefined ? sn.img.naturalWidth : sn.img.width;
  if (!w) return;
  var x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); x.drawImage(sn.img, 0, 0, c.width, c.height);
  c.classList.add('wt-live');
}
function wtSnapKeep(c, v) {
  var src = v.getAttribute('src'); if (!src) return;
  var sn = WT_SNAP[src], now = Date.now(), own = sn && sn.img.getContext;
  if (own && now - sn.t < 400) return;
  var k = own ? sn.img : document.createElement('canvas');
  k.width = c.width; k.height = c.height;
  k.getContext('2d').drawImage(c, 0, 0);
  WT_SNAP[src] = sn = { img: k, t: now, saved: !!(sn && sn.saved) };
  // Keep one calm frame per clip for the next launch (early in the clip, before the end-of-clip flare).
  if (!sn.saved && v.currentTime > 0.8 && v.currentTime < 2.5) { try { localStorage.setItem('wt-snap:' + src, k.toDataURL('image/png')); sn.saved = true; } catch (e) {} }
}
` + script;

// Opening screen: launch-image tags (from tools/make-launch-images.js) and the same drawing inline.
const launchTagsFile = path.join(here, 'splash', 'launch-tags.html');
const launchTags = fs.existsSync(launchTagsFile) ? fs.readFileSync(launchTagsFile, 'utf8').trim() : '';
const splashJs = fs.readFileSync(path.join(here, 'splash.js'), 'utf8');
const splashCss = `
#wt-splash{position:fixed;inset:0;z-index:1000;pointer-events:none;transition:opacity .45s ease .2s}
#wt-splash svg{display:block;width:100%;height:100%}
#wt-splash .sp-dripwrap{transform-box:fill-box;transform-origin:50% 100%;animation:sp-bob 2.4s ease-in-out infinite}
@keyframes sp-bob{50%{transform:translateY(-6px)}}
#wt-splash .sp-lids ellipse{transform-box:fill-box;transform-origin:50% 0;transform:scaleY(0);animation:sp-blink 3.2s ease-in-out .5s infinite}
@keyframes sp-blink{0%,90%,100%{transform:scaleY(0)}94%,96%{transform:scaleY(1)}}
#wt-splash .sp-w1{animation:sp-sway 4s ease-in-out infinite alternate}
#wt-splash .sp-w2{animation:sp-sway 5.5s ease-in-out infinite alternate-reverse}
@keyframes sp-sway{to{transform:translateX(22px)}}
#wt-splash .sp-bub{transform-box:fill-box;animation:sp-rise 3.6s ease-in infinite}
#wt-splash .sp-b1{animation-delay:-.6s}#wt-splash .sp-b2{animation-delay:-1.2s}#wt-splash .sp-b3{animation-delay:-1.8s}#wt-splash .sp-b4{animation-delay:-2.4s}#wt-splash .sp-b5{animation-delay:-3s}#wt-splash .sp-b6{animation-delay:-.3s}
@keyframes sp-rise{0%{transform:translateY(0);opacity:1}100%{transform:translateY(-60px);opacity:0}}
#wt-splash .sp-sea{transition:transform .7s cubic-bezier(.3,.7,.3,1)}
#wt-splash.out{opacity:0}
#wt-splash.out .sp-sea{transform:translateY(-16%)}
#wt-splash.out .sp-dripwrap{animation:sp-hop .55s cubic-bezier(.3,1.4,.5,1) forwards}
@keyframes sp-hop{45%{transform:translateY(-24px) scale(1.04)}100%{transform:translateY(-12px) scale(1.12)}}
@media (prefers-reduced-motion: reduce){#wt-splash *{animation:none!important;transition:none!important}}
`;
const splashBoot = `<div id="wt-splash" aria-hidden="true"></div>
<script>
${splashJs}
(function () {
  var theme = 'auto';
  try { theme = (JSON.parse(localStorage.getItem('water-tracker-v2') || '{}').settings || {}).theme || 'auto'; } catch (e) {}
  var dark = theme === 'dark' || (theme !== 'light' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  var el = document.getElementById('wt-splash');
  el.innerHTML = wtSplashSVG(window.innerWidth, window.innerHeight, dark, false);
  var tc = document.querySelectorAll('meta[name="theme-color"]');
  for (var i = 0; i < tc.length; i++) { tc[i].removeAttribute('media'); tc[i].setAttribute('content', dark ? '#12293D' : '#FFFFFF'); }
  window.wtSplashStart = Date.now();
})();
</script>`;

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Water Tracker</title>
<meta name="description" content="Track your water with Drip.">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Water">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="theme-color" content="#FFFFFF" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#12293D" media="(prefers-color-scheme: dark)">
<meta name="format-detection" content="telephone=no">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" type="image/png" href="icons/icon-192.png">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<link rel="stylesheet" href="fonts.css">
<link rel="preload" href="fonts/fredoka.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="fonts/nunito.woff2" as="font" type="font/woff2" crossorigin>
${launchTags}
<style>${splashCss}
html,body{margin:0;height:100%;background:#EAF8FF;overscroll-behavior:none;-webkit-text-size-adjust:100%}
@media (prefers-color-scheme: dark){html,body{background:#0B1C2B}}
/* Behind the app, use the tab bar's color: anything iPhone shows below the app then reads as part of the bar. */
html:has(.wt-root){background:#FFFFFF}
html:has(.wt-root.t-dark){background:#12293D}
@media (prefers-color-scheme: dark){html:has(.wt-root.t-auto){background:#12293D}}
html:has(.wt-root) body{background:transparent}
body{-webkit-tap-highlight-color:transparent}
html,body{position:fixed;top:0;left:0;right:0;height:var(--wt-h,100dvh);overflow:hidden}
#app>.wt-root{position:fixed!important;top:0!important;left:0!important;right:0!important;bottom:auto!important;height:var(--wt-h,100dvh)!important;max-width:none!important;margin:0!important}
.wt-root .wt-scroll{overscroll-behavior:contain;-webkit-overflow-scrolling:touch}
/* Tab bar sits on the bottom edge, with room for the home indicator. */
.wt-root>nav{margin:0!important;border-radius:26px 26px 0 0!important;border-bottom:0!important;padding:8px max(10px, env(safe-area-inset-right)) calc(8px + env(safe-area-inset-bottom)) max(10px, env(safe-area-inset-left))!important}
html.wt-strip .wt-root>nav{padding-bottom:6px!important}
html.wt-strip .wt-root>nav .wt-navind{bottom:6px!important}
.wt-root>nav .wt-navind{top:8px;bottom:calc(8px + env(safe-area-inset-bottom));left:max(10px, env(safe-area-inset-left));width:calc((100% - max(10px, env(safe-area-inset-left)) - max(10px, env(safe-area-inset-right)) - 12px) / 4)}
/* Show the drawn Drip until a clip frame has actually been drawn (e.g. Low Power Mode blocks video). */
.wt-hasclip>div:not(.wt-clipwrap){visibility:visible!important}
.wt-hasclip:has(.wt-clipc.wt-live)>div:not(.wt-clipwrap){visibility:hidden!important}
.wt-hasclip:has(.wt-clip-raw)>div:not(.wt-clipwrap){visibility:hidden!important}
.wt-clipc:not(.wt-live){visibility:hidden}
${styles}
</style>
</head>
<body>
${splashBoot}
<div id="app"></div>
<template id="wt-tpl">${markup}</template>
<script src="vendor/preact.js"></script>
<script src="runtime.js"></script>
<script>
${script}
</script>
<script src="boot.js"></script>
</body>
</html>
`;
fs.writeFileSync(path.join(here, 'index.html'), html);
console.log('index.html written', html.length, 'bytes');
