/* Container Storage wrapper (client 9.46+). Falls back to in-memory only:
   no localStorage / IndexedDB, per the mini-tool container rules. */
(function () {
  'use strict';
  var MIN_CLIENT = 9460;
  var TIMEOUT_MS = 1500;
  var avail = null;
  var timers = {};
  var pending = {};

  function miniTool() { return window.xhs && window.xhs.miniTool; }
  function readBuildVersion(lo) {
    var env = lo && lo.miniToolEnv;
    return Number(env && env.buildVersion) || 0;
  }
  function withTimeout(p, ms) {
    return Promise.race([p, new Promise(function (resolve) { setTimeout(function () { resolve(undefined); }, ms); })]);
  }
  async function buildVersion() {
    var xhs = window.xhs;
    var v = readBuildVersion(xhs && xhs.launchOptions);
    if (v) return v;
    var mt = miniTool();
    if (!mt || typeof mt.getLaunchOptions !== 'function') return 0;
    try { return readBuildVersion(await withTimeout(mt.getLaunchOptions(), TIMEOUT_MS)); } catch (e) { return 0; }
  }
  async function available() {
    if (avail !== null) return avail;
    var mt = miniTool();
    if (!mt || typeof mt.getStorage !== 'function' || typeof mt.setStorage !== 'function') { avail = false; return avail; }
    avail = Math.floor((await buildVersion()) / 1000) >= MIN_CLIENT;
    return avail;
  }
  async function get(key) {
    try {
      if (!(await available())) return null;
      var res = await withTimeout(miniTool().getStorage({ key: key }), TIMEOUT_MS);
      if (!res || res.data == null || res.data === '') return null;
      return JSON.parse(res.data);
    } catch (e) { return null; }
  }
  function write(key) {
    if (!(key in pending)) return;
    var val = pending[key];
    delete pending[key];
    available().then(function (ok) {
      if (!ok) return;
      var s;
      try { s = JSON.stringify(val); } catch (e) { return; }
      if (typeof s !== 'string' || s.length > 900000) return;
      try {
        var p = miniTool().setStorage({ key: key, data: s });
        if (p && typeof p.catch === 'function') p.catch(function () {});
      } catch (e) { /* ignore */ }
    });
  }
  function set(key, val) {
    pending[key] = val;
    clearTimeout(timers[key]);
    timers[key] = setTimeout(function () { write(key); }, 300);
  }
  function flush() {
    Object.keys(pending).forEach(function (k) { clearTimeout(timers[k]); write(k); });
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) flush(); });
  window.addEventListener('pagehide', flush);

  window.TL = window.TL || { modules: {} };
  window.TL.store = { get: get, set: set, flush: flush, available: available };
}());
