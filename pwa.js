/* PWA helpers: SW register + install prompt banner */
(function () {
  if (!('serviceWorker' in navigator)) return;

  const DISMISS_KEY = 'pwa_install_dismissed_v1';
  let deferredPrompt = null;

  function isStandalone() {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true
    );
  }

  function isIOS() {
    return /iphone|ipad|ipod/i.test(navigator.userAgent);
  }

  function dismissed() {
    try {
      return localStorage.getItem(DISMISS_KEY) === '1';
    } catch (_) {
      return false;
    }
  }

  function setDismissed() {
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch (_) {}
  }

  function ensureStyles() {
    if (document.getElementById('pwa-style')) return;
    const s = document.createElement('style');
    s.id = 'pwa-style';
    s.textContent = `
#pwaBanner{position:fixed;left:12px;right:12px;bottom:12px;z-index:300;display:none;
  background:#fff;border:1px solid rgba(15,23,34,.1);border-radius:18px;padding:14px 14px 12px;
  box-shadow:0 16px 40px rgba(15,23,34,.16);font-family:Urbanist,-apple-system,BlinkMacSystemFont,system-ui,sans-serif;color:#0f1722;
  animation:pwaIn .35s ease}
#pwaBanner.show{display:block}
@keyframes pwaIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
#pwaBanner .row{display:flex;gap:12px;align-items:flex-start}
#pwaBanner .ico{width:42px;height:42px;border-radius:999px;background:rgba(0,122,255,.1);
  color:#007aff;display:flex;align-items:center;justify-content:center;flex-shrink:0}
#pwaBanner .ico svg{width:22px;height:22px}
#pwaBanner .share{width:14px;height:14px;vertical-align:-2px}
#pwaBanner h3{font-size:.95em;margin:0 0 4px;font-weight:600}
#pwaBanner p{margin:0;font-size:.82em;color:#5b6676;line-height:1.4}
#pwaBanner .actions{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}
#pwaBanner button{border:none;border-radius:11px;padding:10px 14px;font:inherit;font-weight:500;font-size:.85em;cursor:pointer}
#pwaBanner .yes{background:#007aff;color:#fff;flex:1;min-width:120px}
#pwaBanner .no{background:rgba(0,122,255,.1);color:#007aff}
#pwaBanner .ios{background:rgba(0,122,255,.08);border:1px solid rgba(0,122,255,.2);border-radius:12px;padding:10px;margin-top:10px;font-size:.8em;color:#0f1722;line-height:1.45;display:none}
#pwaBanner .ios.show{display:block}
@media(min-width:720px){#pwaBanner{left:auto;right:18px;width:360px;bottom:18px}}
html[data-theme="dark"] #pwaBanner{background:#111722;border-color:rgba(255,255,255,.1);color:#eef3fb;box-shadow:0 16px 40px rgba(0,0,0,.5)}
html[data-theme="dark"] #pwaBanner p{color:#9aa6b8}
html[data-theme="dark"] #pwaBanner .ico,html[data-theme="dark"] #pwaBanner .no{background:rgba(10,132,255,.16);color:#0a84ff}
html[data-theme="dark"] #pwaBanner .yes{background:#0a84ff}
html[data-theme="dark"] #pwaBanner .ios{color:#eef3fb;border-color:rgba(10,132,255,.3)}
`;
    document.head.appendChild(s);
  }

  // Login-, Welcome- und Track-Gate zuerst abschließen lassen, Banner danach zeigen
  const GATE_IDS = ['loginGate', 'welcomeGate', 'trackGate'];
  let waitTimer = null;

  function gateOpen() {
    return GATE_IDS.some((id) => {
      const g = document.getElementById(id);
      return g && !g.classList.contains('hidden') && g.getClientRects().length > 0;
    });
  }

  function showWhenClear(mode) {
    clearTimeout(waitTimer);
    if (isStandalone() || dismissed()) return;
    if (gateOpen()) {
      waitTimer = setTimeout(() => showWhenClear(mode), 1000);
      return;
    }
    showBanner(mode);
  }

  function showBanner(mode) {
    if (isStandalone() || dismissed()) return;
    ensureStyles();
    let el = document.getElementById('pwaBanner');
    if (!el) {
      el = document.createElement('div');
      el.id = 'pwaBanner';
      el.innerHTML = `
        <div class="row">
          <div class="ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/></svg></div>
          <div style="flex:1;min-width:0">
            <h3>App auf dem Handy installieren?</h3>
            <p>Schneller Zugriff vom Homescreen – auch offline nutzbar.</p>
            <div class="ios" id="pwaIosHint">
              <b>iPhone / iPad:</b> Tippe auf <b>Teilen</b> <svg class="share" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m8 7 4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg> und dann
              <b>„Zum Home-Bildschirm“</b>.
            </div>
            <div class="actions">
              <button type="button" class="yes" id="pwaInstallYes">Ja, installieren</button>
              <button type="button" class="no" id="pwaInstallNo">Später</button>
            </div>
          </div>
        </div>`;
      document.body.appendChild(el);
      document.getElementById('pwaInstallNo').onclick = () => {
        setDismissed();
        el.classList.remove('show');
      };
      document.getElementById('pwaInstallYes').onclick = async () => {
        if (mode === 'ios') {
          document.getElementById('pwaIosHint').classList.add('show');
          return;
        }
        if (!deferredPrompt) {
          // fallback: show tip
          document.getElementById('pwaIosHint').textContent =
            'Im Browser-Menü „App installieren“ / „Zum Startbildschirm hinzufügen“ wählen.';
          document.getElementById('pwaIosHint').classList.add('show');
          return;
        }
        deferredPrompt.prompt();
        try {
          await deferredPrompt.userChoice;
        } catch (_) {}
        deferredPrompt = null;
        setDismissed();
        el.classList.remove('show');
      };
    }
    if (mode === 'ios') {
      document.getElementById('pwaIosHint')?.classList.add('show');
      const yes = document.getElementById('pwaInstallYes');
      if (yes) yes.textContent = 'So geht’s';
    }
    el.classList.add('show');
  }

  // Register SW (root-relative: pwa.js sits next to sw.js at the app root,
  // page-relative './sw.js' would break on pages in subfolders)
  window.addEventListener('load', () => {
    const cur = document.currentScript && document.currentScript.src;
    const swUrl =
      cur && cur.lastIndexOf('/') > 0
        ? cur.slice(0, cur.lastIndexOf('/')) + '/sw.js'
        : './sw.js';
    navigator.serviceWorker.register(swUrl).then((reg) => {
      try { reg.update(); } catch (_) {}
      // Tự động kích hoạt bản mới ngay khi tải xong
      reg.addEventListener('updatefound', () => {
        const newWorker = reg.installing;
        if (!newWorker) return;
        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            newWorker.postMessage({ type: 'SKIP_WAITING' });
          }
        });
      });
      // Nếu có worker đang waiting từ trước
      if (reg.waiting) {
        reg.waiting.postMessage({ type: 'SKIP_WAITING' });
      }
    }).catch(() => {});

    // Khi Service Worker mới tiếp quản, tự động reload để nhận code mới
    let isRefreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (isRefreshing) return;
      isRefreshing = true;
      window.location.reload();
    });

    // delay install prompt a bit so login is not blocked
    setTimeout(() => {
      if (isStandalone() || dismissed()) return;
      // On iOS show tip; on Android wait for beforeinstallprompt or learn-ready-install
      if (isIOS()) showWhenClear('ios');
    }, 2500);
  });

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
  });

  // Show after successful nickname login (app ready)
  window.addEventListener('learn-ready-install', () => {
    if (isStandalone() || dismissed()) return;
    showWhenClear(isIOS() ? 'ios' : 'android');
  });

  window.addEventListener('appinstalled', () => {
    setDismissed();
    const el = document.getElementById('pwaBanner');
    if (el) el.classList.remove('show');
  });
})();
