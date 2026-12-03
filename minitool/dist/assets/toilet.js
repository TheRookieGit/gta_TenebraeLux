/* 如厕礼仪 — logic ported from 4_如厕礼仪.html (ES2017).
   Each door has its own 有人 / 施工 buttons; tapping the active one again clears it. */
(function () {
  'use strict';
  var TL = window.TL;
  var st;
  var $ = function (id) { return document.getElementById(id); };
  var save = function () { TL.store.set('tl_toilet', st); };

  function best() {
    var ppl = [], free = [];
    st.doors.forEach(function (v, i) { if (v === 1) ppl.push(i); if (v === 0) free.push(i); });
    if (!ppl.length || !free.length) return { list: [], d: 0 };
    var bd = -1, list = [];
    free.forEach(function (i) {
      var d = Math.min.apply(null, ppl.map(function (p) { return Math.abs(p - i); }));
      if (d > bd) { bd = d; list = [i]; } else if (d === bd) list.push(i);
    });
    return { list: list, d: bd };
  }
  function render() {
    var b = best(), one = b.list.length === 1;
    $('t-doors').innerHTML = st.doors.map(function (v, i) {
      var isA = b.list.indexOf(i) >= 0;
      return '<div class="dc"><div class="d' + (v === 1 ? ' p' : v === 2 ? ' x' : '') + (isA ? (one ? ' ans' : ' tie') : '') + '" aria-label="' + (i + 1) + '号门 ' + (v === 1 ? '有人' : v === 2 ? '施工中' : '空') + '">' +
        '<span class="ic">' + (v === 1 ? '有人' : v === 2 ? '施工' : '') + '</span><span class="knob"></span><span class="no">' + (i + 1) + '</span></div>' +
        '<button type="button" class="mk" data-i="' + i + '" data-t="1" aria-pressed="' + (v === 1) + '" aria-label="' + (i + 1) + '号门有人">有人</button>' +
        '<button type="button" class="mk x" data-i="' + i + '" data-t="2" aria-pressed="' + (v === 2) + '" aria-label="' + (i + 1) + '号门施工中">施工</button></div>';
    }).join('');
    $('t-ans').innerHTML = st.doors.indexOf(1) < 0 ? '在那个人所在的门下面点“有人”。' :
      !b.list.length ? '没有可选的空门。' :
      one ? '选 <b>' + (b.list[0] + 1) + '</b> 号门<br>离最近的人 ' + b.d + ' 格' :
      '<b>' + b.list.map(function (i) { return i + 1; }).join(' / ') + '</b>一样远（离人 ' + b.d + ' 格），需要你判断';
    save();
  }

  function init(saved) {
    st = { doors: saved && Array.isArray(saved.doors) && saved.doors.length === 7 ? saved.doors : [0, 0, 0, 0, 0, 0, 0] };
    $('t-doors').addEventListener('click', function (e) {
      var b = e.target.closest('[data-t]'); if (!b) return;
      var i = Number(b.dataset.i), t = Number(b.dataset.t);
      st.doors[i] = st.doors[i] === t ? 0 : t; render();
    });
    $('t-clr').addEventListener('click', function () { st.doors = [0, 0, 0, 0, 0, 0, 0]; render(); });
    render();
  }

  TL.modules.toilet = { init: init };
}());
