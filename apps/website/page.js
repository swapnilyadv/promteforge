// Moved out of the page so the Content-Security-Policy can forbid inline scripts.
if("serviceWorker" in navigator&&location.protocol.startsWith("http"))navigator.serviceWorker.register("./sw.js").catch(()=>{});

// Install button. Android and desktop Chrome/Edge install straight from the click. iPhone and iPad cannot
// install from a click (Apple allows only Share > Add to Home Screen), so a guide slides up instead, and the
// address is set to the app page while it is open, so the saved icon opens the converter, not this whole site.
(() => {
  const btn = document.getElementById('nav-install');
  const sheet = document.getElementById('sheet');
  const arrow = document.getElementById('sheet-arrow');
  const note = document.getElementById('sheet-note');
  const steps = document.getElementById('sheet-steps');
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let deferred = null;
  let originalUrl = null;
  if (standalone) { btn.hidden = true; return; }

  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; });
  addEventListener('appinstalled', () => { btn.hidden = true; });

  function openGuide() {
    if (!ios) {
      steps.innerHTML = '<li><span class="n">1</span><span>Open your browser menu <b>⋮</b> or <b>Share</b></span></li><li><span class="n">2</span><span>Choose <b>Install app</b> or <b>Add to Home Screen</b></span></li>';
      note.textContent = 'This browser does not offer one-tap install. The menu has it.';
      arrow.hidden = true;
    }
    if (ios) {
      try { originalUrl = location.href; history.replaceState(null, '', new URL('./app.html', location.href).href); } catch { /* keep the page address */ }
    }
    sheet.hidden = false;
    document.getElementById('sheet-x').focus();
  }
  function closeGuide() {
    sheet.hidden = true;
    if (originalUrl) { try { history.replaceState(null, '', originalUrl); } catch {} originalUrl = null; }
  }
  btn.addEventListener('click', async () => {
    if (deferred) { deferred.prompt(); await deferred.userChoice; deferred = null; return; }
    openGuide();
  });
  document.getElementById('sheet-x').addEventListener('click', closeGuide);
  sheet.addEventListener('click', (e) => { if (e.target === sheet) closeGuide(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sheet.hidden) closeGuide(); });
})();

if (new URLSearchParams(location.search).has('installed')) document.getElementById('setup-ok').hidden = false;
// Fonts and animated sections change the page height while it loads, so a link like /#setup lands off target.
addEventListener('load', () => {
  let target = null;
  try { target = location.hash && document.querySelector(location.hash); } catch { /* not a valid id */ }
  if (target) setTimeout(() => target.scrollIntoView({ behavior: 'instant' }), 300);
});
document.querySelectorAll('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
  const code = b.parentElement.querySelector('[data-copy-src]');
  try { await navigator.clipboard.writeText(code.textContent); b.textContent = 'Copied'; }
  catch { const r = document.createRange(); r.selectNodeContents(code); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); b.textContent = 'Press ⌘C'; }
  setTimeout(() => (b.textContent = 'Copy'), 1600);
}));
