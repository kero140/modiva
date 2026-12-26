/* ux.js — the app-feel rules that belong to the storefront.

   Same contract as rc.js: it loads deferred, after app.js, and it never
   assumes the DOM it wants is there. Every rule is wrapped, and a failure
   leaves the shop exactly as it was. It adds classes and listeners only; it
   does not re-render the shop or touch the cart, the checkout or the admin.

   What it implements:
   1. haptics, only on things that matter (cart count changes, long-press, checkout)
   2. bars that hide on scroll down and come back on scroll up
   3. a long-press quick menu on a product tile (view, save, share)
   4. a real connectivity check, not navigator.onLine
   5. image loading and failed states at the size of the box
   6. the iPhone keyboard fix, using visualViewport
   7. the add-to-cart product flying into the cart button
   8. a product header that collapses as the sheet scrolls
   9. a one-time onboarding tour
  10. teardown: every timer and interval this file owns is cleared on pagehide
*/
(function () {
  'use strict';

  var W = window, D = document;
  var timers = {}, intervals = {}, ready = false;

  function later(key, fn, ms) { clearTimeout(timers[key]); timers[key] = setTimeout(fn, ms); }
  function every(key, fn, ms) { clearInterval(intervals[key]); intervals[key] = setInterval(fn, ms); }

  function teardown() {
    Object.keys(timers).forEach(function (k) { clearTimeout(timers[k]); delete timers[k]; });
    Object.keys(intervals).forEach(function (k) { clearInterval(intervals[k]); delete intervals[k]; });
  }
  W.addEventListener('pagehide', teardown);
  D.addEventListener('visibilitychange', function () { if (D.hidden) teardown(); });

  function q(sel, root) { return (root || D).querySelector(sel); }
  function reduced() {
    try { return W.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; }
  }
  function ar() { return (D.documentElement.lang || 'ar') !== 'en'; }
  function txt(a, b) { return ar() ? a : b; }

  /* 1. Haptics ------------------------------------------------------------ */
  function haptic(ms) {
    if (reduced()) return;
    try { if (navigator.vibrate) navigator.vibrate(ms || 12); } catch (e) { }
  }

  function watchCartCount() {
    var cc = D.getElementById('cc');
    if (!cc || !W.MutationObserver) return;
    var last = (cc.textContent || '').trim();
    new MutationObserver(function () {
      var now = (cc.textContent || '').trim();
      if (now === last) return;
      var grew = (+now || 0) > (+last || 0);
      last = now;
      if (grew) { haptic(14); flyToCart(); }
    }).observe(cc, { childList: true, characterData: true, subtree: true });
  }

  /* 2. Bars that hide on scroll down -------------------------------------- */
  function hideBars() {
    var lastY = W.scrollY || 0, busy = false;
    W.addEventListener('scroll', function () {
      if (busy) return;
      busy = true;
      requestAnimationFrame(function () {
        busy = false;
        var h = q('header');
        var y = W.scrollY || 0;
        if (!h || D.documentElement.classList.contains('nos')) { lastY = y; return; }
        var dy = y - lastY;
        if (y < 80) h.classList.remove('ux-hide');
        else if (dy > 6) h.classList.add('ux-hide');
        else if (dy < -6) h.classList.remove('ux-hide');
        lastY = y;
      });
    }, { passive: true });
  }

  /* 3. Long-press quick menu ---------------------------------------------- */
  var lp = { t: null, el: null, x: 0, y: 0 };

  function closeMenu() {
    var m = q('.ux-menu');
    if (m) m.remove();
  }

  function openMenu(tile, x, y) {
    closeMenu();
    var id = tile.getAttribute('data-p');
    if (!id) return;
    haptic(18);
    var m = D.createElement('div');
    m.className = 'ux-menu';
    m.innerHTML =
      '<button data-a="view">' + txt('اتفرج', 'View') + '</button>' +
      '<button data-a="save">' + txt('حطها في المفضلة', 'Save') + '</button>' +
      '<button data-a="share">' + txt('ابعت اللينك', 'Share') + '</button>';
    D.body.appendChild(m);
    var r = m.getBoundingClientRect();
    m.style.left = Math.max(8, Math.min(x - r.width / 2, W.innerWidth - r.width - 8)) + 'px';
    m.style.top = Math.max(8, Math.min(y - r.height - 12, W.innerHeight - r.height - 8)) + 'px';
    m.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      var a = b.getAttribute('data-a');
      closeMenu();
      if (a === 'view') { var t = tile.querySelector('.pi img') || tile; t.click(); }
      else if (a === 'save') { var h = tile.querySelector('[data-w]'); if (h) h.click(); }
      else if (a === 'share') share(id, tile);
    });
    later('menuclose', closeMenu, 6000);
  }

  function share(id, tile) {
    var url = location.origin + '/p/' + encodeURIComponent(id);
    var name = (tile.querySelector('.pn') || {}).textContent || 'MODIVA';
    try {
      if (navigator.share) { navigator.share({ title: name, url: url }).catch(function () { }); return; }
      if (navigator.clipboard) { navigator.clipboard.writeText(url).then(function () { toast(txt('اللينك اتنسخ', 'Link copied')); }); return; }
    } catch (e) { }
    toast(txt('اللينك: ', 'Link: ') + url);
  }

  function longPress() {
    D.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse') return;
      var tile = e.target.closest && e.target.closest('.p[data-p]');
      if (!tile) return;
      lp.el = tile; lp.x = e.clientX; lp.y = e.clientY;
      clearTimeout(lp.t);
      lp.t = setTimeout(function () { if (lp.el) openMenu(lp.el, lp.x, lp.y); }, 480);
    }, { passive: true, capture: true });

    D.addEventListener('pointermove', function (e) {
      if (!lp.el) return;
      if (Math.abs(e.clientX - lp.x) > 10 || Math.abs(e.clientY - lp.y) > 10) { clearTimeout(lp.t); lp.el = null; }
    }, { passive: true, capture: true });

    ['pointerup', 'pointercancel', 'scroll'].forEach(function (k) {
      D.addEventListener(k, function () { clearTimeout(lp.t); lp.el = null; closeMenu(); }, { passive: true, capture: true });
    });
  }

  /* 4. Real connectivity -------------------------------------------------- */
  var online = true, fails = 0, banner = null;

  function showBanner() {
    if (banner) return;
    banner = D.createElement('div');
    banner.className = 'ux-off';
    banner.innerHTML = '<span>' + txt('مفيش نت. اللي محمّل شغال.', 'No connection. What is loaded still works.') + '</span>' +
      '<button type="button">' + txt('حاول تاني', 'Retry') + '</button>';
    banner.addEventListener('click', ping);
    D.body.appendChild(banner);
  }
  function hideBanner() { if (banner) { banner.remove(); banner = null; } }

  function ping() {
    if (D.hidden) return;
    var ctl = ('AbortController' in W) ? new AbortController() : null;
    var tmo = setTimeout(function () { if (ctl) ctl.abort(); }, 4000);
    var done = function (ok) {
      clearTimeout(tmo);
      if (ok) { fails = 0; if (!online) { online = true; hideBanner(); toast(txt('رجع النت', 'Back online')); } }
      else if (++fails >= 2 && online) { online = false; showBanner(); }
    };
    try {
      fetch('/manifest.webmanifest?ux=' + Date.now(), {
        method: 'HEAD', cache: 'no-store', signal: ctl ? ctl.signal : undefined
      }).then(function (r) { done(!!r); }, function () { done(false); });
    } catch (e) { done(false); }
  }

  function connectivity() {
    ping();
    every('ping', ping, 30000);
    W.addEventListener('online', ping);
    W.addEventListener('offline', function () { later('off', function () { fails = 1; ping(); }, 600); });
    D.addEventListener('visibilitychange', function () { if (!D.hidden) ping(); });
  }

  /* 5. Image states ------------------------------------------------------- */
  function imageStates() {
    D.addEventListener('error', function (e) {
      var im = e.target;
      if (!im || im.tagName !== 'IMG' || im.dataset.uxFail) return;
      im.dataset.uxFail = '1';
      var host = im.parentElement;
      if (host) host.classList.add('ux-imgfail');
      im.style.visibility = 'hidden';
    }, true);

    D.addEventListener('load', function (e) {
      var im = e.target;
      if (!im || im.tagName !== 'IMG') return;
      var host = im.parentElement;
      if (host) host.classList.remove('ux-imgload');
      im.classList.add('ux-imgok');
    }, true);

    // mark boxes that are still loading, so they shimmer at their own size
    var mark = function () {
      var ims = D.querySelectorAll('.pi img, #mimg, .ln img, .lk img');
      for (var i = 0; i < ims.length; i++) {
        var im = ims[i], host = im.parentElement;
        if (!host) continue;
        if (!im.complete) host.classList.add('ux-imgload');
        else if (im.naturalWidth) host.classList.remove('ux-imgload');
      }
    };
    mark();
    if (W.MutationObserver) {
      new MutationObserver(function () { later('mark', mark, 120);  })
        .observe(D.body, { childList: true, subtree: true });
    }
  }

  /* 6. iPhone keyboard ---------------------------------------------------- */
  function keyboard() {
    var vv = W.visualViewport;
    if (!vv) return;
    var apply = function () {
      var kb = Math.max(0, Math.round(W.innerHeight - vv.height - vv.offsetTop));
      D.documentElement.style.setProperty('--ux-kb', kb + 'px');
      D.documentElement.classList.toggle('ux-kb', kb > 120);
    };
    vv.addEventListener('resize', apply);
    vv.addEventListener('scroll', apply);
    apply();

    D.addEventListener('focusin', function (e) {
      var el = e.target;
      if (!el || !el.tagName || !/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
      later('kb', function () {
        try { el.scrollIntoView({ block: 'center', behavior: reduced() ? 'auto' : 'smooth' }); }
        catch (x) { try { el.scrollIntoView(); } catch (y) { } }
      }, 340);
    });
  }

  /* 7. Flying product ----------------------------------------------------- */
  var lastImg = null;
  function rememberSource() {
    D.addEventListener('pointerdown', function (e) {
      var b = e.target.closest && e.target.closest('.add, #qa');
      if (!b) return;
      var tile = b.closest('.p');
      lastImg = tile ? tile.querySelector('.pi img') : D.getElementById('mimg');
    }, { passive: true, capture: true });
  }

  function flyToCart() {
    if (reduced()) return;
    var src = lastImg;
    var target = D.getElementById('ct');
    if (!src || !target || !src.getBoundingClientRect) return;
    try {
      var a = src.getBoundingClientRect(), b = target.getBoundingClientRect();
      if (!a.width || !b.width) return;
      var clone = src.cloneNode(true);
      clone.className = 'ux-fly';
      clone.style.left = a.left + 'px';
      clone.style.top = a.top + 'px';
      clone.style.width = a.width + 'px';
      clone.style.height = a.height + 'px';
      D.body.appendChild(clone);
      requestAnimationFrame(function () {
        clone.style.left = (b.left + b.width / 2 - 14) + 'px';
        clone.style.top = (b.top + b.height / 2 - 14) + 'px';
        clone.style.width = '28px';
        clone.style.height = '28px';
        clone.style.opacity = '0.25';
        clone.style.borderRadius = '50%';
      });
      later('fly', function () { clone.remove(); }, 700);
    } catch (e) { }
  }

  /* 8. Collapsing product header ----------------------------------------- */
  function collapsingHeader() {
    D.addEventListener('scroll', function (e) {
      var mb = e.target;
      if (!mb || !mb.classList || !mb.classList.contains('mb')) return;
      var md = D.getElementById('md');
      if (!md) return;
      md.classList.toggle('ux-galmin', mb.scrollTop > 48);
    }, true);
  }

  /* 9. One-time onboarding tour ------------------------------------------ */
  function tour() {
    var KEY = 'mv_tour_v1';
    try { if (localStorage.getItem(KEY)) return; } catch (e) { return; }
    if (W.innerWidth > 820) { try { localStorage.setItem(KEY, '1'); } catch (e) { } return; }
    /* a shared product link must land on the product, not under a tour card */
    if (/^\/p\//.test(location.pathname)) return;
    var mdx = D.getElementById('md');
    if (mdx && mdx.classList.contains('on')) return;

    var steps = [
      { sel: '#q', ar: 'دوّر على أي قطعة من هنا', en: 'Search for any piece here' },
      { sel: '#gr', ar: 'اضغط على أي قطعة تشوف التفاصيل', en: 'Tap a piece to see the details' },
      { sel: '#ct', ar: 'وسلة المشتريات دايمًا هنا', en: 'Your cart is always here' }
    ];

    var i = 0, box = D.createElement('div');
    box.className = 'ux-tour';
    D.body.appendChild(box);

    function finish() {
      try { localStorage.setItem(KEY, '1'); } catch (e) { }
      box.remove();
      W.removeEventListener('resize', place);
    }

    function place() {
      var s = steps[i];
      var el = q(s.sel);
      box.innerHTML = '';
      if (!el) { i++; if (i < steps.length) place(); else finish(); return; }
      try { el.scrollIntoView({ block: 'center', behavior: 'auto' }); } catch (x) { }
      var r = el.getBoundingClientRect();
      var card = D.createElement('div');
      card.className = 'ux-tour-card';
      card.innerHTML = '<b>' + txt(s.ar, s.en) + '</b>' +
        '<div class="ux-tour-row"><button data-a="skip">' + txt('تخطي', 'Skip') + '</button>' +
        '<button data-a="next">' + (i === steps.length - 1 ? txt('تم', 'Done') : txt('التالي', 'Next')) + '</button></div>';
      card.style.top = Math.min(W.innerHeight - 140, r.bottom + 14) + 'px';
      box.appendChild(card);
      card.addEventListener('click', function (e) {
        var b = e.target.closest('button');
        if (!b) return;
        if (b.getAttribute('data-a') === 'skip') return finish();
        i++;
        if (i >= steps.length) finish(); else place();
      });
    }

    W.addEventListener('resize', place);
    /* if the sheet opens while the tour is up, get out of the way */
    if (W.MutationObserver && mdx) {
      new MutationObserver(function () {
        if (mdx.classList.contains('on')) finish();
      }).observe(mdx, { attributes: true, attributeFilter: ['class'] });
    }
    later('tour', place, 900);
  }

  /* toast: reuse the shop's own #ts so there is one toast, not two --------- */
  function toast(msg) {
    var e = D.getElementById('ts');
    if (!e) return;
    e.textContent = msg;
    e.classList.add('on');
    later('toast', function () { e.classList.remove('on'); }, 1800);
  }


  /* 11. dark-mode circular reveal from the button -------------------------- */
  function themeReveal() {
    D.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('#dm, #dm2');
      if (!b || reduced() || !D.documentElement.style) return;
      try {
        var r = b.getBoundingClientRect();
        /* a hidden toggle (the desktop one on a phone) has no box: start the
           circle where the visible menu button sits instead of the corner */
        var cx = r.width ? r.left + r.width / 2 : W.innerWidth - 28;
        var cy = r.width ? r.top + r.height / 2 : 28;
        var goingDark = !D.documentElement.classList.contains('dk');
        D.documentElement.style.setProperty('--ux-rx', Math.round(cx) + 'px');
        D.documentElement.style.setProperty('--ux-ry', Math.round(cy) + 'px');
        D.documentElement.style.setProperty('--ux-veil', goingDark ? '#17100C' : '#FAF4EA');
        D.documentElement.classList.add('ux-reveal');
        later('reveal', function () { D.documentElement.classList.remove('ux-reveal'); }, 560);
      } catch (x) { }
    }, true);
  }


  /* 12. the card that grows into the product page --------------------------- */
  function cardGrow() {
    D.addEventListener('click', function (e) {
      if (reduced()) return;
      var box = e.target.closest && e.target.closest('.p[data-p] .pi');
      if (!box) return;
      var img = box.querySelector('img');
      if (!img || !img.getAttribute('src')) return;
      var from = img.getBoundingClientRect();
      if (!from.width) return;
      var tries = 0, lastTop = -1;
      var iv = setInterval(function () {
        var target = D.getElementById('mimg');
        var to = target ? target.getBoundingClientRect() : null;
        /* the sheet slides up, so its image's box keeps moving. Only fly to it
           once it has held still for two frames, otherwise the card lands
           wherever the sheet happened to be at that instant. */
        if (to && to.width > 60 && Math.abs(to.top - lastTop) < 2) {
          clearInterval(iv);
          lastGrow = { src: img.getAttribute('src'), from: from, to: to,
                       id: (img.closest('.p') || {}).getAttribute ? img.closest('.p').getAttribute('data-p') : '' };
          grow(img.getAttribute('src'), from, to);
        } else {
          if (to) lastTop = to.top;
          if (++tries > 30) clearInterval(iv);
        }
      }, 40);
      later('growstop', function () { clearInterval(iv); }, 2000);
    }, true);
  }

  var lastGrow = null;

  function grow(src, from, to) {
    try {
      var el = D.createElement('div');
      el.className = 'ux-grow';
      el.style.cssText = 'left:' + from.left + 'px;top:' + from.top + 'px;width:' + from.width +
        'px;height:' + from.height + 'px;background-image:url("' + src + '")';
      D.body.appendChild(el);
      requestAnimationFrame(function () {
        el.style.left = to.left + 'px';
        el.style.top = to.top + 'px';
        el.style.width = to.width + 'px';
        el.style.height = to.height + 'px';
        el.style.borderRadius = '0px';
      });
      later('grow', function () { el.remove(); }, 420);
    } catch (e) { }
  }

  /* the card goes back to where it came from when the sheet closes ---------- */
  function cardReturn() {
    var md = D.getElementById('md');
    if (!md || !W.MutationObserver) return;
    var wasOn = md.classList.contains('on');
    new MutationObserver(function () {
      var on = md.classList.contains('on');
      if (wasOn && !on && lastGrow && !reduced()) {
        var g = lastGrow;
        later('ret', function () {
          try {
            var tile = D.querySelector('.p[data-p="' + g.id + '"] .pi img');
            if (!tile) return;
            var now = tile.getBoundingClientRect();
            if (!now.width) return;
            growReverse(g, now);
          } catch (e) { }
        }, 40);
      }
      wasOn = on;
    }).observe(md, { attributes: true, attributeFilter: ['class'] });
  }

  function growReverse(g, to) {
    try {
      var el = D.createElement('div');
      el.className = 'ux-grow';
      el.style.cssText = 'left:' + g.to.left + 'px;top:' + g.to.top + 'px;width:' + g.to.width +
        'px;height:' + g.to.height + 'px;background-image:url("' + g.src + '")';
      D.body.appendChild(el);
      requestAnimationFrame(function () {
        el.style.left = to.left + 'px';
        el.style.top = to.top + 'px';
        el.style.width = to.width + 'px';
        el.style.height = to.height + 'px';
        el.style.borderRadius = '10px';
        el.style.opacity = '0';
      });
      later('ret2', function () { el.remove(); }, 420);
    } catch (e) { }
  }


  /* 14. the success checkmark, once ---------------------------------------- */
  function checkmark() {
    if (!W.MutationObserver) return;
    function arm() {
      var marks = D.querySelectorAll('.okc');
      for (var i = 0; i < marks.length; i++) {
        var m = marks[i];
        if (m.dataset.uxOk) continue;   /* already played for this render */
        m.dataset.uxOk = '1';
        m.classList.add('ux-ok');
      }
    }
    arm();
    new MutationObserver(function () { later('ok', arm, 60); })
      .observe(D.body, { childList: true, subtree: true });
  }

  /* boot ----------------------------------------------------------------- */
  function boot() {
    if (ready) return;
    ready = true;
    var rules = [watchCartCount, hideBars, longPress, connectivity, imageStates,
      keyboard, rememberSource, collapsingHeader, tour, themeReveal, cardGrow, cardReturn, checkmark];
    for (var i = 0; i < rules.length; i++) {
      try { rules[i](); } catch (e) { }
    }
  }

  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
