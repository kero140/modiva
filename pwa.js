/* Modiva PWA glue: service worker registration, install banner, update notice.
   Loads on store pages only. Everything is wrapped so a failure here can never
   break the store. */
(function () {
  'use strict';

  var path = location.pathname.toLowerCase();
  if (path.indexOf('/mgmt') === 0 || path.indexOf('/admin') === 0 || path.indexOf('/mgmt-') === 0) return;

  var updateAsked = false;
  var installed = false;
  var DISMISS_KEY = 'modiva_pwa_hide';
  var HIDE_DAYS = 14;
  var standalone =
    (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
    window.navigator.standalone === true;

  function hiddenNow() {
    try {
      var t = +localStorage.getItem(DISMISS_KEY) || 0;
      return Date.now() - t < HIDE_DAYS * 86400000;
    } catch (e) {
      return false;
    }
  }

  function hideFor(days) {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch (e) {}
    if (days) return;
  }

  /* ---------------- styles ---------------- */
  var css =
    '.mvpwa{position:fixed;inset-inline:10px;bottom:calc(84px + env(safe-area-inset-bottom,0px));z-index:70;' +
    'display:flex;align-items:center;gap:10px;background:#FFFDF8;color:#20150F;border:1px solid #E4D6C2;' +
    'border-radius:16px;padding:10px 12px;box-shadow:0 10px 30px rgba(32,21,15,.16);' +
    'font-family:"IBM Plex Sans Arabic","Almarai",system-ui,Tahoma,Arial,sans-serif;' +
    'transform:translateY(140%);transition:transform .45s cubic-bezier(.2,.8,.2,1),opacity .3s;opacity:0}' +
    '.mvpwa.on{transform:none;opacity:1}' +
    '.mvpwa img{width:40px;height:40px;border-radius:11px;flex:0 0 auto;display:block}' +
    '.mvpwa .t{flex:1;min-width:0;line-height:1.35}' +
    '.mvpwa .t b{display:block;font-size:13.5px;font-weight:700}' +
    '.mvpwa .t span{display:block;font-size:11.5px;color:#6F5D4E;margin-top:2px}' +
    '.mvpwa .go{flex:0 0 auto;background:#C4702B;color:#fff;border:0;border-radius:999px;padding:9px 16px;' +
    'font:inherit;font-size:13px;font-weight:700;cursor:pointer}' +
    '.mvpwa .go:active{transform:scale(.97)}' +
    '.mvpwa .x{flex:0 0 auto;width:30px;height:30px;border-radius:50%;border:0;background:#F3E9D9;color:#6F5D4E;' +
    'font-size:16px;line-height:1;cursor:pointer}' +
    '.mvup{position:fixed;inset-inline:10px;bottom:calc(84px + env(safe-area-inset-bottom,0px));z-index:76;' +
    'display:flex;align-items:center;gap:10px;background:#20150F;color:#FAF4EA;border-radius:14px;padding:10px 14px;' +
    'font-family:"IBM Plex Sans Arabic","Almarai",system-ui,Tahoma,Arial,sans-serif;font-size:13px;' +
    'box-shadow:0 10px 26px rgba(32,21,15,.28);transform:translateY(160%);transition:transform .4s;opacity:0}' +
    '.mvup.on{transform:none;opacity:1}' +
    '.mvup span{flex:1;min-width:0}' +
    '.mvup button{flex:0 0 auto;background:#DFAF6B;color:#20150F;border:0;border-radius:999px;padding:8px 14px;' +
    'font:inherit;font-weight:700;cursor:pointer}' +
    '.mvpwa.hide,.mvup.hide{display:none}' +
    '.mvpwa-hbtn{padding:0;width:44px;min-width:44px}' +
    '.mvpwa-hbtn svg,.mvpwa-mitem svg{width:18px;height:18px;flex:0 0 auto}' +
    '.mvpwa-mitem{gap:8px;font-size:14px}';

  function addStyle() {
    if (document.getElementById('mvpwa-style')) return;
    var s = document.createElement('style');
    s.id = 'mvpwa-style';
    s.textContent = css;
    (document.head || document.documentElement).appendChild(s);
  }

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }

  /* ---------------- install banner ---------------- */
  var banner = null;
  var deferred = null;
  var shown = false;

  function buildBanner() {
    if (banner) return banner;
    addStyle();
    banner = el('div', 'mvpwa');
    banner.setAttribute('role', 'dialog');
    banner.setAttribute('aria-label', 'تسطيب موديفا');
    var img = el('img');
    img.src = '/icons/icon-192.png';
    img.alt = '';
    img.width = 40;
    img.height = 40;
    var t = el('div', 't', '<b>سطّب موديفا على موبايلك</b><span>تفتح أسرع من الشاشة الرئيسية</span>');
    var go = el('button', 'go', 'تسطيب');
    var x = el('button', 'x', '&#215;');
    x.setAttribute('aria-label', 'إغلاق');
    banner.appendChild(img);
    banner.appendChild(t);
    banner.appendChild(go);
    banner.appendChild(x);
    document.body.appendChild(banner);

    go.addEventListener('click', startInstall);
    x.addEventListener('click', function () {
      hideFor();
      closeBanner();
    });
    return banner;
  }

  function openBanner() {
    if (standalone || shown || hiddenNow() || !deferred) return;
    shown = true;
    var b = buildBanner();
    requestAnimationFrame(function () {
      b.classList.add('on');
    });
  }

  function closeBanner() {
    if (!banner) return;
    banner.classList.remove('on');
    setTimeout(function () {
      if (banner && !banner.classList.contains('on')) banner.classList.add('hide');
    }, 450);
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferred = e;
    refreshInstallButtons();
    setTimeout(openBanner, 2500);
  });

  window.addEventListener('appinstalled', function () {
    deferred = null;
    installed = true;
    refreshInstallButtons();
    closeBanner();
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now() + 3650 * 86400000));
    } catch (e) {}
  });

  /* Get out of the way when the cart / product sheet opens. */
  function watchOverlays() {
    var ov = document.getElementById('ov');
    var ov2 = document.getElementById('ov2');
    function sync() {
      if (!banner) return;
      var open = (ov && ov.classList.contains('on')) || (ov2 && ov2.classList.contains('on'));
      if (open) banner.classList.add('hide');
      else if (banner.classList.contains('on')) banner.classList.remove('hide');
    }
    [ov, ov2].forEach(function (n) {
      if (!n || !window.MutationObserver) return;
      new MutationObserver(sync).observe(n, { attributes: true, attributeFilter: ['class'] });
    });
  }

  /* iOS has no install prompt: a short hint instead. */
  function showIosHint(force) {
    if (!isIOSSafari() || standalone || installed) return;
    if (!force && hiddenNow()) return;
    var old = document.querySelector('.mvpwa');
    if (old && old.classList.contains('on')) return;
    if (old && old.parentNode) old.parentNode.removeChild(old);
    addStyle();
    var b = el('div', 'mvpwa');
    b.setAttribute('role', 'dialog');
    b.setAttribute('aria-label', 'تسطيب موديفا');
    var t = el(
      'div',
      't',
      '<b>سطّب موديفا على الآيفون</b><span>اضغط زر المشاركة، وبعدين «إضافة إلى الشاشة الرئيسية»</span>'
    );
    var x = el('button', 'x', '&#215;');
    x.setAttribute('aria-label', 'إغلاق');
    b.appendChild(t);
    b.appendChild(x);
    document.body.appendChild(b);
    setTimeout(function () {
      b.classList.add('on');
    }, 260);
    x.addEventListener('click', function () {
      try {
        localStorage.setItem(DISMISS_KEY, String(Date.now() + 20 * 86400000));
      } catch (e) {}
      b.classList.remove('on');
      setTimeout(function () {
        b.classList.add('hide');
      }, 450);
    });
    return b;
  }

  /* ---------------- install buttons: header + menu ---------------- */
  var ICON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M12 3.5v10.5"/><path d="M7.6 10.4 12 14.8l4.4-4.4"/><path d="M4.5 19.5h15"/></svg>';

  function isIOS() {
    var ua = navigator.userAgent || '';
    return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }

  function isIOSSafari() {
    var ua = navigator.userAgent || '';
    return isIOS() && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
  }

  /* Only true when the browser really offers an install path right now. */
  function installPossible() {
    if (standalone || installed) return false;
    return !!deferred || isIOSSafari();
  }

  function startInstall() {
    if (deferred) {
      var ev = deferred;
      deferred = null;
      closeBanner();
      try {
        ev.prompt();
        if (ev.userChoice && ev.userChoice.then) {
          ev.userChoice.then(function () { refreshInstallButtons(); }).catch(function () {});
        }
      } catch (e) {}
      refreshInstallButtons();
      return;
    }
    showIosHint(true);
  }

  function refreshInstallButtons() {
    var possible = installPossible();
    var head = document.getElementById('mvpwaBtn');
    var menu = document.getElementById('mvpwaMenuBtn');
    if (!possible) {
      if (head && head.parentNode) head.parentNode.removeChild(head);
      if (menu && menu.parentNode) menu.parentNode.removeChild(menu);
      return;
    }
    /* The store hides its dark-mode / language buttons under 861px and the
       header has no room for a fourth button there, so the header button only
       appears where those two are: the menu item covers phones. */
    var anchor = document.querySelector('header #dm') || document.querySelector('header #lg');
    var headerRoom = !!anchor && anchor.getBoundingClientRect().width > 0;
    var nr = headerRoom ? document.querySelector('header .nr') : null;
    if (!nr && head && head.parentNode) head.parentNode.removeChild(head);
    if (nr && !head) {
      var b = el('button', 'ib mvpwa-hbtn', ICON);
      b.id = 'mvpwaBtn';
      b.type = 'button';
      b.setAttribute('aria-label', 'سطّب موديفا');
      b.title = 'سطّب موديفا';
      b.addEventListener('click', startInstall);
      nr.insertBefore(b, nr.firstChild);
    }
    var mm = document.getElementById('mm');
    if (mm && !menu) {
      var m = el('button', 'ib mvpwa-mitem', ICON + '<span>سطّب موديفا</span>');
      m.id = 'mvpwaMenuBtn';
      m.type = 'button';
      m.addEventListener('click', function () {
        var mmEl = document.getElementById('mm');
        var btn = document.getElementById('mbtn');
        if (mmEl) mmEl.classList.remove('on');
        if (btn) btn.setAttribute('aria-expanded', 'false');
        startInstall();
      });
      mm.appendChild(m);
    }
  }

  /* The store re-draws its header on every state change, so keep putting the
     button back. refreshInstallButtons() writes nothing once it is there. */
  function watchHeader() {
    if (!window.MutationObserver) return;
    var timer = null;
    var obs = new MutationObserver(function () {
      if (timer) return;
      timer = setTimeout(function () {
        timer = null;
        try {
          refreshInstallButtons();
        } catch (e) {}
      }, 60);
    });
    obs.observe(document.body, { childList: true, subtree: true });
  }

  /* ---------------- update notice ---------------- */
  var updateBar = null;

  function showUpdate() {
    if (updateBar) return;
    if (banner && banner.classList.contains('on')) closeBanner();
    addStyle();
    updateBar = el('div', 'mvup', '<span>في نسخة جديدة من موديفا</span>');
    var btn = el('button', '', 'تحديث');
    updateBar.appendChild(btn);
    document.body.appendChild(updateBar);
    requestAnimationFrame(function () {
      updateBar.classList.add('on');
    });
    btn.addEventListener('click', function () {
      btn.textContent = 'ثانية…';
      updateAsked = true;
      navigator.serviceWorker.getRegistration().then(function (reg) {
        if (reg && reg.waiting) reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        else location.reload();
      });
    });
  }

  /* ---------------- service worker ---------------- */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker
        .register('/sw.js', { scope: '/' })
        .then(function (reg) {
          var last = 0;
          function check() {
            if (Date.now() - last < 10 * 60 * 1000) return;
            last = Date.now();
            reg.update().catch(function () {});
          }
          document.addEventListener('visibilitychange', function () {
            if (document.visibilityState === 'visible') check();
          });
          window.addEventListener('online', check);

          function watch(worker) {
            if (!worker) return;
            worker.addEventListener('statechange', function () {
              if (worker.state === 'installed' && navigator.serviceWorker.controller) showUpdate();
            });
          }
          watch(reg.installing);
          watch(reg.waiting);
          reg.addEventListener('updatefound', function () {
            watch(reg.installing);
          });
          if (reg.waiting && navigator.serviceWorker.controller) showUpdate();
        })
        .catch(function () {});

      /* A brand new visitor gets a controller the moment the worker activates.
         That must not reload the page; only an update the visitor asked for does. */
      var reloading = false;
      navigator.serviceWorker.addEventListener('controllerchange', function () {
        if (reloading || !updateAsked) return;
        reloading = true;
        location.reload();
      });
    });
  }

  function boot() {
    try {
      watchOverlays();
      watchHeader();
      refreshInstallButtons();
      window.addEventListener('resize', function () {
        try {
          refreshInstallButtons();
        } catch (e) {}
      });
      if (isIOSSafari()) setTimeout(function () { showIosHint(false); }, 6000);
    } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
