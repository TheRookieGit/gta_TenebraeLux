/* 异常房间对比表 — calculation logic ported from 2_电话号码对比表.html (ES2017).
   Typing no longer rebuilds the table (keeps the mobile keyboard open). */
(function () {
  'use strict';
  var TL = window.TL;
  var COLS = ['6', '11', '14', '20', '23', '27', '30'];
  var DAYS = COLS.slice(1);
  /* listed in the order the player should check a room */
  var BASE = [
    { id: 'engine', n: '引擎名字幕', t: 'engine', ph: '' },
    { id: 'ring', n: '电话响铃次数', t: 'ring', ph: '' },
    { id: 'clock', n: '墙上时钟', t: 'clock', ph: '' },
    { id: 'lamp', n: '台灯摩斯电码', t: 'morse', ph: '' },
    { id: 'price', n: '唱片价格（美分）', t: 'num', ph: '85' },
    { id: 'slow', n: '唱片歌曲变慢', t: 'slow', ph: '' },
    { id: 'roman', n: '画作罗马数字', t: 'roman', ph: 'XIII' },
    { id: 'year', n: '录音机年份', t: 'year', ph: '1926' },
    { id: 'doc', n: '规程文档', t: 'doc', ph: '' },
    { id: 'photo', n: '相框人数', t: 'num', ph: '人数' }
  ];
  var TN = { roman: '罗马数字', num: '数字', morse: '摩斯', year: '年份', clock: '时钟', engine: '字幕', slow: '变慢' };
  var MORSE = { '-----': 0, '.----': 1, '..---': 2, '...--': 3, '....-': 4, '.....': 5, '-....': 6, '--...': 7, '---..': 8, '----.': 9 };
  var st;
  var $ = function (id) { return document.getElementById(id); };
  var nz = function (v) { return v == null ? '' : v; };
  var fresh = function () { return { rows: JSON.parse(JSON.stringify(BASE)), v: {} }; };
  var esc = function (s) {
    return String(nz(s)).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  };
  var save = function () { TL.store.set('tl_phone', st); };
  /* fixed in the standard room (Oct 6) */
  var FIXED = { lamp: '不闪', doc: '涂黑' };
  var val = function (r, c) { return c === '6' && FIXED[r] ? FIXED[r] : nz(st.v[r + '|' + c]).toString().trim(); };
  var norm = function (s) { return s.toLowerCase().replace(/\s+/g, '').replace(/[：]/g, ':').replace(/点$/, ''); };
  function root(n) {
    n = Math.abs(Math.round(n));
    var ch = [n];
    while (n > 9) { n = String(n).split('').reduce(function (a, b) { return a + Number(b); }, 0); ch.push(n); }
    return [n, ch];
  }
  function roman(s) {
    var m = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
    s = s.toUpperCase().replace(/[^IVXLCDM]/g, '');
    if (!s) return NaN;
    var t = 0;
    for (var i = 0; i < s.length; i++) { var a = m[s[i]], b = m[s[i + 1]] || 0; t += a < b ? -a : a; }
    return t;
  }
  var firstNum = function (s) { var m = s.match(/\d+/); return m ? Number(m[0]) : NaN; };
  function calc(row, v, std) {
    var n, pre = '';
    switch (row.t) {
      case 'slow':
        return [6, '33 转 → 3+3 = 6'];
      case 'roman':
        n = roman(v); if (isNaN(n)) return [null, '认不出罗马数字'];
        pre = v.toUpperCase() + ' = ' + n; break;
      case 'morse': {
        if (/^\d+$/.test(v)) { n = Number(v); pre = '闪 ' + n + ' 下'; break; }
        var k = v.replace(/[·•]/g, '.').replace(/[—–_]/g, '-').replace(/[^.\-]/g, '');
        n = MORSE[k]; if (n === undefined) return [null, '写成点划才能算，如 -....'];
        return [n, k + ' = ' + n];
      }
      case 'year': {
        var d = v.replace(/\D/g, ''), s = std.replace(/\D/g, '');
        if (!d) return [null, '写年份数字'];
        if (s.length === d.length) {
          var diff = d.split('').filter(function (c, i) { return c !== s[i]; });
          if (diff.length === 1) return [Number(diff[0]), s + '→' + d + '，变化的那位是 ' + diff[0]];
        }
        n = Number(d.slice(-1));
        return [n, '取最后一位 ' + n + '（标准年份没填或变了不止一位，自己核对）'];
      }
      case 'clock': {
        var m = v.match(/(\d{1,2})(?:[:：点.](\d{1,2}))?/);
        if (!m) return [null, '选时针指向几点'];
        var h = Number(m[1]), mi = Number(m[2] || 0);
        var a0 = ((mi * 6 - ((h % 12) * 30 + mi * 0.5)) % 360 + 360) % 360;
        var a = Math.round(a0 * 10) / 10;
        if (a % 1) return [null, '夹角 ' + a + '°，检查时间'];
        n = a; pre = h + ':' + String(mi).padStart(2, '0') + ' 时针→分针 ' + a + '°'; break;
      }
      case 'engine': {
        var i = ['α', 'β', 'γ', 'δ', 'ε'].indexOf(v.trim()[0]);
        if (i < 0) return [null, '写 α β γ δ ε'];
        return [i + 1, v.trim()[0] + ' = ' + (i + 1)];
      }
      default:
        n = firstNum(v); if (isNaN(n)) return [null, v === '未涂黑' ? '填上文档上的编号' : '这一项里没有数字'];
        pre = String(n);
    }
    var rr = root(n), r = rr[0], ch = rr[1];
    return [r, ch.length > 1 ? pre + ' → ' + ch.join(' → ') : pre + ' → ' + r];
  }
  function dayResult(d) {
    var diffs = st.rows.filter(function (r) { var v = val(r.id, d); return v && norm(v) !== norm(val(r.id, '6')); });
    if (!diffs.length) return { dig: null, how: '还没找到和标准房间不同的地方', diffs: diffs };
    var r = diffs[0];
    var res = calc(r, val(r.id, d), val(r.id, '6'));
    return {
      dig: res[0],
      how: r.n + '：' + res[1] + (diffs.length > 1 ? '（有 ' + diffs.length + ' 处不同，按理只该有一处，检查一下）' : ''),
      diffs: diffs, warn: diffs.length > 1 || res[0] == null
    };
  }
  var seqNow = function () { return DAYS; };
  function results() { var o = {}; DAYS.forEach(function (d) { o[d] = dayResult(d); }); return o; }

  /* ---- mobile UI: date chips + vertical item list for the selected date ---- */
  var day = '6';
  var ENG = ['α', 'β', 'γ', 'δ', 'ε'];
  var MORSE_OF = ['-----', '·----', '··---', '···--', '····-', '·····', '-····', '--···', '---··', '----·'];
  function rowById(id) {
    for (var i = 0; i < st.rows.length; i++) if (st.rows[i].id === id) return st.rows[i];
    return null;
  }
  function renderDays() {
    $('p-days').innerHTML = COLS.map(function (c) {
      var std = c === '6';
      return '<button type="button" role="tab" class="day' + (std ? ' std' : '') + '" data-day="' + c + '" aria-selected="' + (c === day) + '">' +
        '<small>' + c + '日</small>' + (std ? '<b>标准</b>' : '<b class="q" data-dd="' + c + '">?</b>') + '</button>';
    }).join('');
  }
  /* tap-to-choose buttons; tapping the chosen one again clears it */
  function picks(id, opts, labels, cur) {
    return '<div class="pk">' + opts.map(function (o, i) {
      return '<button type="button" data-pick="' + id + '" data-v="' + esc(o) + '" aria-pressed="' + (cur === o) + '">' + (labels ? labels[i] : esc(o)) + '</button>';
    }).join('') + '</div>';
  }
  /* dropdown; value '' means nothing recorded / no change */
  function sel(id, opts, labels, cur) {
    var h = '<option value="">' + (day === '6' ? '没记' : '没有变化') + '</option>';
    opts.forEach(function (o, i) { h += '<option value="' + esc(o) + '"' + (o === cur ? ' selected' : '') + '>' + labels[i] + '</option>'; });
    return '<select data-sel="' + id + '">' + h + '</select>';
  }
  var HOURS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];
  var DIG = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];
  function control(r) {
    var v = val(r.id, day), std = day === '6', o;
    switch (r.t) {
      case 'engine': return picks(r.id, std ? ['无'].concat(ENG) : ENG, null, v);
      case 'ring': return picks(r.id, ['2', '3', '4', '5'], ['2 声', '3 声', '4 声', '5 声'], v);
      case 'morse':
        if (std) return '<span class="fixed">不闪</span>';
        return sel(r.id, DIG, DIG.map(function (x) { return x + '　' + MORSE_OF[Number(x)]; }), v);
      case 'clock':
        return sel(r.id, HOURS, HOURS.map(function (x) { return x + ' 点整'; }), v.split(':')[0]);
      case 'slow': return std ? '<span class="fixed">正常速度</span>'
        : '<div class="pk two"><button type="button" data-pick="slow" data-v="" aria-pressed="' + !v + '">没变慢</button>' +
          '<button type="button" data-pick="slow" data-v="变慢" aria-pressed="' + !!v + '">变慢了</button></div>';
      case 'doc': {
        if (std) return '<span class="fixed">涂黑</span>';
        var un = !!v && v !== '涂黑';
        return '<div class="pk doc"><button type="button" data-pick="doc" data-v="" aria-pressed="' + !un + '">涂黑</button>' +
          '<button type="button" data-pick="doc" data-v="未涂黑" aria-pressed="' + un + '">没涂黑</button>' +
          (un ? '<input type="text" class="dn" data-r="doc" value="' + (v === '未涂黑' ? '' : esc(v)) + '" placeholder="编号" inputmode="numeric" autocomplete="off">' : '') + '</div>';
      }
      default:
        return '<input type="text" data-r="' + esc(r.id) + '" data-c="' + day + '" value="' + esc(v) + '" placeholder="' +
          (std ? (r.ph ? '如 ' + esc(r.ph) : '') : '没有变化') + '" autocomplete="off"' + (r.t === 'roman' ? '' : ' inputmode="numeric"') + '>';
    }
  }
  function renderBody() {
    var std = day === '6';
    $('p-lead').textContent = std
      ? '先记下标准房间（10 月 6 日）里看到的东西。没检查的项留空即可。'
      : day + ' 日的房间：只改和标准不一样的那一项，会变黄并自动算出这一位数字。';
    $('p-items').innerHTML = st.rows.map(function (r) {
      var s = val(r.id, '6');
      var sub = std || r.t === 'slow' || FIXED[r.id] ? '' : '标准：' + (s ? esc(r.t === 'clock' ? s.split(':')[0] + ' 点' : r.t === 'ring' ? s + ' 声' : s) : '没记');
      return '<div class="it" data-row="' + esc(r.id) + '"><span class="lab">' + esc(r.n) + (sub ? '<small>' + sub + '</small>' : '') + '</span>' + control(r) + '</div>';
    }).join('');
  }
  /* Update derived state without touching inputs (keeps the keyboard open). */
  function refresh() {
    var res = results();
    Array.prototype.forEach.call($('p-items').querySelectorAll('.it'), function (el) {
      var id = el.dataset.row, row = rowById(id);
      var v = val(id, day), s = val(id, '6');
      var hit = day !== '6' && v && norm(v) !== norm(s);
      var pick = day !== '6' && res[day].diffs[0] === row;
      el.className = 'it' + (hit ? ' hit' : '') + (pick ? ' pick' : '');
    });
    DAYS.forEach(function (d) {
      var b = $('p-days').querySelector('[data-dd="' + d + '"]');
      if (b) { b.textContent = res[d].dig == null ? '?' : String(res[d].dig); b.className = res[d].dig == null ? 'q' : ''; }
    });
    $('p-num').innerHTML = seqNow().map(function (d) { return res[d].dig == null ? '<span class="q">?</span>' : res[d].dig; }).join('') + '#';
    save();
  }
  /* each room should differ from the standard in one place only: ask before adding a second one */
  var pending = null;
  function isDiff(id, v) { return !!v && norm(v) !== norm(val(id, '6')); }
  function guard(id, v, apply) {
    var others = [];
    if (day !== '6' && isDiff(id, v) && !isDiff(id, val(id, day))) {
      others = st.rows.filter(function (r) { return r.id !== id && isDiff(r.id, val(r.id, day)); });
    }
    if (!others.length) { apply(); return; }
    pending = apply;
    $('p-mm').textContent = day + ' 日已经有一处和标准不一样：' + others.map(function (r) { return r.n; }).join('、') +
      '。每个房间只会有一处不同，确定还要把“' + rowById(id).n + '”也改成不一样吗？';
    $('p-modal').hidden = false;
  }
  function closeGuard(ok) {
    var f = pending; pending = null; $('p-modal').hidden = true;
    if (ok && f) f(); else { renderBody(); refresh(); }
  }
  function renderAll() { renderDays(); renderBody(); refresh(); }
  function setVal(id, v) { var k = id + '|' + day; if (v) st.v[k] = v; else delete st.v[k]; }

  function init(saved) {
    st = fresh();
    if (saved && saved.v) {
      st.v = saved.v;
      Object.keys(st.v).forEach(function (k) {
        var id = k.split('|')[0];
        if (!rowById(id)) delete st.v[k];
        else if (id === 'clock') st.v[k] = String(st.v[k]).split(':')[0];
        else if (id === 'lamp' && st.v[k] === '10') st.v[k] = '0';
      });
    }

    $('p-days').addEventListener('click', function (e) {
      var b = e.target.closest('[data-day]'); if (!b || b.dataset.day === day) return;
      day = b.dataset.day; renderDays(); renderBody(); refresh();
    });
    $('p-tw').addEventListener('input', function (e) {
      var t = e.target; if (!t.dataset.r) return;
      var id = t.dataset.r, v = t.value.trim() ? t.value : id === 'doc' ? '未涂黑' : '';
      guard(id, v, function () { setVal(id, v); refresh(); });
    });
    $('p-tw').addEventListener('change', function (e) {
      var id = e.target.dataset.sel, v = e.target.value; if (!id) return;
      guard(id, v, function () { setVal(id, v); refresh(); });
    });
    /* Enter jumps to the next text field, like a form on a phone keyboard */
    $('p-tw').addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' || !e.target.dataset.r) return;
      var all = $('p-items').querySelectorAll('input'), i = Array.prototype.indexOf.call(all, e.target);
      if (all[i + 1]) all[i + 1].focus(); else e.target.blur();
    });
    $('p-tw').addEventListener('click', function (e) {
      var b = e.target.closest('[data-pick]'); if (!b) return;
      var id = b.dataset.pick, v = b.getAttribute('aria-pressed') === 'true' ? '' : b.dataset.v;
      guard(id, v, function () {
        setVal(id, v); renderBody(); refresh();
        var dn = $('p-items').querySelector('.dn');
        if (id === 'doc' && v === '未涂黑' && dn) dn.focus();
      });
    });
    $('p-myes').addEventListener('click', function () { closeGuard(true); });
    $('p-mno').addEventListener('click', function () { closeGuard(false); });
    $('p-modal').addEventListener('click', function (e) { if (e.target === $('p-modal')) closeGuard(false); });
    $('p-clr').addEventListener('click', function () {
      var b = $('p-clr');
      if (b.dataset.sure) { st = fresh(); b.dataset.sure = ''; b.textContent = '全部清空'; day = '6'; renderAll(); }
      else { b.dataset.sure = '1'; b.textContent = '再点一次确认清空'; }
    });
    renderAll();
  }

  TL.modules.phone = { init: init };
}());
