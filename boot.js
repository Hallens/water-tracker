// Starts the app and registers the offline service worker.
preact.render(preact.h(Component, {}), document.getElementById('app'));
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  });
}
