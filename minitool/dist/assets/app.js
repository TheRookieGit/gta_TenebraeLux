/* Tabs + boot. Tabs work on the static page immediately; puzzle modules
   start after saved progress is read from container Storage. */
(function () {
  'use strict';
  var TL = window.TL;
  var NAMES = ['chess', 'phone', 'yard', 'toilet'];
  var TITLES = { chess: '棋盘求解', phone: '电话号码', yard: '庭院符号', toilet: '如厕礼仪' };
  var tabs = document.querySelectorAll('.tab');
  var html = document.documentElement;
  TL.current = 'chess';

  function show(name, persist) {
    if (NAMES.indexOf(name) < 0) name = 'chess';
    TL.current = name;
    Array.prototype.forEach.call(tabs, function (t) { t.setAttribute('aria-selected', String(t.dataset.view === name)); });
    NAMES.forEach(function (n) { document.getElementById('view-' + n).hidden = n !== name; });
    document.getElementById('top-title').textContent = TITLES[name];
    if (persist) { TL.store.set('tl_tab', name); window.scrollTo(0, 0); }
  }
  Array.prototype.forEach.call(tabs, function (t) {
    t.addEventListener('click', function () { TL.userPicked = true; show(t.dataset.view, true); });
  });

  /* Hide the bottom bar while the soft keyboard is up so it can't cover inputs. */
  function isField(el) { return el && (el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA'); }
  document.addEventListener('focusin', function (e) { if (isField(e.target)) html.classList.add('typing'); });
  document.addEventListener('focusout', function (e) {
    if (!isField(e.target)) return;
    setTimeout(function () { if (!isField(document.activeElement)) html.classList.remove('typing'); }, 60);
  });

  /* ---- put the title beside the host buttons; respect safe areas (getWindowInfo, 9.49+) ---- */
  /* normalise {top,left,width,height} or {top,bottom,left,right} */
  function rect(r) {
    if (!r || typeof r.top !== 'number' || typeof r.left !== 'number') return null;
    var w = typeof r.width === 'number' ? r.width : r.right - r.left;
    var h = typeof r.height === 'number' ? r.height : r.bottom - r.top;
    return w > 0 && h > 0 ? { top: r.top, left: r.left, width: w, height: h } : null;
  }
  function applyWindowInfo(info) {
    if (!info || !info.safeArea) return false;
    var ww = Number(info.windowWidth) || window.innerWidth;
    var wh = Number(info.windowHeight) || window.innerHeight;
    var safeTop = Number(info.safeArea.top) || 0;
    var mb = info.menuButtons || {};
    var list = mb.capsule ? [mb.capsule] : [mb.back, mb.me, mb.share];
    var top = Infinity, bottom = 0, padL = 14, padR = 14;
    list.forEach(function (raw) {
      var r = rect(raw);
      if (!r) return;
      top = Math.min(top, r.top); bottom = Math.max(bottom, r.top + r.height);
      if (r.left + r.width / 2 < ww / 2) padL = Math.max(padL, r.left + r.width + 10);
      else padR = Math.max(padR, ww - r.left + 10);
    });
    var s = html.style;
    if (bottom > 0) {
      s.setProperty('--nav-top', Math.round(top) + 'px');
      s.setProperty('--nav-h', Math.round(bottom - top) + 'px');
    } else {
      s.setProperty('--nav-top', Math.round(safeTop + 4) + 'px');
      s.setProperty('--nav-h', '40px');
    }
    s.setProperty('--nav-left', Math.round(padL) + 'px');
    s.setProperty('--nav-right', Math.round(padR) + 'px');
    s.setProperty('--safe-top', Math.round(safeTop) + 'px');
    var bottomInset = Math.max(0, wh - (Number(info.safeArea.bottom) || wh));
    s.setProperty('--safe-bottom', Math.round(bottomInset + 6) + 'px');
    return true;
  }
  function layoutFromHost() {
    var xhs = window.xhs, mt = xhs && xhs.miniTool;
    var lo = xhs && xhs.launchOptions;
    applyWindowInfo(lo && lo.miniToolEnv && lo.miniToolEnv.windowInfo);
    if (!mt || typeof mt.getWindowInfo !== 'function') return;
    try {
      var p = mt.getWindowInfo();
      if (p && typeof p.then === 'function') p.then(applyWindowInfo).catch(function () {});
    } catch (e) { /* keep CSS fallback */ }
  }
  layoutFromHost();
  setTimeout(layoutFromHost, 600); /* buttons may not be laid out on first frame */
  window.addEventListener('resize', function () { if (!html.classList.contains('typing')) layoutFromHost(); });

  async function boot() {
    var saved = await Promise.all(NAMES.map(function (n) { return TL.store.get('tl_' + n); }));
    var tab = await TL.store.get('tl_tab');
    NAMES.forEach(function (n, i) {
      try {
        TL.modules[n].init(saved[i]);
      } catch (e) {
        var v = document.getElementById('view-' + n);
        var p = document.createElement('p');
        p.className = 'err';
        p.textContent = '这个工具启动失败了，请退出后重新打开。';
        v.insertBefore(p, v.firstChild);
      }
    });
    if (tab && !TL.userPicked && tab !== TL.current) show(tab, false);
    html.classList.add('ready');
  }
  boot();
}());
