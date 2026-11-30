// Starts the app, hands off from the opening screen, and registers the offline service worker.

// On the home screen with a see-through status bar, iPhone reports a viewport that is short by the
// status bar, which leaves a strip under the tab bar. Size the app to the real screen height there.
(function () {
  function fit() {
    var h = window.innerHeight;
    if (window.navigator.standalone) {
      var landscape = Math.abs(window.orientation || 0) === 90;
      var sh = landscape ? Math.min(screen.width, screen.height) : Math.max(screen.width, screen.height);
      // Only stretch when the gap looks like the status-bar bug, not when the keyboard is open.
      if (sh > h && sh - h < 80) h = sh;
    }
    document.documentElement.style.setProperty('--wt-h', h + 'px');
  }
  fit();
  window.addEventListener('resize', fit);
  window.addEventListener('orientationchange', function () { setTimeout(fit, 300); });
})();

preact.render(preact.h(Component, {}), document.getElementById('app'));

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
