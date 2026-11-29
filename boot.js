// Starts the app, hands off from the opening screen, and registers the offline service worker.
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
