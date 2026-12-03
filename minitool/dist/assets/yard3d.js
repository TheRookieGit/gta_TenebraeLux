/* 庭院符号 — optional 3D view of the courtyard map, drawn on a 2D canvas (no libraries).
   Same coordinates as the 2D plan (x = left→right, z = top→bottom of the plan, y = up).
   Drag sideways to turn (mouse: drag up/down to tilt); tap a basin or an arch symbol to select it. */
(function () {
  'use strict';
  var TL = window.TL;

  /* symbol outlines as plain paths (viewBox 40) so they can be drawn with Path2D */
  var P = {
    s1: { f: ['M4 35V27h8v-7h8v-7h8V5h8v30z'] },
    s2: { f: ['M20 15C23 9 29 5 37 4C36 11 33 17 30 21C32 31 27 37 20 37C13 37 8 31 10 21C7 17 4 11 3 4C11 5 17 9 20 15zM13 26.5A7 5.5 0 1 0 27 26.5A7 5.5 0 1 0 13 26.5z'] },
    s3: { f: ['M3 37H37V31H33Q36 24 37 16Q33 19.5 27.3 19.1A9.5 9.5 0 1 0 12.7 19.1Q7 19.5 3 16Q4 24 7 31H3zM13.5 20.6A9.5 9.5 0 0 0 26.5 20.6Q20 31 13.5 20.6z'] },
    s4: {
      f: ['M3 20a17 17 0 1 0 34 0a17 17 0 1 0-34 0z'],
      c: ['M20 12V3M20 28v9M26.9 16l7.8-4.5M13.1 16l-7.8-4.5M13.1 24l-7.8 4.5M26.9 24l7.8 4.5M11 20h18', 'M12 20a8 8 0 1 0 16 0a8 8 0 1 0-16 0', 'M15 20a5 5 0 1 0 10 0a5 5 0 1 0-10 0', 'M17.8 20a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0-4.4 0']
    },
    s5: { f: ['M5 3l15 4 15-4-15 14z', 'M5 19h30v8h-30z', 'M11 29h18v8h-18z'] },
    s6: { f: ['M7 14A13 8.5 0 1 0 33 14A13 8.5 0 1 0 7 14zM9.5 16Q20 2 30.5 16Q20 9 9.5 16z', 'M15 21Q6 24 4 37Q15 37 20 26.5Q25 37 36 37Q34 24 25 21z'] },
    s7: { f: ['M36 13L19 21l17 5.5A16.5 16.5 0 1 1 36 13z', 'M27 30l12 8-15-3z'] }
  };
  var PC = {};
  function paths(sid) {
    if (!PC[sid]) {
      var d = P[sid];
      PC[sid] = { f: d.f.map(function (x) { return new Path2D(x); }), c: (d.c || []).map(function (x) { return new Path2D(x); }) };
    }
    return PC[sid];
  }

  var WALL = [[128, 133, 128, 23], [128, 23, 350, 23], [350, 23, 350, 333], [350, 333, 310, 333], [128, 215, 128, 344], [128, 344, 194, 344],
    [206, 50, 206, 89], [206, 252, 206, 412], [280, 50, 280, 113], [280, 113, 306, 113], [280, 210, 306, 210], [280, 213, 280, 412]];
  var LOW = [[128, 133, 50, 186], [128, 215, 62, 285]];
  var ARCH = [[128, 135, 128, 213], [206, 111, 206, 239], [280, 117, 280, 206], [208, 206, 278, 206]];
  var FLOOR = [[128, 23], [350, 23], [350, 333], [280, 333], [280, 412], [206, 412], [206, 344], [128, 344]];
  var CX = 190, CZ = 218, F = 900;
  var WH = 24, AH = 60, LY0 = 30, PY = 45, PS = 12;
  var L = norm3([0.45, 1, 0.65]);
  var DEF = { yaw: -0.5, pit: 0.85 };

  var cv, ctx, api, W = 0, H = 0, S = 1, dpr = 1, yaw = DEF.yaw, pit = DEF.pit, hits = [], raf = 0;

  function norm3(v) { var l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function viewDir() { return [Math.sin(yaw) * Math.cos(pit), Math.sin(pit), Math.cos(yaw) * Math.cos(pit)]; }
  function proj(x, y, z) {
    x -= CX; z -= CZ;
    var cs = Math.cos(yaw), sn = Math.sin(yaw), cp = Math.cos(pit), sp = Math.sin(pit);
    var xr = x * cs - z * sn, zr = x * sn + z * cs;
    var d = -zr * cp - y * sp, k = F / (F + d);
    return [W / 2 + xr * k * S, H / 2 + (zr * sp - y * cp) * k * S, d];
  }
  function rgb(hex) { var n = parseInt(hex.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function shade(hex, n) {
    var c = rgb(hex), f = 0.5 + 0.5 * Math.max(0, dot(n, L));
    return 'rgb(' + Math.round(c[0] * f) + ',' + Math.round(c[1] * f) + ',' + Math.round(c[2] * f) + ')';
  }

  /* a box along a wall segment, split into short chunks so painter sorting stays sane */
  function box(list, x1, z1, x2, z2, t, y0, y1, col) {
    var dx = x2 - x1, dz = z2 - z1, len = Math.sqrt(dx * dx + dz * dz) || 1, n = Math.max(1, Math.ceil(len / 22));
    for (var i = 0; i < n; i++) {
      chunk(list, x1 + dx * i / n, z1 + dz * i / n, x1 + dx * (i + 1) / n, z1 + dz * (i + 1) / n, t, y0, y1, col, i === 0, i === n - 1);
    }
  }
  function chunk(list, x1, z1, x2, z2, t, y0, y1, col, capA, capB) {
    var dx = x2 - x1, dz = z2 - z1, len = Math.sqrt(dx * dx + dz * dz) || 1, ux = dx / len, uz = dz / len, nx = -uz, nz = ux, h = t / 2;
    var ax = x1 - (capA ? ux * h : 0), az = z1 - (capA ? uz * h : 0), bx = x2 + (capB ? ux * h : 0), bz = z2 + (capB ? uz * h : 0);
    var c = [[ax + nx * h, az + nz * h], [bx + nx * h, bz + nz * h], [bx - nx * h, bz - nz * h], [ax - nx * h, az - nz * h]];
    function q(i, j, nrm) { list.push({ k: 'f', col: col, n: nrm, p: [[c[i][0], y0, c[i][1]], [c[j][0], y0, c[j][1]], [c[j][0], y1, c[j][1]], [c[i][0], y1, c[i][1]]] }); }
    q(0, 1, [nx, 0, nz]); q(2, 3, [-nx, 0, -nz]);
    if (capB) q(1, 2, [ux, 0, uz]);
    if (capA) q(3, 0, [-ux, 0, -uz]);
    list.push({ k: 'f', col: col, n: [0, 1, 0], p: c.map(function (p) { return [p[0], y1, p[1]]; }) });
  }

  /* where each basin's symbol sits: on the arch face its arrow points at, facing the side it is seen from */
  function plateOf(b) {
    var a = b.a, s = b.s;
    if (b.g) return { c: [s[0], s[1]], n: [0, 1, 0], g: true };
    for (var i = 0; i < ARCH.length; i++) {
      var w = ARCH[i], sg;
      if (w[0] === w[2] && Math.abs(a[0] - w[0]) < 10 && a[1] >= w[1] - 6 && a[1] <= w[3] + 6) {
        sg = s[0] > w[0] ? 1 : -1;
        return { c: [w[0] + sg * 3.6, a[1]], n: [sg, 0, 0] };
      }
      if (w[1] === w[3] && Math.abs(a[1] - w[1]) < 10 && a[0] >= w[0] - 6 && a[0] <= w[2] + 6) {
        sg = s[1] > w[1] ? 1 : -1;
        return { c: [a[0], w[1] + sg * 3.6], n: [0, 0, sg] };
      }
    }
    return null;
  }

  function scene() {
    var list = [];
    WALL.forEach(function (w) { box(list, w[0], w[1], w[2], w[3], 7, 0, WH, '#77736b'); });
    LOW.forEach(function (w) { box(list, w[0], w[1], w[2], w[3], 3, 0, 4, '#5a5650'); });
    ARCH.forEach(function (w) {
      var vert = w[0] === w[2], len = vert ? w[3] - w[1] : w[2] - w[0], e = 7;
      if (vert) {
        box(list, w[0], w[1], w[0], w[1] + e, 8, 0, AH, '#a08048');
        box(list, w[0], w[3] - e, w[0], w[3], 8, 0, AH, '#a08048');
      } else {
        box(list, w[0], w[1], w[0] + e, w[1], 8, 0, AH, '#a08048');
        box(list, w[2] - e, w[1], w[2], w[1], 8, 0, AH, '#a08048');
      }
      if (len > 0) box(list, w[0], w[1], w[2], w[3], 6, LY0, AH, '#8a6a34');
    });
    box(list, 30, 340, 30, 352, 12, 0, 62, '#6a665f');
    box(list, 176, 390, 192, 390, 5, 0, 13, '#8a857c');
    api.basins.forEach(function (b, i) {
      list.push({ k: 'b', i: i, b: b });
      var pl = plateOf(b);
      if (pl) list.push({ k: 'p', i: i, pl: pl });
    });
    return list;
  }

  function poly(pts, fill, stroke, lw) {
    ctx.beginPath();
    pts.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke(); }
  }
  function label(x, y, z, txt, col, size) {
    var p = proj(x, y, z);
    ctx.font = '600 ' + size + 'px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = col;
    ctx.fillText(txt, p[0], p[1]);
  }

  function drawBasin(it, st, sel) {
    var b = it.b, v = st.bas[b.k] || {}, on = sel.t === 'b' && sel.i === it.i, r = 11, hgt = 8, N = 16, V = viewDir();
    var top = [], bot = [];
    for (var j = 0; j < N; j++) {
      var a = j / N * Math.PI * 2, x = b.b[0] + Math.cos(a) * r, z = b.b[1] + Math.sin(a) * r;
      top.push(proj(x, hgt, z)); bot.push(proj(x, 0, z));
    }
    for (var m = 0; m < N; m++) {
      var a2 = (m + 0.5) / N * Math.PI * 2, nrm = [Math.cos(a2), 0, Math.sin(a2)];
      if (dot(nrm, V) <= 0) continue;
      var n2 = (m + 1) % N;
      poly([bot[m], bot[n2], top[n2], top[m]], shade(v.e ? '#8a6a34' : '#55524c', nrm));
    }
    poly(top, v.e ? '#3a3020' : '#2a2826', on ? '#f0b54a' : v.e ? '#c9a25a' : '#77736b', on ? 3 : 1.5);
    var c = proj(b.b[0], hgt, b.b[1]);
    ctx.textAlign = 'center';
    ctx.font = (v.e ? '600 15px serif' : '400 10px sans-serif');
    ctx.fillStyle = v.e ? '#ecebe6' : '#8a857c';
    ctx.fillText(v.e || '盆', c[0], c[1] + (v.e ? 5 : 4));
    var rx = 0;
    top.forEach(function (p) { rx = Math.max(rx, Math.abs(p[0] - c[0])); });
    hits.push({ t: 'b', i: it.i, d: c[2], x: c[0], y: c[1], r: Math.max(rx, 16) + 4 });
  }

  function drawPlate(it, st, sel) {
    var pl = it.pl;
    if (!pl.g && dot(pl.n, viewDir()) <= 0.05) return;
    var b = api.basins[it.i], v = st.bas[b.k] || {}, on = sel.t === 's' && sel.i === it.i;
    var r = [pl.n[2], 0, -pl.n[0]], cx = pl.c[0], cz = pl.c[1];
    /* wall plates stand upright; a ground plate lies flat with its top towards the back of the plan */
    function pt(u, w) { return pl.g ? proj(cx + u, 0.4, cz - w) : proj(cx + r[0] * u, PY + w, cz + r[2] * u); }
    if (pl.g) r = [1, 0, 0];
    var tl = pt(-PS, PS), tr = pt(PS, PS), br = pt(PS, -PS), bl = pt(-PS, -PS);
    poly([tl, tr, br, bl], v.s ? '#1b1a18' : '#2a2826', on ? '#f0b54a' : '#c9a25a', on ? 3 : 1.5);
    if (v.s && P[v.s]) {
      var g = paths(v.s), pad = 0.12, ax = (tr[0] - tl[0]) / 40, ay = (tr[1] - tl[1]) / 40, bx = (bl[0] - tl[0]) / 40, by = (bl[1] - tl[1]) / 40;
      ctx.save();
      ctx.transform(ax * (1 - 2 * pad), ay * (1 - 2 * pad), bx * (1 - 2 * pad), by * (1 - 2 * pad),
        tl[0] + (ax + bx) * 40 * pad, tl[1] + (ay + by) * 40 * pad);
      ctx.fillStyle = '#ecebe6';
      g.f.forEach(function (p) { ctx.fill(p, 'evenodd'); });
      if (g.c.length) { ctx.strokeStyle = '#1b1a18'; ctx.lineWidth = 1.5; g.c.forEach(function (p) { ctx.stroke(p); }); }
      ctx.restore();
    } else {
      var c = pt(0, 0);
      ctx.font = '600 13px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#c9a25a';
      ctx.fillText('?', c[0], c[1] + 5);
    }
    hits.push({ t: 's', i: it.i, d: pt(0, 0)[2], q: [tl, tr, br, bl] });
  }

  function draw() {
    raf = 0;
    if (!cv || !cv.offsetWidth) return;
    var w = cv.offsetWidth, h = Math.round(w * 1.1);
    dpr = window.devicePixelRatio || 1;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.height = h + 'px';
    }
    W = w; H = h; S = w / 330;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    hits = [];
    var st = api.st(), sel = api.sel(), V = viewDir();
    /* ground and courtyard floor */
    poly([proj(0, 0, 10), proj(372, 0, 10), proj(372, 0, 425), proj(0, 0, 425)], '#141312');
    poly(FLOOR.map(function (p) { return proj(p[0], 0, p[1]); }), '#22201e');
    /* start arrow painted on the floor */
    poly([proj(241, 0.2, 414), proj(245, 0.2, 414), proj(245, 0.2, 382), proj(251, 0.2, 382), proj(243, 0.2, 368), proj(235, 0.2, 382), proj(241, 0.2, 382)], '#f0b54a');
    var items = scene();
    items.forEach(function (it) {
      if (it.k === 'f') {
        if (dot(it.n, V) <= 0) { it.skip = true; return; }
        it.s = it.p.map(function (p) { return proj(p[0], p[1], p[2]); });
        it.d = it.s.reduce(function (a, p) { return a + p[2]; }, 0) / it.s.length;
      } else if (it.k === 'b') {
        it.d = proj(it.b.b[0], 4, it.b.b[1])[2];
      } else {
        it.d = proj(it.pl.c[0] + it.pl.n[0] * 2, it.pl.g ? 0 : PY, it.pl.c[1] + it.pl.n[2] * 2)[2];
      }
    });
    items.filter(function (it) { return !it.skip; }).sort(function (a, b) { return b.d - a.d; }).forEach(function (it) {
      if (it.k === 'f') poly(it.s, shade(it.col, it.n), 'rgba(0,0,0,.25)', 0.6);
      else if (it.k === 'b') drawBasin(it, st, sel);
      else drawPlate(it, st, sel);
    });
    /* lighthouse lamp + labels */
    var lp = proj(30, 66, 346);
    ctx.beginPath(); ctx.arc(lp[0], lp[1], 14 * S, 0, Math.PI * 2); ctx.fillStyle = 'rgba(240,181,74,.22)'; ctx.fill();
    ctx.beginPath(); ctx.arc(lp[0], lp[1], 6 * S, 0, Math.PI * 2); ctx.fillStyle = '#f0b54a'; ctx.fill();
    label(30, 84, 346, '灯塔', '#a39e94', 12);
    label(184, 22, 390, '石碑', '#a39e94', 12);
    label(262, 0, 400, '起点', '#f0b54a', 12);
  }
  function redraw() { if (!raf) raf = window.requestAnimationFrame(draw); }

  function inQuad(x, y, q) {
    var sign = 0;
    for (var i = 0; i < 4; i++) {
      var a = q[i], b = q[(i + 1) % 4], c = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
      if (c !== 0) { if (sign && (c > 0) !== (sign > 0)) return false; sign = c; }
    }
    return true;
  }
  function tap(x, y) {
    var best = null;
    hits.forEach(function (h) {
      var ok = h.q ? inQuad(x, y, h.q) : (x - h.x) * (x - h.x) + (y - h.y) * (y - h.y) <= h.r * h.r;
      if (ok && (!best || h.d < best.d)) best = h;
    });
    if (best) api.pick(best.t, best.i);
  }

  function mount(canvas, a) {
    cv = canvas; api = a; ctx = cv.getContext('2d');
    var drag = null;
    function pos(e) { var r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    function down(p, mouse) { drag = { x: p[0], y: p[1], yaw: yaw, pit: pit, moved: false, mouse: mouse }; }
    function move(p) {
      if (!drag) return;
      var dx = p[0] - drag.x, dy = p[1] - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 6) drag.moved = true;
      if (!drag.moved) return;
      yaw = drag.yaw - dx * 0.011;
      if (drag.mouse) pit = Math.min(1.45, Math.max(0.35, drag.pit + dy * 0.006));
      redraw();
    }
    function up(p) { if (drag && !drag.moved && p) tap(p[0], p[1]); drag = null; }
    cv.addEventListener('touchstart', function (e) { if (e.touches.length === 1) down(pos(e.touches[0]), false); else drag = null; }, { passive: true });
    cv.addEventListener('touchmove', function (e) {
      if (!drag || e.touches.length !== 1) return;
      var p = pos(e.touches[0]);
      if (!drag.moved && Math.abs(p[1] - drag.y) > Math.abs(p[0] - drag.x)) { drag = null; return; } /* vertical: let the page scroll */
      if (e.cancelable) e.preventDefault();
      move(p);
    }, { passive: false });
    cv.addEventListener('touchend', function (e) { up(e.changedTouches[0] ? pos(e.changedTouches[0]) : null); if (e.cancelable) e.preventDefault(); });
    cv.addEventListener('touchcancel', function () { drag = null; });
    cv.addEventListener('mousedown', function (e) { down(pos(e), true); });
    window.addEventListener('mousemove', function (e) { if (drag && drag.mouse) move(pos(e)); });
    window.addEventListener('mouseup', function (e) { if (drag && drag.mouse) up(pos(e)); });
    window.addEventListener('resize', redraw);
    /* the canvas may be laid out later (tab or pane shown) — draw once it becomes visible */
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { if (en[0] && en[0].isIntersecting) redraw(); }).observe(cv);
  }
  function setView(v) { if (v === 'top') { yaw = 0; pit = 1.45; } else { yaw = DEF.yaw; pit = DEF.pit; } redraw(); }

  TL.yard3d = { mount: mount, draw: redraw, setView: setView };
}());
