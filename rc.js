/* rc.js — Analytics and Remote Config, loaded after first paint.

   Rules this file follows, because the store must never break for it:
   - It runs only after the page has loaded and the browser is idle, so it
     cannot delay first paint, LCP or any interaction.
   - It initialises a SECOND, named Firebase app ("modiva-flags"). acct.js keeps
     its own default app untouched, so nothing here can collide with the
     account, checkout or orders code.
   - Every step is wrapped. If the network, the CDN or the config is missing,
     the page carries on exactly as before and the flags stay at their defaults.

   What it publishes: window.MODIVA_FLAGS, plus a "modiva:flags" event on
   document carrying the same object. Read a flag with
   window.MODIVA_FLAGS.new_product_sheet or listen for the event. */
(function () {
  'use strict';

  var DEFAULTS = { new_product_sheet: false };
  var SDK = 'https://www.gstatic.com/firebasejs/13.5.1/';

  window.MODIVA_FLAGS = Object.assign({}, DEFAULTS);

  /* The visitor's own switch. It has to be true BEFORE gtag loads, which is why
     it is read here and not after: ga-disable-<id> is the documented kill switch
     and it stops every hit, not just the next one. */
  var GA_OFF = false;
  try { GA_OFF = localStorage.getItem('mv_ga_off') === '1'; } catch (e) { }
  try { window['ga-disable-G-R350MMKPYP'] = GA_OFF; } catch (e) { }

  var started = false;

  function publish(flags) {
    Object.assign(window.MODIVA_FLAGS, flags);
    try {
      document.dispatchEvent(new CustomEvent('modiva:flags', { detail: window.MODIVA_FLAGS }));
    } catch (e) { /* CustomEvent unsupported: the global is still set */ }
  }

  function start() {
    if (started) return;
    started = true;
    var cfg = window.FIREBASE_CONFIG;
    if (!cfg || !cfg.measurementId) return;

    try {
      Promise.all([
        import(SDK + 'firebase-app.js'),
        import(SDK + 'firebase-analytics.js'),
        import(SDK + 'firebase-remote-config.js')
      ]).then(function (mods) {
        var appM = mods[0], anM = mods[1], rcM = mods[2];
        var app = appM.initializeApp(cfg, 'modiva-flags');

        // Analytics: pageviews and the default GA4 events, nothing custom, no personal data.
        // Every hit is marked non-personalised (npa) and ad-personalisation signals are off.
        if (!GA_OFF) {
          try {
            var anOpts = { config: { npa: 1, allow_ad_personalization_signals: false } };
            if (anM.initializeAnalytics) anM.initializeAnalytics(app, anOpts);
            else if (anM.getAnalytics) anM.getAnalytics(app);
            /* belt and braces: keeps npa on later hits too */
            if (window.gtag) window.gtag('set', { npa: 1, allow_ad_personalization_signals: false });
          } catch (e) { }
        }

        var rc = rcM.getRemoteConfig(app);
        try {
          rc.settings = { minimumFetchIntervalMillis: 3600000, fetchTimeoutMillis: 10000 };
          rc.defaultConfig = { new_product_sheet: DEFAULTS.new_product_sheet };
        } catch (e) { }

        return rcM.fetchAndActivate(rc).then(function () {
          publish({ new_product_sheet: rc.getValue('new_product_sheet').asBoolean() });
        });
      }).catch(function () { });
    } catch (e) { }
  }

  function afterPaint() {
    if ('requestIdleCallback' in window) {
      requestIdleCallback(start, { timeout: 3000 });
    } else {
      setTimeout(start, 1200);
    }
  }

  if (document.readyState === 'complete') afterPaint();
  else window.addEventListener('load', afterPaint, { once: true });
})();
