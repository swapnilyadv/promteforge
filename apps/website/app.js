// Moved out of the page so the Content-Security-Policy can forbid inline scripts.
// Install: Android and desktop Chrome/Edge offer a real install prompt; iPhone and iPad need the Share menu.
(() => {
  let deferred = null;
  const btn = document.getElementById('install');
  const iosHelp = document.getElementById('ios-help');
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  if (standalone) { btn.hidden = true; iosHelp.hidden = true; }
  else if (ios) { btn.hidden = false; btn.textContent = 'How to install'; btn.onclick = () => (iosHelp.hidden = !iosHelp.hidden); }

  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e;
    btn.hidden = false;
    btn.textContent = 'Install app';
  });
  btn.addEventListener('click', async () => {
    if (!deferred) return;
    deferred.prompt();
    await deferred.userChoice;
    deferred = null;
    btn.hidden = true;
  });
  addEventListener('appinstalled', () => { btn.hidden = true; });

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
})();
