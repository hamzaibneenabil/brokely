/* Brokely web (PWA) layer: service worker, install prompt, updates.
   The APK build does not include this file. */
(function () {
  const rerender = () => { if (typeof render === 'function') render(); };
  window.__brokelyInstall = null;
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    window.__brokelyInstall = e;
    if (typeof view !== 'undefined' && view === 'you') rerender();
  });
  window.addEventListener('appinstalled', () => {
    window.__brokelyInstall = null;
    if (typeof toast === 'function') toast('Brokely installed — find it on your home screen');
    rerender();
  });
  window.brokelyInstall = async function () {
    const e = window.__brokelyInstall;
    if (e) { e.prompt(); await e.userChoice; window.__brokelyInstall = null; rerender(); return; }
    toast(/iphone|ipad/i.test(navigator.userAgent)
      ? 'Tap Share, then "Add to Home Screen"'
      : 'Use your browser menu: "Install app" / "Add to Home Screen"');
  };
  window.brokelyInstalled = function () {
    return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  };
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').then(reg => {
        reg.addEventListener('updatefound', () => {
          const sw = reg.installing;
          if (!sw) return;
          sw.addEventListener('statechange', () => {
            if (sw.state === 'installed' && navigator.serviceWorker.controller) {
              if (typeof toast === 'function') toast('Update ready for Brokely', () => {
                sw.postMessage('SKIP_WAITING');
                setTimeout(() => location.reload(), 300);
              }, 'Update');
            }
          });
        });
      }).catch(() => { /* offline cache unavailable; app still runs */ });
    });
  }
})();
