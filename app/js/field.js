/* Карта земли: монстры гуляют по полянке, герой ходит по ней сам; нажал на монстра — «Напасть?».
   В каждом бою задания вперемешку (математика, русский, таблица, повторение) — по темам этой земли.
   Босс спит в логове под печатью: ключ собирается из частей, которые выпадают с монстров.
   st.fields[r] — монстры земли r, st.keys[r] — собрано частей ключа. Пройденные земли открыты для фарма. */
(function () {
  var st = A.st, hs = A.hs, esc = A.esc, SCR = A.SCREENS, ACT = A.ACT, ui = A.ui;
  var KEY_N = 4, KEY_CHANCE = 0.5, MOBS_N = 7;
  // места на поляне (x, y в %): верх по центру — логово босса, низ справа — торговец, низ по центру — герой
  var SPOTS = [[18, 24], [80, 26], [32, 38], [66, 40], [14, 52], [50, 54], [84, 56], [28, 68], [66, 70], [12, 82], [44, 80]];

  function region() { return Math.floor(st().pos / ROAD.SLOTS.length); }
  function viewR() { var cur = region(); return ui.viewR == null || ui.viewR > cur ? cur : ui.viewR; }
  function bossI(r) { return r * ROAD.SLOTS.length + ROAD.SLOTS.length - 1; }
  function keys(r) { return (st().keys || {})[r] || 0; }
  function bossOpen(r) { return r < region() || keys(r) >= KEY_N; }

  // новый монстр земли: вид — один из четырёх монстров земли или стая; уровень плавает на 0–2
  function spawn(s, r, f, free) {
    var info = ROAD.info(r * ROAD.SLOTS.length, s), land = info.land, c = info.circle;
    var suf = c ? ' ' + ['', '', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][c + 1] : '';
    var horde = !f.mobs.some(function (m) { return m.horde; }) && U.chance(0.5), sp = horde ? land.horde : U.pick(land.mobs);
    var off = U.rnd(0, 2), spot = U.pick(free);
    return { id: ++f.seq, icon: sp[0], name: sp[1] + suf, base: sp[1], horde: horde, lvl: c * 30 + info.rr * 2 + 1 + off, k: 1 + 0.08 * off,
      x: spot[0] + U.rnd(-3, 3), y: spot[1] + U.rnd(-3, 3), born: Date.now() };
  }
  function freeSpots(f) {
    return SPOTS.filter(function (p) { return !f.mobs.some(function (m) { return Math.abs(m.x - p[0]) < 10 && Math.abs(m.y - p[1]) < 10; }); });
  }
  function field(r) {
    var s = st();
    s.fields = s.fields || {};
    var f = s.fields[r] || (s.fields[r] = { mobs: [], seq: 0 });
    while (f.mobs.length < MOBS_N) { var fr = freeSpots(f); if (!fr.length) break; f.mobs.push(spawn(s, r, f, fr)); }
    // храним поляны только текущей и последней открытой земли — сохранение не разрастается
    for (var k in s.fields) if (+k !== r && +k !== region()) delete s.fields[k];
    return f;
  }
  function findMob(id) {
    var s = st();
    for (var r in s.fields || {}) { var m = s.fields[r].mobs.find(function (x) { return x.id === +id; }); if (m) return { r: +r, mob: m }; }
    return null;
  }
  // для боя: монстр поляны + сведения о его земле (вид боя — «поле», задания вперемешку)
  A.fieldFight = function (id) {
    var fm = findMob(id); if (!fm) return null;
    var info = Object.assign({}, ROAD.info(fm.r * ROAD.SLOTS.length, st()));
    info.kind = fm.mob.horde ? 'fieldHorde' : 'field';
    return { r: fm.r, info: info, mob: fm.mob };
  };
  // победа на поляне: монстр исчезает, на его место приходит новый; часть ключа — с шансом (две неудачи подряд — третья точно)
  A.fieldWon = function (run) {
    var s = st(), f = s.fields && s.fields[run.fieldR], out = {};
    if (f) {
      f.mobs = f.mobs.filter(function (m) { return m.id !== run.fieldId; });
      var fr = freeSpots(f); if (fr.length) f.mobs.push(spawn(s, run.fieldR, f, fr));
    }
    if (run.fieldR === region() && keys(run.fieldR) < KEY_N) {
      s.keys = s.keys || {};
      if (U.chance(KEY_CHANCE) || (s.keyMiss || 0) >= 2) { s.keys[run.fieldR] = keys(run.fieldR) + 1; s.keyMiss = 0; out.key = s.keys[run.fieldR]; }
      else s.keyMiss = (s.keyMiss || 0) + 1;
    }
    out.n = KEY_N;
    return out;
  };
  A.KEY_N = KEY_N;

  /* ---------- экран карты ---------- */
  SCR.map = function () {
    var s = st(), H = hs(), d = S.day(), goal = s.settings.goal, pct = Math.min(100, d.sec / (goal * 60) * 100);
    var q = RPG.quests(s), qReady = q.filter(function (x) { return x.done && !x.claimed; }).length, dueN = S.due().length;
    // шапка (герой, цель дня, меню) — как раньше
    var hud = '<div class="hud"><div class="top"><button class="hero-btn" data-act="hero"><span class="hb-ava">' + A.art(s.avatar) + '</span><span class="hb-lvl">' + s.hero.lvl + '</span></button>' +
      '<div class="hb-info"><b>' + esc(A.heroName()) + '</b> <small>' + H.title + '</small>' + A.xpBar() + '</div>' +
      '<div class="pills"><span title="Золото">🪙 ' + s.coins + '</span><span title="Серия дней">🔥 ' + S.streakNow() + '</span></div>' +
      '<button class="icon" data-act="logout" title="Сменить игрока">🚪</button>' +
      (A.isApp ? '' : '<button class="icon" data-act="parent" title="Для родителей">⚙️</button>') + '</div>' +
      '<div class="goal"><div class="goalbar"><i style="width:' + pct + '%"></i></div><span>Цель дня: <b>' + Math.floor(d.sec / 60) + '</b>/' + goal + ' мин' + (pct >= 100 ? ' ✅' : '') + '</span></div>' +
      '<div class="menu">' +
      '<button data-act="quests">📜<small>Квесты</small>' + (qReady ? '<b class="dot">' + qReady + '</b>' : '') + '</button>' +
      '<button data-act="shop">🛒<small>Лавка</small></button>' +
      '<button data-act="errors">👻<small>Призраки</small>' + (s.errors.length ? '<b class="dot' + (dueN ? ' hot' : '') + '">' + s.errors.length + '</b>' : '') + '</button>' +
      '<button data-act="beasts">📖<small>Бестиарий</small></button>' +
      '<button data-act="ach">🏆<small>Награды</small></button></div></div>';
    return hud + landHTML(viewR());
  };
  function kparts(kn) { var h = ''; for (var i = 0; i < KEY_N; i++) h += '<i' + (i < kn ? ' class="on"' : '') + '>🗝️</i>'; return h; }
  A.kparts = kparts;
  function landHTML(r) {
    var s = st(), cur = region(), info = ROAD.info(r * ROAD.SLOTS.length, s), th = info.land, f = field(r), c = info.circle;
    var boss = RPG.monster(ROAD.info(bossI(r), s)), beaten = r < cur, open = bossOpen(r), kn = keys(r);
    var pic = window.MAPS && MAPS[r % LANDS.length + 1];
    var head = '<div class="land-h"><button class="x" data-act="landGo" data-r="' + (r - 1) + '"' + (r > 0 ? '' : ' disabled') + '>◀</button>' +
      '<div class="land-t"><b>' + (c ? 'Круг ' + (c + 1) + ' · ' : '') + 'Земля ' + (info.rr + 1) + ' · ' + th.name + '</b>' +
      '<small>➗ ' + TOPICS[info.mathTopic].title + ' · 📖 ' + TOPICS[info.rusTopic].title + ' · ✖️ таблица</small></div>' +
      '<button class="x" data-act="landGo" data-r="' + (r + 1) + '"' + (r < cur ? '' : ' disabled') + '>▶</button></div>';
    var goalLine = beaten ? '<div class="keybar done">👑 Босс земли повержен — здесь можно фармить ресурсы</div>'
      : '<div class="keybar">Ключ от логова: <span class="kparts">' + kparts(kn) + '</span> ' + (open ? '<b>собран — буди босса!</b>' : '<small>части выпадают с монстров</small>') + '</div>';
    var mobs = f.mobs.map(function (m, k) {
      var dur = 5 + (m.id * 37 % 50) / 10, dx = (m.id % 2 ? 1 : -1) * (14 + m.id * 7 % 16);
      return '<button class="fmob' + (m.horde ? ' horde-m' : '') + (Date.now() - m.born < 3000 ? ' newborn' : '') + '" data-act="fmob" data-id="' + m.id + '" ' +
        'style="left:' + m.x + '%;top:' + m.y + '%;--dur:' + dur + 's;--dx:' + dx + 'px;--dl:-' + (k * 0.7) + 's">' +
        '<span class="fm-art">' + (m.horde ? A.art(m.base, m.icon) + A.art(m.base, m.icon) + A.art(m.base, m.icon) : A.art(m.base, m.icon)) + '</span>' +
        '<span class="fm-lvl">' + m.lvl + '</span></button>';
    }).join('');
    var lair = '<button class="lair' + (beaten ? ' beaten' : open ? ' open' : ' locked') + (info.circleLen - 1 === info.rr ? ' final' : '') + '" data-act="lair" data-r="' + r + '" style="left:50%;top:11%">' +
      '<span class="fm-art">' + A.art(boss.base, boss.icon) + '</span>' + (open ? '' : '<span class="lock">🔒</span>') +
      '<small>' + (beaten ? '👑 повержен' : open ? '⚔️ ' + boss.name : 'Логово босса') + '</small></button>';
    var npc = '<button class="fnpc" data-act="merchant" data-r="' + r + '" style="left:86%;top:88%">' + A.art('merchant', '🧙') + '<small>Торговец</small></button>';
    var hp = ui.heroXY || [50, 90];
    var me = '<div class="fhero" id="fhero" style="left:' + hp[0] + '%;top:' + hp[1] + '%">' + A.art(s.avatar) + '</div>';
    return '<div class="land">' + head + goalLine +
      '<div class="field' + (pic ? ' pic' : '') + '" id="field" style="--rbg:' + th.bg + (pic ? ';background-image:url(' + pic + ')' : '') + '">' +
      lair + mobs + npc + me + '</div></div>';
  }
  // поляна занимает весь экран под шапкой; нажатие по траве — герой идёт туда
  A.AFTER.map = function () {
    var fl = document.getElementById('field'); if (!fl) return;
    fl.style.height = Math.max(380, window.innerHeight - fl.getBoundingClientRect().top - window.scrollY - 6) + 'px';
    var over = document.documentElement.scrollHeight - window.innerHeight; // поля и отступы страницы — без прокрутки
    if (over > 0) fl.style.height = Math.max(380, fl.offsetHeight - over) + 'px';
    fl.addEventListener('click', function (e) {
      if (e.target !== fl) return;
      var b = fl.getBoundingClientRect();
      walk((e.clientX - b.left) / b.width * 100, (e.clientY - b.top) / b.height * 100);
    });
  };
  function walk(x, y, then) {
    var h = document.getElementById('fhero'), old = ui.heroXY || [50, 90];
    x = Math.max(6, Math.min(94, x)); y = Math.max(8, Math.min(94, y));
    ui.heroXY = [x, y];
    if (!h) { if (then) then(); return; }
    var dist = Math.hypot(x - old[0], y - old[1]), ms = Math.min(900, 250 + dist * 12);
    h.classList.toggle('left', x < old[0]); h.classList.add('walking');
    h.style.transitionDuration = ms + 'ms'; h.style.left = x + '%'; h.style.top = y + '%';
    setTimeout(function () { h.classList.remove('walking'); if (then) then(); }, ms);
  }
  ACT.landGo = function (d) { var r = +d.r; if (r < 0 || r > region()) return; ui.viewR = r; ui.heroXY = null; A.render(); };
  ACT.fmob = function (d) {
    var fm = findMob(d.id); if (!fm) return;
    walk(fm.mob.x + (fm.mob.x > 50 ? -9 : 9), fm.mob.y + 4, function () { openMob(fm); });
  };
  ACT.lair = function (d) {
    var r = +d.r;
    if (!bossOpen(r)) { A.toast('🔒 Логово запечатано. Собери ключ: ' + keys(r) + ' из ' + KEY_N + ' 🗝️ — части выпадают с монстров этой земли', 3200); return; }
    walk(50, 22, function () { A.openStart(bossI(r)); });
  };
  // окно «Напасть?» для монстра поляны
  function openMob(fm) {
    var s = st(), m = fm.mob, f = A.fieldFight(m.id), sp = LEVEL.spec(f.info), H = hs();
    var foe = RPG.foe(fm.r, sp, s.settings, false, m.k);
    A.pendingFoe = { f: m.id, foe: foe, buff: {} };
    var hit = RPG.hurt(foe, { def: H.def, hp: H.hp }), survive = Math.ceil(H.hp / hit) - 1;
    var hits = m.horde ? sp.mobs : Math.max(1, Math.ceil(foe.hp / (H.atk * 1.15)));
    A.modal('<div class="st-ic">' + A.art(m.base, m.icon) + '</div><h2>' + m.name + '</h2><div class="muted">Уровень ' + m.lvl + (m.horde ? ' · стая из ' + sp.mobs : '') + '</div>' +
      '<div class="vsbox"><div><b>⚔️ ' + H.atk + '</b><small>твоя сила</small></div><div><b>❤️ ' + H.hp + '</b><small>твоё здоровье</small></div>' +
      '<div><b>' + (m.horde ? '👾 ' + sp.mobs : '❤️ ' + foe.hp) + '</b><small>' + (m.horde ? 'в стае' : 'у монстра') + '</small></div></div>' +
      '<ul class="st-list"><li>🎯 Победишь примерно за <b>' + hits + '</b> ' + U.plural(hits, 'верный ответ', 'верных ответа', 'верных ответов') + '</li>' +
      '<li>💢 Выдержишь <b>' + survive + '</b> ' + U.plural(survive, 'ошибку', 'ошибки', 'ошибок') + '</li>' +
      '<li>📚 Задания вперемешку: математика, русский, таблица умножения</li>' +
      (fm.r === region() && !bossOpen(fm.r) ? '<li>🗝️ Может выпасть часть ключа от логова босса</li>' : '') + '</ul>' +
      A.buffsHTML(s) +
      '<button class="btn big" data-act="goField" data-f="' + m.id + '">Напасть! ⚔️</button>' +
      '<button class="btn ghost" data-act="close">Отойти</button>');
  }
})();
