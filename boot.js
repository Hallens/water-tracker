// Starts the app, hands off from the opening screen, and registers the offline service worker.

// The app fills exactly the area iPhone lets the page draw in.
(function () {
  function fit() {
    var h = window.innerHeight;
    document.documentElement.style.setProperty('--wt-h', h + 'px');
    // When iPhone keeps its own strip under the page (home-screen app), the home bar line sits in that strip,
    // so the tab bar doesn't need its own room for it.
    var landscape = Math.abs(window.orientation || 0) === 90;
    var sh = landscape ? Math.min(screen.width, screen.height) : Math.max(screen.width, screen.height);
    var strip = !!window.navigator.standalone && sh - h > 20 && sh - h < 120;
    document.documentElement.classList.toggle('wt-strip', strip);
  }
  fit();
  window.addEventListener('resize', fit);
  window.addEventListener('orientationchange', function () { setTimeout(fit, 300); });
})();

// On the home screen, iPhone can leave a strip under the page that the page cannot draw in; it paints it
// with the theme color. Keep that color equal to the tab bar so the bar runs to the bottom edge.
function wtSyncThemeColor() {
  var nav = document.querySelector('.wt-root>nav');
  if (!nav) return;
  var c = getComputedStyle(nav).backgroundColor;
  if (!c || c === wtSyncThemeColor.last) return;
  wtSyncThemeColor.last = c;
  var metas = document.querySelectorAll('meta[name="theme-color"]');
  for (var i = 0; i < metas.length; i++) { metas[i].removeAttribute('media'); metas[i].setAttribute('content', c); }
}

preact.render(preact.h(Component, {}), document.getElementById('app'));
wtSyncThemeColor();
(function () {
  var root = document.querySelector('.wt-root');
  if (root && window.MutationObserver) new MutationObserver(wtSyncThemeColor).observe(root, { attributes: true, attributeFilter: ['class'] });
  try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { setTimeout(wtSyncThemeColor, 50); }); } catch (e) {}
})();

(function () {
  var el = document.getElementById('wt-splash');
  if (!el) return;
  var MIN = 1100; // long enough to see Drip blink once, short enough not to be in the way
  var ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  var waitFonts = Promise.race([ready, new Promise(function (r) { setTimeout(r, 1500); })]);
  waitFonts.then(function () {
    var left = Math.max(0, MIN - (Date.now() - (window.wtSplashStart || Date.now())));
    setTimeout(function () {
      el.classList.add('out');
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 800);
    }, left);
  });
})();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  });
}
