/* Ядро интерфейса: общее состояние, отрисовка экранов, окна и подсказки, события, запуск.
   Экраны и действия добавляют battle.js (бой, итоги, сундук) и screens.js (карта, герой, лавка, родители…):
   A.SCREENS[имя] = () => html, A.ACT[действие] = (data, кнопка) => …, A.AFTER[имя] — что сделать после отрисовки. */
var A = (function () {
  var A = { scr: 'login', run: null, root: null, SCREENS: {}, ACT: {}, AFTER: {} };
  A.ui = { pickCls: 'warrior', shopTab: 'gear', parentTab: 'stats', pin: null }; // состояние экранов (вкладки, ввод PIN)

  A.st = function () { return S.st; };
  A.hs = function () { return RPG.stats(S.st); };
  A.esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  A.strip = function (s) {
    return String(s || '').replace(/<span class="fr"><span>(.*?)<\/span><span>(.*?)<\/span><\/span>/g, ' $1/$2')
      .replace(/<svg[\s\S]*<\/svg>/, '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  };
  A.starsHTML = function (n, max) { var s = ''; for (var i = 0; i < (max || 3); i++) s += '<span class="' + (i < n ? 'on' : '') + '">★</span>'; return s; };
  A.heroName = function () { return S.st.hero.name || 'Герой'; };
  // иконка предмета/умения (game-icons.net): белый силуэт, перекрашивается через color
  A.icon = function (name, color, cls) {
    var d = ICONS[name] || ICONS['crystal-cluster'];
    return '<svg class="gi ' + (cls || '') + '" viewBox="0 0 512 512"' + (color ? ' style="color:' + color + '"' : '') + '><path fill="currentColor" d="' + d + '"/></svg>';
  };
  // рисунок из art.js (tools/gen-art.py), а если его нет — эмодзи/запасной текст
  A.art = function (key, fallback, cls) {
    var src = window.ART && ART[key];
    return src ? '<img class="art ' + (cls || '') + '" src="' + src + '" alt="">' : (fallback === undefined ? key : fallback);
  };
  // предмет: рисунок со свечением цвета редкости; сломанный — серый с красным; без рисунка — силуэт game-icons
  A.itemIcon = function (it, cls) {
    var col = it.dur > 0 ? RPG.RARITY[it.r].color : '#ff4d5a', src = window.ART && ART[it.base];
    if (!src) return A.icon(RPG.base(it.base).icon, col, cls);
    return '<img class="gi art ' + (cls || '') + (it.dur > 0 ? '' : ' broken-art') + '" src="' + src + '" alt="" style="filter: drop-shadow(0 0 5px ' + col + ')">';
  };
  A.xpBar = function () { var h = S.st.hero; return '<div class="xpbar"><i style="width:' + Math.min(100, h.xp / RPG.need(h.lvl) * 100) + '%"></i></div>'; };

  A.render = function () {
    A.root.innerHTML = A.SCREENS[A.scr]();
    A.root.className = 'scr-' + A.scr;
    if (A.AFTER[A.scr]) A.AFTER[A.scr]();
  };
  A.go = function (s) { A.scr = s; A.closeModal(); window.scrollTo(0, 0); A.render(); };
  A.modal = function (html, cls) {
    A.closeModal();
    var m = document.createElement('div');
    m.className = 'modal'; m.id = 'modal';
    m.innerHTML = '<div class="modal-card ' + (cls || '') + '">' + html + '</div>';
    document.body.appendChild(m);
  };
  A.closeModal = function () { var m = document.getElementById('modal'); if (m) m.remove(); };
  A.toast = function (html, ms) {
    var t = document.createElement('div');
    t.className = 'toast'; t.innerHTML = html;
    document.body.appendChild(t);
    setTimeout(function () { t.classList.add('out'); }, ms || 2600);
    setTimeout(function () { t.remove(); }, (ms || 2600) + 500);
  };
  A.confetti = function (em) {
    em = em || ['🎉', '⭐', '✨', '🪙', '💎'];
    for (var i = 0; i < 26; i++) {
      var c = document.createElement('span');
      c.className = 'confetti'; c.textContent = U.pick(em);
      c.style.left = U.rnd(0, 100) + 'vw'; c.style.animationDelay = (Math.random() * 0.6) + 's';
      document.body.appendChild(c);
      setTimeout(function (x) { x.remove(); }.bind(null, c), 2600);
    }
  };
  A.ACT.close = function () { A.closeModal(); };
  A.ACT.map = function () { A.run = null; A.go('map'); };

  // кнопка «назад» на Android (вызывает обёртка APK); true — обработали сами
  function back() {
    if (document.getElementById('modal')) { A.closeModal(); return true; }
    if (A.scr === 'login') return false;
    if (A.scr === 'pin') { A.ACT.pinBack(); return true; }
    if (A.scr === 'map' || A.scr === 'pick') return false;
    if (A.scr === 'task') { A.ACT.quit(); return true; }
    if (A.scr === 'result' || A.scr === 'chest') A.run = null;
    A.go('map'); return true;
  }

  function init() {
    S.load();
    // ?test в адресе (веб-версия) — режим тестирования для игрока, который войдёт: кнопки «Верно/Ошибка», весь бестиарий
    A.testFromUrl = /[?&]test(=|&|$)/.test(location.search);
    // внутри APK игра грузится с doroga.local (см. MainActivity) — там нет раздела родителей
    A.isApp = location.hostname === 'doroga.local';
    A.root = document.getElementById('app');
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]');
      if (!b || b.disabled) return;
      if (document.getElementById('modal') && !b.closest('.modal')) return;
      if (A.ACT[b.dataset.act]) A.ACT[b.dataset.act](b.dataset, b);
    });
    document.addEventListener('pointerdown', function () { if (A.run) A.run.lastInput = Date.now(); }, true);
    document.addEventListener('keydown', function (e) { if (A.run) A.run.lastInput = Date.now(); if (A.scr === 'task' && A.run) A.battleKey(e); });
    document.addEventListener('change', function (e) { if (A.onChange) A.onChange(e); });
    setInterval(function () { A.tick(); }, 1000);
    A.scr = 'login'; // на одном телефоне может играть несколько детей — каждый входит под своим PIN
    A.render();
  }

  A.app = { init: init, back: back, _run: function () { return A.run; } };
  return A;
})();
var APP = A.app;
document.addEventListener('DOMContentLoaded', APP.init);
