/* 棋盘求解 — logic ported unchanged from 1_棋盘求解.html (ES2017). */
(function () {
  'use strict';
  var TL = window.TL;
  var ICON = {
    a: '<svg viewBox="0 0 40 40"><rect x="4" y="6" width="32" height="28" rx="5" fill="#cfcbc3"/><rect x="4" y="6" width="32" height="24" rx="5" fill="#e9e6df"/><circle cx="20" cy="18" r="2.6" fill="#a9a59d"/></svg>',
    b: '<svg viewBox="0 0 40 40"><path d="M20 4 36 34H4Z" fill="#e9e6df"/><path d="M20 4 36 34H20Z" fill="#b9b5ad"/><path d="M20 4 26 16 20 20 14 16Z" fill="#fff" opacity=".55"/></svg>',
    c: '<svg viewBox="0 0 40 40"><rect x="5" y="26" width="30" height="9" rx="2" fill="#bdb9b1"/><rect x="8" y="17" width="25" height="9" rx="2" fill="#d6d2ca"/><rect x="11" y="8" width="20" height="9" rx="2" fill="#f1eee8"/></svg>'
  };
  var NAME = { a: '固定方块', b: '小山', c: '方块塔' };
  var DIRS = [['上', -1, 0], ['下', 1, 0], ['左', 0, -1], ['右', 0, 1]];
  var ARW = { 上: '↑', 下: '↓', 左: '←', 右: '→' };
  /* every visit starts from an empty board (each game run has a different layout) */
  var board, tool = 'b', sol = null, cur = 0, states = [];
  var $ = function (id) { return document.getElementById(id); };
  var save = function () {};

  function move(s, p, d) {
    var t = s[p];
    if (!t || t === 'a') return null;
    var n = Object.assign({}, s);
    delete n[p];
    var rc = p.split(',').map(Number), r = rc[0], c = rc[1];
    var dr = d[1], dc = d[2], r0 = r, c0 = c;
    while (r + dr >= 1 && r + dr <= 4 && c + dc >= 1 && c + dc <= 4 && !n[(r + dr) + ',' + (c + dc)]) { r += dr; c += dc; }
    if (r === r0 && c === c0) return null;
    var q = r + ',' + c;
    var nb = DIRS.map(function (x) { return (r + x[1]) + ',' + (c + x[2]); }).filter(function (k) { return n[k]; });
    var rm = new Set();
    if (t === 'b') {
      nb.forEach(function (k) { if (n[k] === 'a') rm.add(k); });
      var cs = nb.filter(function (k) { return n[k] === 'c'; });
      if (cs.length) { cs.forEach(function (k) { rm.add(k); }); rm.add(q); }
    } else {
      var bs = nb.filter(function (k) { return n[k] === 'b'; });
      if (bs.length) { bs.forEach(function (k) { rm.add(k); }); rm.add(q); }
    }
    n[q] = t;
    rm.forEach(function (k) { delete n[k]; });
    return n;
  }
  var key = function (s) { return Object.keys(s).sort().map(function (k) { return k + s[k]; }).join('|'); };
  function solve(start) {
    var seen = new Set([key(start)]), q = [[start, []]], i = 0;
    while (i < q.length) {
      var item = q[i++], s = item[0], path = item[1];
      if (!Object.keys(s).length) return path;
      if (seen.size > 400000) return 'big';
      var ps = Object.keys(s);
      for (var a = 0; a < ps.length; a++) {
        var p = ps[a];
        if (s[p] === 'a') continue;
        for (var b = 0; b < DIRS.length; b++) {
          var d = DIRS[b], n = move(s, p, d);
          if (!n) continue;
          var k = key(n);
          if (seen.has(k)) continue;
          seen.add(k);
          q.push([n, path.concat([{ p: p, d: d[0], t: s[p] }])]);
        }
      }
    }
    return null;
  }

  function render() {
    var s = sol ? states[cur] : board, nx = sol && cur < sol.length ? sol[cur] : null;
    var h = '';
    for (var r = 1; r <= 4; r++) {
      h += '<span class="rl">' + r + '</span>';
      for (var c = 1; c <= 4; c++) {
        var k = r + ',' + c, t = s[k], hit = nx && nx.p === k;
        h += '<button type="button" class="cell' + (hit ? ' mv' : '') + '" data-k="' + k + '" aria-label="第' + r + '行第' + c + '列 ' + (t ? NAME[t] : '空') + '">' +
          '<span class="in">' + (t ? ICON[t] : '') + '</span>' + (hit ? '<span class="arrow">' + ARW[nx.d] + '</span>' : '') + '</button>';
      }
    }
    $('c-grid').innerHTML = h;
    $('c-grid').setAttribute('aria-busy', 'false');
    $('c-pal').innerHTML = ['a', 'b', 'c'].map(function (t) {
      return '<button type="button" class="pb" data-t="' + t + '" aria-pressed="' + (tool === t) + '"><span class="ic">' + ICON[t] + '</span>' + NAME[t] + '</button>';
    }).join('') + '<button type="button" class="pb" data-t="" aria-pressed="' + (tool === '') + '"><span class="ic er"></span>橡皮</button>';
    Array.prototype.forEach.call($('c-steps').children, function (li, i) { li.classList.toggle('on', i === cur); });
    /* solved: the step player replaces 清空/求解 right under the board */
    $('c-play').hidden = !sol; $('c-more').hidden = !sol; $('c-acts').hidden = !!sol;
    if (sol) {
      var ab = nx ? nx.p.split(',') : null;
      $('c-now').innerHTML = nx
        ? '<small>第 ' + (cur + 1) + ' / ' + sol.length + ' 步</small><b>' + NAME[nx.t] + '（' + ab[0] + ',' + ab[1] + '）往<i>' + nx.d + ' ' + ARW[nx.d] + '</i></b>'
        : '<small>' + sol.length + ' 步全部完成</small><b>棋盘清空了 ✓</b>';
      $('c-prev').disabled = cur === 0;
      $('c-next').disabled = cur >= sol.length;
    }
  }
  function clearSol() {
    sol = null; cur = 0; $('c-steps').innerHTML = '';
    $('c-msg').textContent = '棋盘改动了，重新点“求解”。';
    $('c-play').hidden = true;
  }

  function init(saved) {
    board = {};
    if (saved) TL.store.set('tl_chess', null); /* drop boards saved by older versions */
    $('c-grid').addEventListener('click', function (e) {
      var b = e.target.closest('.cell'); if (!b) return;
      if (sol) clearSol();
      var k = b.dataset.k;
      if (board[k] === tool || !tool) delete board[k]; else board[k] = tool;
      save(); render();
    });
    $('c-pal').addEventListener('click', function (e) {
      var b = e.target.closest('.pb'); if (!b) return;
      tool = b.dataset.t; render();
    });
    $('c-clear').addEventListener('click', function () {
      board = {}; save(); clearSol(); $('c-msg').textContent = '摆好棋子后点“求解”。'; render();
    });
    $('c-solve').addEventListener('click', function () {
      if (!Object.keys(board).length) { $('c-msg').textContent = '棋盘是空的，先摆棋子。'; return; }
      $('c-msg').textContent = '正在求解…';
      setTimeout(function () {
        var r = solve(board);
        if (r === 'big' || !r) {
          sol = null; $('c-steps').innerHTML = ''; $('c-play').hidden = true;
          $('c-msg').textContent = r ? '情况太多没算完，检查一下棋子有没有摆错。' : '按这套规则无解，检查一下棋子有没有摆错。';
          render(); return;
        }
        sol = r; states = [board];
        r.forEach(function (st) {
          states.push(move(states[states.length - 1], st.p, DIRS.find(function (d) { return d[0] === st.d; })));
        });
        cur = 0;
        $('c-msg').textContent = '共 ' + r.length + ' 步。发光的格子是这一步要推的棋子，箭头是方向；点下面的步骤可以直接跳过去。';
        $('c-steps').innerHTML = r.map(function (st) {
          var ab = st.p.split(',');
          return '<li>' + NAME[st.t] + '（' + ab[0] + ',' + ab[1] + '）往' + st.d + '</li>';
        }).join('');
        $('c-play').hidden = false; render();
      }, 20);
    });
    $('c-steps').addEventListener('click', function (e) {
      var li = e.target.closest('li'); if (!li) return;
      cur = Array.prototype.indexOf.call($('c-steps').children, li); render();
    });
    $('c-next').addEventListener('click', function () { if (sol && cur < sol.length) { cur++; render(); } });
    $('c-prev').addEventListener('click', function () { if (sol && cur > 0) { cur--; render(); } });
    $('c-reset').addEventListener('click', function () { cur = 0; render(); });
    $('c-edit').addEventListener('click', function () {
      clearSol(); $('c-msg').textContent = '可以继续改棋盘，改好后再点“求解”。'; render();
    });
    document.addEventListener('keydown', function (e) {
      if (!sol || TL.current !== 'chess') return;
      if (e.key === 'ArrowRight') $('c-next').click();
      if (e.key === 'ArrowLeft') $('c-prev').click();
    });
    render();
  }

  TL.modules.chess = { init: init };
}());
