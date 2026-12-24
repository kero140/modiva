/* err.js — sends a small beacon when the store throws. Added for error tracking (#3).
   Never blocks, never retries, at most 5 beacons per page load. */
(function () {
  if (window.__mve) return; window.__mve = 1;
  var ENDPOINT = 'https://modiva-ops.kero140.workers.dev/e', sent = 0;
  function send(msg, src, line, type) {
    try {
      if (sent >= 5 || !navigator.sendBeacon) return;
      sent++;
      navigator.sendBeacon(ENDPOINT, JSON.stringify({
        m: String(msg == null ? '' : msg).slice(0, 300),
        s: String(src == null ? '' : src).slice(0, 200),
        l: line | 0, t: type, u: location.href
      }));
    } catch (e) { }
  }
  window.addEventListener('error', function (e) {
    if (e && e.target && e.target !== window && e.target.tagName) {
      send('resource failed: ' + (e.target.src || e.target.href || ''), e.target.tagName, 0, 'resource');
    } else {
      send(e && e.message, (e && e.filename || '').split('/').pop(), e && e.lineno, 'error');
    }
  }, true);
  window.addEventListener('unhandledrejection', function (e) {
    var r = e && e.reason;
    send((r && (r.message || r)) || 'unhandled rejection', 'promise', 0, 'rejection');
  });
})();
