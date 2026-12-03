/* 庭院符号 — two steps: poem order → interactive courtyard map, then the bridge order.
   Symbols are drawn from the bridge photo; the same shape rotated counts as the same symbol.
   Saved state v2: { ver:2, poem:[el], bas:{basinKey:{e,s}}, pane }. */
(function () {
  'use strict';
  var TL = window.TL;
  var EL = ['金', '木', '水', '火', '土', '日', '月'];
  var OBJ = { 金: '奖杯', 木: '树枝', 水: '喷泉', 火: '火焰', 土: '花盆', 日: '日晷', 月: '月亮雕像' };
  var CUT = 'fill="none" stroke="#0b0b0a" stroke-width="1.5"';
  var SYM = {
    s1: { n: '台阶', d: '<path d="M4 35V27h8v-7h8v-7h8V5h8v30z"/>' },
    s2: { n: '双叶圆环', d: '<path fill-rule="evenodd" d="M20 15C23 9 29 5 37 4C36 11 33 17 30 21C32 31 27 37 20 37C13 37 8 31 10 21C7 17 4 11 3 4C11 5 17 9 20 15zM13 26.5A7 5.5 0 1 0 27 26.5A7 5.5 0 1 0 13 26.5z"/>' },
    s3: { n: '元宝', d: '<path fill-rule="evenodd" d="M3 37H37V31H33Q36 24 37 16Q33 19.5 27.3 19.1A9.5 9.5 0 1 0 12.7 19.1Q7 19.5 3 16Q4 24 7 31H3zM13.5 20.6A9.5 9.5 0 0 0 26.5 20.6Q20 31 13.5 20.6z"/>' },
    s4: { n: '靶心圆', d: '<circle cx="20" cy="20" r="17"/><g ' + CUT + '><path d="M20 12V3M20 28v9M26.9 16l7.8-4.5M13.1 16l-7.8-4.5M13.1 24l-7.8 4.5M26.9 24l7.8 4.5"/><circle cx="20" cy="20" r="8"/><circle cx="20" cy="20" r="5"/><circle cx="20" cy="20" r="2.2"/><path d="M11 20h18"/></g>' },
    s5: { n: '花盆', d: '<path d="M5 3l15 4 15-4-15 14z"/><rect x="5" y="19" width="30" height="8" rx="1.5"/><rect x="11" y="29" width="18" height="8" rx="1"/>' },
    s6: { n: '眼睛和双叶', d: '<path fill-rule="evenodd" d="M7 14A13 8.5 0 1 0 33 14A13 8.5 0 1 0 7 14zM9.5 16Q20 2 30.5 16Q20 9 9.5 16z"/><path fill-rule="evenodd" d="M15 21Q6 24 4 37Q15 37 20 26.5Q25 37 36 37Q34 24 25 21z"/>' },
    s7: { n: '缺口圆', d: '<path d="M36 13L19 21l17 5.5A16.5 16.5 0 1 1 36 13z"/><path d="M27 30l12 8-15-3z"/>' }
  };
  var SIDS = Object.keys(SYM);
  /* Courtyard map (viewBox 0 0 372 420) redrawn from the player's sketch.
     b = object basin; s = numbered symbol on an arch (dashed wall); a = arrow tip on the arch face.
     Basin ↔ symbol pairing follows the guide (fixed every run). */
  var BASINS = [
    { k: '靠左墙内', b: [156, 162], s: [226, 128], a: [210, 160], n: '①' },
    { k: '右墙外', b: [324, 182], s: [262, 128], a: [276, 160], n: '②' },
    { k: '石碑旁', b: [184, 364], s: [243, 172], a: [243, 200], n: '③' },
    { k: '后院', b: [243, 80], s: [243, 250], a: [243, 214], n: '④' },
    { k: '后院左边', b: [172, 86], s: [168, 120], g: 1, n: '⑤' }, /* g: this symbol is on the ground, not on an arch */
    { k: '左墙内院子里', b: [174, 276], s: [78, 204], a: [122, 188], n: '⑥' },
    { k: '灯塔下', b: [84, 296], s: [176, 216], a: [134, 198], n: '⑦' }
  ];
  var BK = BASINS.map(function (x) { return x.k; });
  var PANES = ['poem', 'map'];
  /* selT: 'b' = a basin is selected, 's' = an arch symbol spot is selected; selB = its index */
  var st, cursor, selT = '', selB = -1, showOrder = false;
  var $ = function (id) { return document.getElementById(id); };
  var save = function () { TL.store.set('tl_yard', st); };
  var fresh = function () { return { ver: 2, poem: [], bas: {}, pane: 'poem', v3: false }; };

  function icon(sid, cls) {
    var s = SYM[sid];
    return s ? '<svg class="sym ' + (cls || '') + '" viewBox="0 0 40 40" aria-label="' + s.n + '" role="img"><g fill="currentColor">' + s.d + '</g></svg>' : '';
  }
  function basinOf(el) { for (var i = 0; i < BK.length; i++) { var v = st.bas[BK[i]]; if (v && v.e === el) return BK[i]; } return null; }
  function symOf(el) { var k = basinOf(el); return k ? st.bas[k].s || '' : ''; }

  function pane() {
    PANES.forEach(function (p) { $('y-pane-' + p).hidden = p !== st.pane; });
    $('y-show').hidden = st.pane !== 'map';
    Array.prototype.forEach.call($('y-seg').children, function (b) { b.setAttribute('aria-selected', String(b.dataset.p === st.pane)); });
  }

  /* ---------- step 1: poem order ---------- */
  function poem() {
    $('y-poem').innerHTML = Array.from({ length: 7 }, function (_, i) {
      return '<button type="button" class="slot' + (st.poem[i] ? ' f' : '') + (i === cursor ? ' cur' : '') + '" data-s="' + i + '" aria-label="第' + (i + 1) + '个意象"><small>' + (i + 1) + '</small>' + (st.poem[i] || '') + '</button>';
    }).join('');
    $('y-keys').innerHTML = EL.map(function (e) {
      return '<button type="button" class="k' + (st.poem.indexOf(e) >= 0 ? ' used' : '') + '" data-e="' + e + '">' + e + '</button>';
    }).join('') + '<button type="button" class="k fn" id="y-pbk">⌫ 退格</button>' +
      '<button type="button" class="k fn w2" id="y-pclr">清空顺序</button>' +
      '<button type="button" class="k fn w2 nx" id="y-pnext">下一步 ›</button>';
  }

  /* ---------- step 2: courtyard map ---------- */
  function arrow(f, t) {
    var dx = t[0] - f[0], dy = t[1] - f[1], L = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / L, uy = dy / L;
    var sx = f[0] + ux * 14, sy = f[1] + uy * 14, hx = t[0] - ux * 6, hy = t[1] - uy * 6;
    return '<path class="ar" d="M' + sx.toFixed(1) + ' ' + sy.toFixed(1) + 'L' + hx.toFixed(1) + ' ' + hy.toFixed(1) + '"/>' +
      '<path class="arh" d="M' + t[0] + ' ' + t[1] + 'L' + (hx - uy * 4).toFixed(1) + ' ' + (hy + ux * 4).toFixed(1) + 'L' + (hx + uy * 4).toFixed(1) + ' ' + (hy - ux * 4).toFixed(1) + 'Z"/>';
  }
  function mapSvg() {
    var h = '<svg class="yardmap" viewBox="0 0 372 420" role="group" aria-label="庭院平面示意图">' +
      '<path d="M128 23H350V333H280V412H206V344H128Z" fill="#1a1918"/>' +
      '<path d="M128 133L50 186M128 215L62 285" stroke="#4d4a45" stroke-width="2" fill="none"/>' +
      /* solid walls */
      '<g stroke="#6a665f" stroke-width="5" stroke-linecap="round" fill="none">' +
      '<path d="M128 133V23H350V333H310"/><path d="M128 215V344H194"/>' +
      '<path d="M206 50V89M206 252V412"/><path d="M280 50V113H306M280 210H306M280 213V412"/></g>' +
      /* high walls / arches with the symbols */
      '<g class="arch"><path d="M128 135V213"/><path d="M206 111V239"/><path d="M280 117V206"/><path d="M208 206H278"/></g>' +
      '<rect x="173" y="386" width="22" height="9" rx="2" fill="#8a857c"/>' +
      '<g fill="#77736b" font-size="11" text-anchor="middle" font-family="sans-serif">' +
      '<text x="184" y="410">石碑</text><text x="30" y="396">灯塔</text></g>' +
      '<path d="M243 414V378" stroke="#f0b54a" stroke-width="3" fill="none"/><path d="M243 366L234 380H252Z" fill="#f0b54a"/>' +
      '<text x="257" y="404" fill="#f0b54a" font-size="12" font-weight="600" font-family="sans-serif">起点</text>' +
      '<path d="M24 374L30 352L36 374Z" fill="#6a665f"/><circle cx="30" cy="346" r="6" fill="#f0b54a"/><circle cx="30" cy="346" r="13" fill="#f0b54a" opacity=".18"/>';
    /* symbol spots with arrows to the arch face they sit on */
    BASINS.forEach(function (x, i) {
      var v = st.bas[x.k] || {}, on = selT === 's' && i === selB;
      h += '<g class="bs' + (on ? ' on' : '') + '" data-t="s" data-b="' + i + '">' + (x.g ? '<text x="' + x.s[0] + '" y="' + (x.s[1] + 25) + '" class="gl">地上</text>' : arrow(x.s, x.a)) +
        '<circle cx="' + x.s[0] + '" cy="' + x.s[1] + '" r="18" class="hit"/>' +
        '<rect x="' + (x.s[0] - 13) + '" y="' + (x.s[1] - 13) + '" width="26" height="26" rx="6" class="sp' + (v.s ? ' f' : '') + '"/>' +
        (v.s ? '<g transform="translate(' + (x.s[0] - 10) + ',' + (x.s[1] - 10) + ') scale(.5)" fill="#ecebe6">' + SYM[v.s].d + '</g>'
          : '<text x="' + x.s[0] + '" y="' + (x.s[1] + 5) + '" class="num">?</text>') + '</g>';
    });
    /* one marker per basin showing the element picked for it */
    BASINS.forEach(function (x, i) {
      var v = st.bas[x.k] || {}, on = selT === 'b' && i === selB, cx = x.b[0], cy = x.b[1];
      h += '<g class="bs' + (on ? ' on' : '') + '" data-t="b" data-b="' + i + '">' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="19" class="hit"/>' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="17" class="bn' + (v.e ? ' f' : '') + '"/>';
      h += '<text x="' + cx + '" y="' + (cy + 5) + '" class="be' + (v.e ? '' : ' em') + '">' + (v.e || '盆') + '</text></g>';
    });
    return h + '</svg>';
  }
  function editor() {
    var ne = BK.filter(function (k) { return st.bas[k] && st.bas[k].e; }).length;
    var ns = BK.filter(function (k) { return st.bas[k] && st.bas[k].s; }).length;
    var cnt = '<span>盆 ' + ne + ' / 7 · 图形 ' + ns + ' / 7</span>';
    if (selB < 0) {
      $('y-ed').innerHTML = '<div class="ed-h"><b>还没选中</b>' + cnt + '</div><p class="ed-l">点地图上的一个盆或一个拱门图形，再在这里选它是什么。</p>';
      return;
    }
    var x = BASINS[selB], v = st.bas[x.k] || {}, h;
    if (selT === 'b') {
      h = '<div class="ed-h"><b>选中的物体盆</b>' + cnt + '</div>' +
        '<p class="ed-l">盆里的东西代表哪个意象？</p><div class="ed-el">' +
        EL.map(function (e) {
          var other = basinOf(e);
          return '<button type="button" data-ee="' + e + '" aria-pressed="' + (v.e === e) + '"' + (other && other !== x.k ? ' class="used"' : '') + '>' + e + '<small>' + OBJ[e] + '</small></button>';
        }).join('') + '</div>' +
        '<div class="acts"><button class="btn sm ghost" type="button" id="y-bclr">清空</button></div>';
    } else {
      h = '<div class="ed-h"><b>' + (x.g ? '选中的地上图形' : '选中的拱门图形') + '</b>' + cnt + '</div>' +
        '<p class="ed-l">' + (x.g ? '地上' : '拱门上') + '看到的是哪个图形？<small>转了方向也算同一个</small></p><div class="ed-sy">' +
        SIDS.map(function (sid) {
          var used = BK.some(function (k) { return k !== x.k && st.bas[k] && st.bas[k].s === sid; });
          return '<button type="button" data-ss="' + sid + '" aria-pressed="' + (v.s === sid) + '"' + (used ? ' class="used"' : '') + '>' + icon(sid) + '</button>';
        }).join('') + '</div>' +
        '<div class="acts"><button class="btn sm ghost" type="button" id="y-bclr">清空</button></div>';
    }
    $('y-ed').innerHTML = h;
  }
  function map() {
    $('y-map').hidden = !!st.v3; $('y-3d').hidden = !st.v3;
    Array.prototype.forEach.call($('y-vseg').children, function (b) { b.setAttribute('aria-selected', String((b.dataset.v === '3') === !!st.v3)); });
    if (st.v3) { if (TL.yard3d) TL.yard3d.draw(); } else $('y-map').innerHTML = mapSvg();
    editor(); order();
  }
  /* select one basin ('b') or one arch symbol ('s') from either view */
  function pick(t, i) {
    selT = t; selB = i; map();
    /* bring the editor up if it is mostly hidden behind the bottom bar */
    var r = $('y-ed').getBoundingClientRect(), limit = window.innerHeight - 90;
    if (r.top > limit - 160) window.scrollBy(0, Math.min(r.bottom - limit, r.top - 60));
  }

  /* ---------- bridge order: the symbols to step on, in poem order ---------- */
  function order() {
    var miss = [];
    if (st.poem.length < 7) miss.push('诗句顺序还差 ' + (7 - st.poem.length) + ' 个');
    var noSym = EL.filter(function (e) { return !symOf(e); });
    if (noSym.length) miss.push(noSym.join('、') + ' 还没对上图形');
    var ready = !miss.length;
    $('y-show').className = 'btn big ' + (ready ? 'pri' : 'ghost');
    $('y-modal').hidden = !showOrder;
    if (!showOrder) return;
    var h = '';
    for (var i = 0; i < 7; i++) {
      var e = st.poem[i], sid = e ? symOf(e) : '';
      h += '<div class="os"><small>第 ' + (i + 1) + ' 步</small>' + (sid ? icon(sid) : '<span class="q">?</span>') + '<b>' + (e || '?') + '</b></div>';
    }
    $('y-order').innerHTML = '<div class="ogrid">' + h + '</div><p class="note">按第 1 到第 7 步依次踩。桥上的图案可能转了方向，形状一样就是它。</p>' +
      (ready ? '' : '<p class="ohint warn">还没填完：' + miss.join('；') + '</p>');
  }

  function all() { pane(); poem(); map(); save(); }

  function migrate(saved) {
    var s = fresh();
    if (!saved || !Array.isArray(saved.poem)) return s;
    s.poem = saved.poem.filter(function (e) { return EL.indexOf(e) >= 0; }).slice(0, 7);
    s.v3 = !!saved.v3;
    if (PANES.indexOf(saved.pane) >= 0) s.pane = saved.pane; else if (saved.pane === 'bridge') s.pane = 'map';
    if (saved.ver === 2 && saved.bas) {
      BK.forEach(function (k) { var v = saved.bas[k]; if (v) s.bas[k] = { e: EL.indexOf(v.e) >= 0 ? v.e : '', s: SYM[v.s] ? v.s : '' }; });
    } else if (saved.map) {
      /* v1 stored element → basin + typed symbol name; keep the basin, symbols must be re-picked */
      EL.forEach(function (e) { var m = saved.map[e]; if (m && BK.indexOf(m.b) >= 0) s.bas[m.b] = { e: e, s: '' }; });
    }
    return s;
  }

  function init(saved) {
    st = migrate(saved);
    cursor = st.poem.length;

    $('y-seg').addEventListener('click', function (e) {
      var b = e.target.closest('[data-p]'); if (!b) return;
      st.pane = b.dataset.p; all(); window.scrollTo(0, 0);
    });
    $('y-keys').addEventListener('click', function (e) {
      if (e.target.closest('#y-pbk')) { cursor = Math.max(0, Math.min(cursor, st.poem.length) - 1); st.poem.length = cursor; all(); return; }
      if (e.target.closest('#y-pclr')) { st.poem = []; cursor = 0; all(); return; }
      if (e.target.closest('#y-pnext')) { st.pane = 'map'; all(); window.scrollTo(0, 0); return; }
      var b = e.target.closest('[data-e]'); if (!b || cursor >= 7) return;
      st.poem[cursor] = b.dataset.e; cursor++;
      st.poem.length = Math.max(st.poem.length, cursor); all();
    });
    $('y-poem').addEventListener('click', function (e) {
      var b = e.target.closest('[data-s]'); if (!b) return;
      cursor = Math.min(Number(b.dataset.s), st.poem.length); st.poem.length = cursor; all();
    });
    $('y-map').addEventListener('click', function (e) {
      var g = e.target.closest('[data-b]'); if (!g) return;
      pick(g.getAttribute('data-t'), Number(g.getAttribute('data-b')));
    });
    $('y-vseg').addEventListener('click', function (e) {
      var b = e.target.closest('[data-v]'); if (!b) return;
      st.v3 = b.dataset.v === '3'; map(); save();
    });
    if (TL.yard3d) {
      TL.yard3d.mount($('y-cv'), {
        basins: BASINS,
        st: function () { return st; },
        sel: function () { return { t: selT, i: selB }; },
        pick: pick
      });
      $('y-3top').addEventListener('click', function () { TL.yard3d.setView('top'); });
      $('y-3reset').addEventListener('click', function () { TL.yard3d.setView('tilt'); });
    } else $('y-vseg').hidden = true;
    $('y-ed').addEventListener('click', function (e) {
      if (selB < 0) return;
      var k = BK[selB], v = st.bas[k] || { e: '', s: '' }, b;
      if ((b = e.target.closest('[data-ee]'))) {
        var el = b.dataset.ee;
        if (v.e === el) v.e = '';
        else { BK.forEach(function (o) { if (st.bas[o] && st.bas[o].e === el) st.bas[o].e = ''; }); v.e = el; }
      } else if ((b = e.target.closest('[data-ss]'))) {
        v.s = v.s === b.dataset.ss ? '' : b.dataset.ss;
      } else if (e.target.closest('#y-bclr')) {
        if (selT === 'b') v.e = ''; else v.s = '';
      } else return;
      st.bas[k] = v; map(); save();
    });
    $('y-show').addEventListener('click', function () { showOrder = true; order(); });
    $('y-modal').addEventListener('click', function (e) {
      if (e.target === $('y-modal') || e.target.closest('#y-mx')) { showOrder = false; order(); }
    });
    $('y-clr').addEventListener('click', function () {
      var b = $('y-clr');
      if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = '再点一次确认'; return; }
      b.dataset.sure = ''; b.textContent = '清空地图';
      st.bas = {}; selB = -1; selT = ''; all();
    });
    all();
  }

  TL.modules.yard = { init: init };
}());
