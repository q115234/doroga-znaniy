/* Снаряжение: герои игрока, надетое, рюкзак, кузница (улучшение, починка, разборка) и лавка. */
(function () {
  var st = A.st, hs = A.hs, esc = A.esc, SCR = A.SCREENS, ACT = A.ACT, ui = A.ui;

  /* ---------- снаряжение: герой, надетое, рюкзак, кузница ---------- */
  function isEq(it) { var s = st(); return RPG.SLOTS.some(function (sl) { return s.eq[sl] === it.uid; }); }
  function itemByUid(uid) { return st().inv.find(function (x) { return x.uid === +uid; }); }
  function itemCell(it, slotName) {
    var other = slotName ? null : RPG.wornBy(st(), it.uid);
    return '<button class="cell' + (it.dur <= 0 ? ' broken' : '') + '" data-act="item" data-uid="' + it.uid + '" style="--rc:' + RPG.RARITY[it.r].color + '">' +
      A.itemIcon(it) + (it.up ? '<b class="up">+' + it.up + '</b>' : '') + (other ? '<b class="worn" title="Надето на другом герое">' + RPG.CLASSES[other].icon + '</b>' : '') +
      '<i class="dur"><i style="width:' + Math.round(it.dur / it.max * 100) + '%"></i></i>' + (slotName ? '<span class="slot-name">' + slotName + '</span>' : '') + '</button>';
  }
  // товар против надетого в тот же слот (лавка и торговец): сильнее / слабее / слот пуст, и разница по характеристикам
  A.vsWorn = function (it) {
    var s = st(), cur = s.inv.find(function (x) { return x.uid === s.eq[it.slot]; });
    if (!RPG.forClass(it, s.hero.cls)) return '<div class="vs minus"><b>🚫 Не для твоего класса</b></div>';
    if (!cur) return '<div class="vs plus"><b>🟢 Слот пуст</b><small>' + RPG.SLOT[it.slot].name + ' — наденется сразу</small></div>';
    var a = RPG.itemStats(Object.assign({}, it, { dur: 1 })), b = RPG.itemStats(Object.assign({}, cur, { dur: 1 })), d = [];
    Object.keys(a).concat(Object.keys(b).filter(function (k) { return !(k in a); })).forEach(function (k) {
      var v = (a[k] || 0) - (b[k] || 0);
      if (v) d.push('<span class="' + (v > 0 ? 'plus' : 'minus') + '">' + RPG.STAT[k][1] + (v > 0 ? '+' : '−') + Math.abs(v) + RPG.STAT[k][2] + '</span>');
    });
    var p = RPG.power(it) - RPG.power(cur), broken = cur.dur <= 0;
    var head = broken ? '⬆️ Надетое сломано' : p > 0 ? '⬆️ Сильнее надетого' : p < 0 ? '⬇️ Слабее надетого' : '🟰 Как надетое';
    return '<div class="vs ' + (broken || p > 0 ? 'plus' : p < 0 ? 'minus' : '') + '"><b>' + head + '</b><small>надето: ' + RPG.itemName(cur) + '</small>' +
      (d.length ? '<span class="vs-d">' + d.join(' ') + '</span>' : '') + '</div>';
  };
  SCR.hero = function () {
    var s = st(), h = s.hero, H = hs();
    var slots = RPG.SLOTS.map(function (sl) {
      var it = s.inv.find(function (x) { return x.uid === s.eq[sl]; });
      return it ? itemCell(it, RPG.SLOT[sl].name) : '<div class="cell empty"><span class="slot-name">' + RPG.SLOT[sl].name + '</span><span class="muted small">пусто</span></div>';
    }).join('');
    var bag = s.inv.filter(function (x) { return !isEq(x); }).sort(function (a, b) { return RPG.power(b) - RPG.power(a); });
    var fix = RPG.equipped(s).reduce(function (a, it) { return a + RPG.repairCost(it); }, 0);
    var stat = function (k) { return '<div>' + RPG.STAT[k][1] + ' <b>' + H[k] + RPG.STAT[k][2] + '</b><small>' + RPG.STAT[k][0].toLowerCase() + '</small></div>'; };
    var skills = H.cls.skills.map(function (sk) {
      var open = h.lvl >= sk.lvl;
      return '<div class="sk-row' + (open ? '' : ' off') + '">' + A.art('sk-' + sk.id, A.icon(sk.icon)) + '<div><b>' + sk.name + '</b> <small>' + (open ? sk.cost + ' ⚡' : '🔒 с ' + sk.lvl + ' уровня') + '</small><br><span>' + sk.text + '</span></div></div>';
    }).join('');
    return '<div class="page"><div class="page-h"><button class="x" data-act="map">←</button><h2>🎒 Снаряжение</h2><span class="pill">🪙 ' + s.coins + ' · 💎 ' + s.crystals + '</span></div>' +
      '<div class="hero-card"><div class="hc-ava">' + A.art(s.avatar) + (H.weapon ? A.itemIcon(H.weapon, 'f-wpn') : '') + (H.pet.id !== 'none' ? '<span class="f-pet">' + A.art('pet-' + H.pet.id, H.pet.icon) + '</span>' : '') + '</div>' +
      '<div class="hc-name">' + esc(A.heroName()) + ' <button class="btn small ghost" data-act="rename">✏️</button></div>' +
      '<div>' + H.cls.icon + ' ' + H.cls.name + ' · <b>' + H.title + '</b></div>' +
      '<div class="lvl-line">Уровень ' + h.lvl + ' · опыт ' + h.xp + ' / ' + RPG.need(h.lvl) + '</div>' + A.xpBar() + '</div>' +
      '<div class="rstats stats7">' + ['atk', 'hp', 'def', 'crit', 'acc', 'energy', 'xp', 'gold'].map(stat).join('') + '</div>' +
      '<h3>Ресурсы</h3><div class="res-row">' + resHTML(s) + '<button class="btn small gold" data-act="workshop">⚒️ Мастерская</button></div>' +
      heroesHTML() +
      '<h3>Надето</h3><div class="slots">' + slots + '</div>' +
      (fix ? '<button class="btn small gold" data-act="repairAll"' + (s.coins < fix ? ' disabled' : '') + '>🔨 Починить всё надетое: 🪙 ' + fix + '</button>' : '') +
      '<h3>Рюкзак <span class="muted">(' + bag.length + '/24)</span></h3>' +
      (bag.length ? '<div class="bag">' + bag.map(function (it) { return itemCell(it); }).join('') + '</div>' : '<p class="muted">Пусто. Добыча выпадает из монстров, а снаряжение продаётся в лавке.</p>') +
      '<h3>Умения класса «' + H.cls.name + '»</h3>' + skills +
      '<p class="muted small">Энергия ⚡ копится от верных ответов (+1 за каждый) и тратится на умения в бою.</p>' +
      '<button class="btn" data-act="shop">🛒 В лавку</button>' +
      '<button class="btn small ghost restart" data-act="restart">🔄 Начать заново…</button></div>';
  };
  function resHTML(s) {
    return Object.keys(RPG.RES).map(function (k) { return '<span title="' + RPG.RES[k].name + '">' + A.art('res-' + k, RPG.RES[k].icon, 'res-ic') + ' <b>' + (s.res[k] || 0) + '</b></span>'; }).join('');
  }
  function heroesHTML() {
    var s = st();
    return '<h3>Мои герои</h3><div class="heroes">' + Object.keys(RPG.CLASSES).map(function (k) {
      var c = RPG.CLASSES[k], h = RPG.heroCard(s, k);
      return '<div class="hcard' + (h.active ? ' on' : '') + '"><span class="hcard-ava">' + A.art(h.avatar) + '</span><b>' + c.icon + ' ' + c.name + '</b>' +
        '<small>' + (h.fresh ? 'новый, начнёт с ур. ' + h.lvl : 'уровень ' + h.lvl) + '</small>' +
        (h.active ? '<span class="tag">играешь</span>' : '<button class="btn small" data-act="heroSwitch" data-c="' + k + '">' + (h.fresh ? 'Создать' : 'Играть') + '</button>') + '</div>';
    }).join('') + '</div>' +
      (RPG.catchUp(s) ? '<p class="muted small">✨ Этот герой отстаёт от лучшего — получает двойной опыт, пока не догонит.</p>' : '');
  }
  ACT.heroSwitch = function (d) {
    var s = st(), fresh = RPG.heroCard(s, d.c).fresh;
    RPG.switchHero(s, d.c); S.save(); U.sound.win();
    A.toast(RPG.CLASSES[d.c].icon + ' ' + (fresh ? 'Новый герой: ' : 'Теперь играешь за: ') + RPG.CLASSES[d.c].name);
    A.render();
  };
  ACT.hero = function () { A.go('hero'); };
  // начать заново: только этот герой или вся игра; подтверждается PIN-кодом игрока
  ACT.restart = function () {
    var H = hs();
    A.modal('<h2>🔄 Начать заново</h2>' +
      '<button class="btn big" data-act="restartGo" data-m="hero">' + H.cls.icon + ' Только ' + H.cls.name.toLowerCase() + '</button>' +
      '<p class="muted small">Герой станет 1 уровня, со стартовыми вещами. Дорога, золото и рюкзак останутся — прежние вещи можно надеть снова.</p>' +
      '<button class="btn big danger" data-act="restartGo" data-m="all">🗺️ Всю игру с начала</button>' +
      '<p class="muted small">Удалится всё: дорога, все герои, вещи, золото, призраки, награды и статистика. Останутся имя и PIN-код. Отменить нельзя.</p>' +
      '<button class="btn ghost" data-act="close">Отмена</button>');
  };
  ACT.restartGo = function (d) { A.askPin({ kind: 'reset', mode: d.m, id: S.current() }); };
  ACT.rename = function () {
    A.modal('<h2>Имя героя</h2><input id="renameIn" maxlength="14" value="' + esc(st().hero.name) + '"><button class="btn big" data-act="renameOk">Сохранить</button><button class="btn ghost" data-act="close">Отмена</button>');
    var i = document.getElementById('renameIn'); if (i) i.focus();
  };
  ACT.renameOk = function () { var v = document.getElementById('renameIn').value.trim(); if (v) S.rename(v); A.closeModal(); A.render(); };

  // карточка предмета: характеристики, сравнение с надетым, кузница
  function itemModal(it) {
    var s = st(), eqd = isEq(it), cur = s.inv.find(function (x) { return x.uid === s.eq[it.slot]; });
    var mine = RPG.itemStats(Object.assign({}, it, { dur: 1 })), other = cur && !eqd ? RPG.itemStats(Object.assign({}, cur, { dur: 1 })) : null;
    var keys = Object.keys(mine).concat(other ? Object.keys(other).filter(function (k) { return !(k in mine); }) : []);
    var rows = keys.map(function (k) {
      var v = mine[k] || 0, dlt = other ? v - (other[k] || 0) : 0;
      return '<tr><td>' + RPG.STAT[k][1] + ' ' + RPG.STAT[k][0] + '</td><td><b>' + v + RPG.STAT[k][2] + '</b></td><td class="' + (dlt > 0 ? 'plus' : dlt < 0 ? 'minus' : '') + '">' +
        (other && dlt ? (dlt > 0 ? '+' : '') + dlt : '') + '</td></tr>';
    }).join('');
    var up = RPG.upgradeCost(it), fix = RPG.repairCost(it), R = RPG.RARITY[it.r], wcls = RPG.base(it.base).cls, mineCls = RPG.forClass(it, s.hero.cls);
    A.modal('<div class="item-big" style="--rc:' + R.color + '">' + A.itemIcon(it) + '</div>' +
      '<h2 style="color:' + R.color + '">' + RPG.itemName(it) + '</h2><div class="muted">' + R.name + ' · ' + RPG.SLOT[it.slot].name.toLowerCase() + ' · земля ' + (it.ilvl + 1) + '</div>' +
      (wcls ? '<div class="' + (mineCls ? 'muted' : 'hot') + '">' + RPG.CLASSES[wcls].icon + ' Оружие для класса «' + RPG.CLASSES[wcls].name + '»' + (mineCls ? '' : ' — этому герою не подходит') + '</div>' : '') +
      '<table class="istats">' + rows + '</table>' + (other ? '<p class="muted small">Справа — разница с надетым «' + RPG.itemName(cur) + '»</p>' : '') +
      '<div class="durline">Прочность: <b class="' + (it.dur <= 0 ? 'hot' : '') + '">' + it.dur + ' / ' + it.max + '</b>' + (it.dur <= 0 ? ' — сломан, не работает' : '') + '</div>' +
      (eqd ? '<button class="btn" data-act="unequip" data-uid="' + it.uid + '">Снять</button>' : '<button class="btn big" data-act="wear" data-uid="' + it.uid + '"' + (mineCls ? '' : ' disabled') + '>Надеть</button>') +
      (it.up < 5 ? '<button class="btn gold" data-act="upgrade" data-uid="' + it.uid + '"' + (s.coins < up.gold || s.crystals < up.crystals ? ' disabled' : '') + '>🔨 Улучшить до +' + (it.up + 1) + ': 🪙 ' + up.gold + ' · 💎 ' + up.crystals + '</button>' : '<p class="muted">Улучшено до предела +5</p>') +
      (fix ? '<button class="btn gold" data-act="repair" data-uid="' + it.uid + '"' + (s.coins < fix ? ' disabled' : '') + '>🔧 Починить: 🪙 ' + fix + '</button>' : '') +
      (!eqd && !RPG.wornBy(s, it.uid) ? '<div class="two"><button class="btn gold" data-act="sell" data-uid="' + it.uid + '">Продать: +🪙 ' + RPG.sellPrice(it) + '</button>' +
        '<button class="btn danger" data-act="scrap" data-uid="' + it.uid + '">Разобрать: +💎 ' + RPG.scrapValue(it) + '</button></div>' : '') +
      '<button class="btn ghost" data-act="close">Закрыть</button>');
  }
  function afterItem(it) { S.checkAch(); S.save(); A.render(); if (it && itemByUid(it.uid)) itemModal(it); }
  ACT.item = function (d) { var it = itemByUid(d.uid); if (it) itemModal(it); };
  ACT.wear = function (d) { var it = itemByUid(d.uid); if (!it || !RPG.forClass(it, st().hero.cls)) return; RPG.takeFromOthers(st(), it.uid); st().eq[it.slot] = it.uid; U.sound.coin(); A.closeModal(); S.save(); A.render(); };
  ACT.unequip = function (d) { var it = itemByUid(d.uid); if (!it) return; st().eq[it.slot] = 0; A.closeModal(); S.save(); A.render(); };
  ACT.upgrade = function (d) {
    var s = st(), it = itemByUid(d.uid), c = it && RPG.upgradeCost(it);
    if (!it || it.up >= 5 || s.coins < c.gold || s.crystals < c.crystals) return;
    s.coins -= c.gold; s.crystals -= c.crystals; it.up++; it.dur = it.max;
    U.sound.win(); A.toast('🔨 ' + RPG.itemName(it) + '! Характеристики выросли, прочность восстановлена');
    afterItem(it);
  };
  ACT.repair = function (d) {
    var s = st(), it = itemByUid(d.uid), c = it && RPG.repairCost(it);
    if (!it || !c || s.coins < c) return;
    s.coins -= c; it.dur = it.max; U.sound.coin(); A.toast('🔧 Как новенький!'); afterItem(it);
  };
  ACT.repairAll = function () {
    var s = st(), list = RPG.equipped(s), c = list.reduce(function (a, it) { return a + RPG.repairCost(it); }, 0);
    if (!c || s.coins < c) return;
    s.coins -= c; list.forEach(function (it) { it.dur = it.max; }); U.sound.coin(); A.toast('🔧 Всё снаряжение починено'); S.save(); A.render();
  };
  ACT.scrap = function (d) {
    var s = st(), it = itemByUid(d.uid);
    if (!it || isEq(it) || RPG.wornBy(st(), it.uid)) return;
    s.inv.splice(s.inv.indexOf(it), 1); s.crystals += RPG.scrapValue(it);
    A.closeModal(); A.toast('💎 +' + RPG.scrapValue(it)); S.save(); A.render();
  };
  ACT.sell = function (d) {
    var s = st(), it = itemByUid(d.uid);
    if (!it || isEq(it) || RPG.wornBy(st(), it.uid)) return;
    s.inv.splice(s.inv.indexOf(it), 1); s.coins += RPG.sellPrice(it);
    U.sound.coin(); A.closeModal(); A.toast('🪙 +' + RPG.sellPrice(it)); S.save(); A.render();
  };

  /* ---------- лавка ---------- */
  var SHOP_TABS = [['gear', '⚔️ Снаряжение'], ['craft', '⚒️ Мастерская'], ['res', '🪵 Ресурсы'], ['potion', '🧪 Зелья'], ['pet', '🐾 Питомцы'], ['skin', '🎭 Облик']];
  var SLOT_IC = { weapon: '⚔️', helm: '⛑️', armor: '🛡️', amulet: '📿' };
  // мастерская: вещь своей земли из ресурсов; эссенция поднимает шанс редкой
  function craftHTML(s) {
    var g = ROAD.info(s.pos, s).region, gold = RPG.craftGold(g);
    return '<div class="item wide"><div class="item-ic">' + A.art('workshop', '⚒️') + '</div><small>Собери вещь из ресурсов: они падают с монстров. Сила вещи — как у добычи твоей земли.</small>' +
      '<div class="res-row">' + resHTML(s) + '</div></div>' + Object.keys(RPG.RECIPES).map(function (sl) {
      var rc = RPG.RECIPES[sl], ok = s.coins >= gold;
      var need = Object.keys(rc).map(function (k) {
        var have = s.res[k] || 0; if (have < rc[k]) ok = false;
        return '<span class="' + (have < rc[k] ? 'hot' : '') + '">' + A.art('res-' + k, RPG.RES[k].icon, 'res-ic') + ' ' + have + '/' + rc[k] + '</span>';
      }).join(' ');
      var boostOk = ok && (s.res.essence || 0) >= (rc.essence || 0) + 1;
      return '<div class="item"><div class="item-ic big-emo">' + SLOT_IC[sl] + '</div><b>' + RPG.SLOT[sl].name + '</b><small class="need">' + need + ' · 🪙 ' + gold + '</small>' +
        '<button class="btn small gold" data-act="craft" data-sl="' + sl + '"' + (ok ? '' : ' disabled') + '>Собрать</button>' +
        '<button class="btn small" data-act="craft" data-sl="' + sl + '" data-boost="1"' + (boostOk ? '' : ' disabled') + '>+1 ✨ — редкая или лучше</button></div>';
    }).join('') + '<p class="muted small" style="grid-column:1/-1">Обычно: простая 35% · редкая 48% · эпическая 15% · легендарная 2%.<br>С эссенцией ✨: редкая 55% · эпическая 35% · легендарная 10%.</p>';
  }
  function resSellHTML(s) {
    return Object.keys(RPG.RES).map(function (k) {
      var R = RPG.RES[k], n = s.res[k] || 0;
      return '<div class="item"><div class="item-ic">' + A.art('res-' + k, R.icon) + '</div><b>' + R.name + '</b><small>у тебя: ' + n + ' · 🪙 ' + R.sell + ' за штуку</small>' +
        '<button class="btn small gold" data-act="sellRes" data-k="' + k + '" data-n="1"' + (n ? '' : ' disabled') + '>Продать 1</button>' +
        '<button class="btn small" data-act="sellRes" data-k="' + k + '" data-n="all"' + (n > 1 ? '' : ' disabled') + '>Все: +🪙 ' + n * R.sell + '</button></div>';
    }).join('') + '<p class="muted small" style="grid-column:1/-1">Ресурсы выпадают с каждого побеждённого монстра, с боссов — больше и чаще эссенция ✨. Купить ресурсы можно у странствующего торговца на дороге.</p>';
  }
  SCR.shop = function () {
    var s = st(), tab = ui.shopTab, body;
    if (tab === 'craft') body = craftHTML(s);
    else if (tab === 'res') body = resSellHTML(s);
    else if (tab === 'gear') {
      var items = RPG.shopItems(s, ROAD.info(s.pos, s).region);
      body = items.map(function (it) {
        var p = RPG.price(it);
        return '<div class="item" style="--rc:' + RPG.RARITY[it.r].color + '"><div class="item-ic">' + A.itemIcon(it) + '</div><b style="color:' + RPG.RARITY[it.r].color + '">' + RPG.itemName(it) + '</b>' +
          '<small>' + A.itemLine(it) + '</small>' + A.vsWorn(it) + '<button class="btn small gold" data-act="buy" data-k="gear" data-id="' + it.uid + '"' + (s.coins < p ? ' disabled' : '') + '>🪙 ' + p + '</button></div>';
      }).join('') || '<p class="muted">Сегодня всё раскупили. Завтра будут новые товары!</p>';
      body = '<p class="muted small" style="grid-column:1/-1">Товары меняются каждый день. Самое сильное — добыча с монстров и боссов.</p>' + body;
    } else if (tab === 'pet') body = RPG.PETS.map(function (p) {
      var own = s.pets.indexOf(p.id) >= 0, on = s.hero.pet === p.id;
      return '<div class="item' + (on ? ' on' : '') + '"><div class="item-ic">' + A.art('pet-' + p.id, p.icon) + '</div><b>' + p.name + '</b><small>🪙 золото +' + p.gold + '%</small>' +
        (on ? '<span class="tag">с тобой</span>' : own ? '<button class="btn small" data-act="petOn" data-id="' + p.id + '">Взять</button>'
          : '<button class="btn small gold" data-act="buy" data-k="pet" data-id="' + p.id + '"' + (s.coins < p.price ? ' disabled' : '') + '>🪙 ' + p.price + '</button>') + '</div>';
    }).join('');
    else if (tab === 'skin') body = RPG.SKINS.map(function (k) {
      var own = s.owned.indexOf(k[0]) >= 0, on = s.avatar === k[0];
      return '<div class="item' + (on ? ' on' : '') + '"><div class="item-ic">' + A.art(k[0]) + '</div><small>облик героя</small>' +
        (on ? '<span class="tag">выбран</span>' : own ? '<button class="btn small" data-act="skinOn" data-id="' + k[0] + '">Выбрать</button>'
          : '<button class="btn small gold" data-act="buy" data-k="skin" data-id="' + k[0] + '"' + (s.coins < k[1] ? ' disabled' : '') + '>🪙 ' + k[1] + '</button>') + '</div>';
    }).join('');
    else body = '<div class="item wide"><div class="item-ic">' + A.art('potion', A.icon('health-potion', '#ff7ab8')) + '</div><b>Зелье лечения</b><small>+50% здоровья в битве с боссом (одно за бой). У тебя: ' + s.potions + '</small>' +
      '<button class="btn small gold" data-act="buy" data-k="potion" data-id="potion"' + (s.coins < RPG.POTION_PRICE ? ' disabled' : '') + '>🪙 ' + RPG.POTION_PRICE + '</button></div>';
    return '<div class="page"><div class="page-h"><button class="x" data-act="map">←</button><h2>🛒 Лавка</h2><span class="pill">🪙 ' + s.coins + '</span></div>' +
      '<div class="tabs">' + SHOP_TABS.map(function (t) { return '<button class="' + (t[0] === tab ? 'on' : '') + '" data-act="stab" data-t="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
      '<div class="shop">' + body + '</div></div>';
  };
  ACT.shop = function () { A.go('shop'); };
  ACT.stab = function (d) { ui.shopTab = d.t; A.render(); };
  ACT.buy = function (d) {
    var s = st(), k = d.k, p;
    if (k === 'gear') {
      var it = s.shop && s.shop.items.find(function (x) { return x.uid === +d.id; });
      if (!it || s.coins < (p = RPG.price(it))) return;
      s.coins -= p; s.shop.items.splice(s.shop.items.indexOf(it), 1); s.inv.push(it);
      if (!s.eq[it.slot] && RPG.forClass(it, s.hero.cls)) s.eq[it.slot] = it.uid;
    } else if (k === 'potion') { if (s.coins < (p = RPG.POTION_PRICE)) return; s.coins -= p; s.potions++; }
    else if (k === 'pet') { var pet = RPG.find(RPG.PETS, d.id); if (s.coins < pet.price || s.pets.indexOf(pet.id) >= 0) return; s.coins -= pet.price; s.pets.push(pet.id); s.hero.pet = pet.id; }
    else if (k === 'skin') { var sk = RPG.SKINS.find(function (x) { return x[0] === d.id; }); if (!sk || s.coins < sk[1]) return; s.coins -= sk[1]; s.owned.push(sk[0]); s.avatar = sk[0]; }
    S.checkAch(); S.save(); U.sound.coin(); A.toast('Куплено! 🎉'); A.render();
  };
  ACT.workshop = function () { ui.shopTab = 'craft'; A.go('shop'); };
  ACT.craft = function (d) {
    var s = st(), rc = RPG.RECIPES[d.sl], boost = !!d.boost, g = ROAD.info(s.pos, s).region, gold = RPG.craftGold(g);
    if (!rc || s.coins < gold) return;
    var cost = Object.assign({}, rc); if (boost) cost.essence = (cost.essence || 0) + 1;
    if (Object.keys(cost).some(function (k) { return (s.res[k] || 0) < cost[k]; })) return;
    Object.keys(cost).forEach(function (k) { s.res[k] -= cost[k]; }); s.coins -= gold;
    var it = RPG.craft(s, d.sl, g, boost);
    A.addToBag(s, it); if (!s.eq[it.slot] && RPG.forClass(it, s.hero.cls)) s.eq[it.slot] = it.uid;
    U.sound.win(); afterItem(it);
    A.toast('⚒️ Собрано: ' + RPG.itemName(it) + ' (' + RPG.RARITY[it.r].name.toLowerCase() + ')', 2500);
  };
  ACT.sellRes = function (d) {
    var s = st(), n = d.n === 'all' ? s.res[d.k] || 0 : Math.min(1, s.res[d.k] || 0);
    if (!n) return;
    s.res[d.k] -= n; s.coins += n * RPG.RES[d.k].sell;
    U.sound.coin(); A.toast('🪙 +' + n * RPG.RES[d.k].sell); S.save(); A.render();
  };
  ACT.petOn = function (d) { if (st().pets.indexOf(d.id) >= 0) { st().hero.pet = d.id; S.save(); A.render(); } };
  ACT.skinOn = function (d) { if (st().owned.indexOf(d.id) >= 0) { st().avatar = d.id; S.save(); A.render(); } };

})();
