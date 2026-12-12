/* Хранилище. Несколько игроков на одном устройстве: у каждого свой прогресс (дорога, герои, вещи, ошибки,
   статистика) под своим ключом localStorage; общий список игроков с PIN и PIN родителя — в doroga5.players.
   Всё локально, без интернета. Пока никто не вошёл (экран входа, тесты), st — временный прогресс в памяти. */
var S = (function () {
  var OLD_KEY = 'doroga5.v1', REG_KEY = 'doroga5.players', P_KEY = 'doroga5.p.', DAY = 864e5;
  // через сколько повторять ошибку после верного ответа: коробка 0 → сразу, 1 → через день, 2 → через 3 дня; потом — выучено
  var BOX_DELAY = [0, 0.8 * DAY, 2.8 * DAY];
  var st, reg, cur = null;

  function def() {
    return {
      v: 1, created: Date.now(),
      coins: 0, avatar: '🦸', owned: ['🦸', '🧙', '🧝'],
      hero: { name: '', cls: '', lvl: 1, xp: 0, pet: 'none' }, heroes: {}, // heroes — остальные герои игрока (не активный)
      inv: [], eq: { weapon: 0, helm: 0, armor: 0, amulet: 0 }, itemSeq: 0, crystals: 0, shop: null, pets: ['none'],
      potions: 0, bestiary: {}, quests: null, circles: {},
      res: { wood: 0, ore: 0, leather: 0, essence: 0 }, buffs: { str: 0, acc: 0 }, merchants: {},
      mapV: 1, fields: {}, keys: {}, keyMiss: 0, // поляны земель, части ключа от логова босса
      pos: 0, levels: {},          // pos — номер текущего уровня на дороге; levels[i] = {stars, time, plays}
      errors: [], fixed: 0, errSeq: 0,
      days: {}, topics: {}, mult: {}, recent: [],
      ach: {}, streak: { count: 0, last: '' },
      totals: { tasks: 0, ok: 0, levels: 0, bosses: 0, bestCombo: 0, multOk: 0 },
      settings: { goal: 20, allowErr: 3, idle: 30, sound: true, off: {}, test: false, v: 2, mental: true } // mental — математика «в уме» (15.11.2026)
    };
  }
  function merge(a, b) {
    for (var k in b) {
      if (a[k] === undefined) a[k] = b[k];
      else if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && typeof a[k] === 'object') merge(a[k], b[k]);
    }
    return a;
  }
  function ls(k, v) {
    try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { }
    return null;
  }
  function fresh(raw) {
    var x;
    try { x = raw ? JSON.parse(raw) : null; } catch (e) { x = null; }
    // версия 2: бои короче, монстры бьют слабее — герой выдерживает на одну ошибку больше (смотрим до merge: он допишет v)
    if (x && x.settings && !x.settings.v && x.settings.allowErr === 2) x.settings.allowErr = 3;
    // карта-поляна (09.11.2026): пройденные кружки текущей земли засчитываются частями ключа, позиция — на начало земли
    if (x && !x.mapV && x.pos) {
      var k = x.pos % 6, r0 = (x.pos - k) / 6;
      x.keys = x.keys || {}; if (k) x.keys[r0] = Math.min(4, k);
      x.pos = r0 * 6;
    }
    x = x ? merge(x, def()) : def();
    if (!x.inv.length && !x.eq.weapon) RPG.starterItems(x); // новый игрок (или прогресс до появления предметов)
    RPG.fixWeapons(x); // меч у мага из старых версий становится посохом той же редкости
    return x;
  }

  /* ---------- игроки ---------- */
  function saveReg() { ls(REG_KEY, JSON.stringify(reg)); }
  function loadReg() {
    try { reg = JSON.parse(ls(REG_KEY) || 'null'); } catch (e) { reg = null; }
    if (reg) return;
    reg = { v: 1, list: [], parentPin: '', seq: 0 };
    // прогресс версии без игроков становится первым игроком (PIN он придумает при первом входе)
    var old = ls(OLD_KEY);
    if (old) {
      try {
        var o = JSON.parse(old), id = 'p' + (++reg.seq);
        ls(P_KEY + id, old);
        reg.parentPin = (o.settings && o.settings.pin) || '';
        reg.list.push({ id: id, name: (o.hero && o.hero.name) || 'Игрок', pin: '', avatar: o.avatar || '🦸', lvl: (o.hero && o.hero.lvl) || 1 });
      } catch (e) { }
    }
    saveReg();
  }
  function pinHash(id, pin) { var h = 5381, x = id + ':' + pin; for (var i = 0; i < x.length; i++) h = (h * 33 + x.charCodeAt(i)) >>> 0; return 'h' + h.toString(36); }
  function player(id) { return reg.list.find(function (p) { return p.id === id; }); }
  function login(id) {
    cur = id; st = fresh(ls(P_KEY + id));
    st.hero.name = player(id).name;
    U.soundOn = st.settings.sound;
    save();
    return st;
  }

  function load() { loadReg(); cur = null; st = fresh(null); U.soundOn = st.settings.sound; return st; }
  function save() {
    if (!cur) return;
    ls(P_KEY + cur, JSON.stringify(st));
    var p = player(cur);
    if (p) { p.avatar = st.avatar; p.lvl = st.hero.lvl; p.cls = st.hero.cls; p.last = Date.now(); saveReg(); }
  }

  function day(d) {
    d = d || U.today();
    if (!st.days[d]) st.days[d] = { sec: 0, raw: 0, tasks: 0, ok: 0, lv: 0, fail: 0 };
    var x = st.days[d];
    ['wins', 'combo', 'perfect', 'fixed', 'mult', 'crit', 'skill', 'loot'].forEach(function (k) { if (x[k] === undefined) x[k] = 0; });
    return x;
  }

  // засчитанное время: не больше разумного на одно задание — «сидение» без решения не копится
  function addTime(raw, credited) {
    var d = day();
    d.raw += raw; d.sec += credited;
    if (d.sec >= st.settings.goal * 60 && st.streak.last !== U.today()) {
      var y = U.today(new Date(Date.now() - DAY));
      st.streak.count = st.streak.last === y ? st.streak.count + 1 : 1;
      st.streak.last = U.today();
      return true; // цель дня выполнена только что
    }
    return false;
  }
  function streakNow() {
    var y = U.today(new Date(Date.now() - DAY));
    return st.streak.last === U.today() || st.streak.last === y ? st.streak.count : 0;
  }

  function isRecent(key) { return st.recent.indexOf(key) >= 0; }
  function addRecent(key) {
    st.recent.push(key);
    if (st.recent.length > 250) st.recent.splice(0, st.recent.length - 250);
  }

  function multWeight(a, b) {
    var f = st.mult[Math.min(a, b) + 'x' + Math.max(a, b)];
    if (!f) return 2;
    var miss = f.bad / (f.n + 1), slow = f.slow / (f.n + 1);
    return 0.5 + 6 * miss + 2 * slow + (f.n < 3 ? 1 : 0);
  }

  // итог одного ответа
  function result(t, ok, sec) {
    var d = day(), now = Date.now();
    d.tasks++; st.totals.tasks++;
    if (ok) { d.ok++; st.totals.ok++; }
    var ts = st.topics[t.topic] || (st.topics[t.topic] = { n: 0, bad: 0 });
    ts.n++; ts.last = now; if (!ok) ts.bad++;
    if (t.fact) {
      var f = st.mult[t.fact] || (st.mult[t.fact] = { n: 0, bad: 0, slow: 0 });
      f.n++; if (!ok) f.bad++; if (sec > (t.slow || 8)) f.slow++;
      if (ok) { st.totals.multOk++; d.mult++; }
    }
    addRecent(t.key);
    var fixedNow = false;
    if (t.fromErr) {
      var it = st.errors.find(function (e) { return e.id === t.fromErr; });
      if (it) {
        if (!ok) { it.box = 0; it.due = now; it.wrong++; }
        else if (it.due <= now) {
          it.box++;
          if (it.box >= BOX_DELAY.length) { st.errors.splice(st.errors.indexOf(it), 1); st.fixed++; d.fixed++; fixedNow = true; }
          else it.due = now + BOX_DELAY[it.box];
        }
      }
    } else if (!ok) {
      var ex = st.errors.find(function (e) { return e.task.key === t.key; });
      if (ex) { ex.box = 0; ex.due = now; ex.wrong++; }
      else {
        var copy = JSON.parse(JSON.stringify(t));
        delete copy.fromErr; delete copy.id;
        st.errors.push({ id: ++st.errSeq, task: copy, box: 0, due: now, wrong: 1, added: now });
      }
    }
    return fixedNow;
  }
  function due(subjFilter, max) {
    var now = Date.now();
    return st.errors.filter(function (e) { return e.due <= now && (!subjFilter || subjFilter.indexOf(e.task.subj) >= 0); })
      .sort(function (a, b) { return a.due - b.due; }).slice(0, max || 99);
  }
  function errorsForTraining() {
    return st.errors.slice().sort(function (a, b) { return a.due - b.due; });
  }

  /* ---------- Награды ---------- */
  var ACH = [
    { id: 'first', icon: '👣', name: 'Первая победа', text: 'Победи первого монстра', ok: function () { return st.totals.levels >= 1; } },
    { id: 'lv10', icon: '🧭', name: 'Охотник', text: 'Победи 10 монстров', ok: function () { return st.totals.levels >= 10; } },
    { id: 'lv30', icon: '🗺️', name: 'Гроза земель', text: 'Победи 30 монстров', ok: function () { return st.totals.levels >= 30; } },
    { id: 'lv60', icon: '🏔️', name: 'Легенда дороги', text: 'Победи 60 монстров', ok: function () { return st.totals.levels >= 60; } },
    { id: 'boss1', icon: '⚔️', name: 'Победитель босса', text: 'Победи первого босса', ok: function () { return st.totals.bosses >= 1; } },
    { id: 'boss5', icon: '🛡️', name: 'Убийца боссов', text: 'Победи 5 боссов', ok: function () { return st.totals.bosses >= 5; } },
    { id: 'hero5', icon: '⭐', name: 'Стражник', text: 'Достигни 5 уровня героя', ok: function () { return st.hero.lvl >= 5; } },
    { id: 'hero10', icon: '🌟', name: 'Рыцарь', text: 'Достигни 10 уровня героя', ok: function () { return st.hero.lvl >= 10; } },
    { id: 'hero20', icon: '💫', name: 'Герой', text: 'Достигни 20 уровня героя', ok: function () { return st.hero.lvl >= 20; } },
    { id: 'perfect', icon: '🎯', name: 'Без единой царапины', text: 'Пройди уровень на 3 звезды', ok: function () { return Object.keys(st.levels).some(function (k) { return st.levels[k].stars === 3; }); } },
    { id: 'combo10', icon: '🔥', name: 'Серия ×10', text: '10 верных ответов подряд', ok: function () { return st.totals.bestCombo >= 10; } },
    { id: 'combo25', icon: '☄️', name: 'Серия ×25', text: '25 верных ответов подряд', ok: function () { return st.totals.bestCombo >= 25; } },
    { id: 'fix10', icon: '👻', name: 'Охотник за призраками', text: 'Исправь 10 ошибок', ok: function () { return st.fixed >= 10; } },
    { id: 'fix50', icon: '🧠', name: 'Изгнатель призраков', text: 'Исправь 50 ошибок', ok: function () { return st.fixed >= 50; } },
    { id: 'goal', icon: '📅', name: 'Цель дня', text: 'Выполни дневную цель', ok: function () { return st.streak.count >= 1; } },
    { id: 'streak3', icon: '🔥', name: 'Три дня подряд', text: 'Выполняй цель 3 дня подряд', ok: function () { return st.streak.count >= 3; } },
    { id: 'streak7', icon: '🏅', name: 'Неделя без пропусков', text: 'Выполняй цель 7 дней подряд', ok: function () { return st.streak.count >= 7; } },
    { id: 'streak30', icon: '👑', name: 'Месяц силы воли', text: 'Выполняй цель 30 дней подряд', ok: function () { return st.streak.count >= 30; } },
    { id: 'ok500', icon: '✅', name: '500 верных ответов', text: 'Дай 500 верных ответов', ok: function () { return st.totals.ok >= 500; } },
    { id: 'ok2000', icon: '💯', name: '2000 верных ответов', text: 'Дай 2000 верных ответов', ok: function () { return st.totals.ok >= 2000; } },
    { id: 'mult', icon: '✖️', name: 'Мастер умножения', text: 'Реши верно 300 примеров на умножение', ok: function () { return st.totals.multOk >= 300; } },
    { id: 'beast20', icon: '📖', name: 'Знаток монстров', text: 'Собери в бестиарий 20 разных монстров', ok: function () { return Object.keys(st.bestiary).length >= 20; } },
    { id: 'legend', icon: '🟠', name: 'Легендарная находка', text: 'Добудь легендарный предмет', ok: function () { return st.inv.some(function (x) { return x.r === 3; }); } },
    { id: 'forge', icon: '🔨', name: 'Кузнец', text: 'Улучши предмет до +3', ok: function () { return st.inv.some(function (x) { return x.up >= 3; }); } },
    { id: 'rich', icon: '💰', name: 'Сокровищница', text: 'Накопи 500 золота', ok: function () { return st.coins >= 500; } }
  ];
  function checkAch() {
    var got = [];
    ACH.forEach(function (a) { if (!st.ach[a.id] && a.ok()) { st.ach[a.id] = Date.now(); got.push(a); } });
    return got;
  }

  return {
    load: load, save: save, get st() { return st; }, def: def, day: day, addTime: addTime, streakNow: streakNow,
    isRecent: isRecent, multWeight: multWeight, result: result, due: due, errorsForTraining: errorsForTraining,
    ACH: ACH, checkAch: checkAch,
    importJSON: function (txt) { var o = JSON.parse(txt); if (!o || o.v !== 1) throw new Error('не тот формат'); st = merge(o, def()); st.hero.name = player(cur).name; save(); },
    reset: function () { st = def(); st.hero.name = player(cur).name; RPG.starterItems(st); save(); },
    // игроки
    players: function () { return reg.list.slice().sort(function (a, b) { return (b.last || 0) - (a.last || 0); }); },
    player: player, current: function () { return cur; },
    hasPin: function (id) { var p = player(id); return !!(p && p.pin); },
    checkPin: function (id, pin) { var p = player(id); return !!p && p.pin === pinHash(id, pin); },
    setPin: function (id, pin) { player(id).pin = pinHash(id, pin); saveReg(); },
    login: login,
    logout: function () { save(); cur = null; st = fresh(null); },
    create: function (name) { var id = 'p' + (++reg.seq); reg.list.push({ id: id, name: name, pin: '', avatar: '🦸', lvl: 1, last: Date.now() }); saveReg(); return id; },
    remove: function (id) { reg.list = reg.list.filter(function (p) { return p.id !== id; }); try { localStorage.removeItem(P_KEY + id); } catch (e) { } saveReg(); },
    rename: function (name) { player(cur).name = name; st.hero.name = name; save(); },
    parentPin: function (v) { if (v === undefined) return reg.parentPin; reg.parentPin = v; saveReg(); }
  };
})();
RG.api.isRecent = function (k) { return S.isRecent(k); };
MG.api.multWeight = function (a, b) { return S.multWeight(a, b); };
MG.api.mental = function () { return !S.st || S.st.settings.mental !== false; };
