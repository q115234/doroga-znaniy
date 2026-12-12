/* Конец боя: итоги, добыча, экран результата, сундук босса. Сам бой — battle.js, он вызывает A.endLevel(победа). */
(function () {
  var st = A.st, hs = A.hs, esc = A.esc;
  var BAG_MAX = 24;

  /* ---------- итоги и добыча ---------- */
  // в рюкзаке нет места — самую слабую неодетую вещь разбираем на кристаллы
  function addToBag(s, it) {
    var free = s.inv.filter(function (x) { return RPG.SLOTS.every(function (sl) { return s.eq[sl] !== x.uid; }) && !RPG.wornBy(s, x.uid); });
    if (free.length >= BAG_MAX) {
      var worst = free.slice().sort(function (a, b) { return RPG.power(a) - RPG.power(b); })[0];
      s.inv.splice(s.inv.indexOf(worst), 1); s.crystals += RPG.scrapValue(worst);
      A.toast('🎒 Рюкзак полон: ' + RPG.itemName(worst) + ' разобран на кристаллы', 3000);
    }
    s.inv.push(it);
  }
  A.addToBag = addToBag;
  function noteBeast(s, r) {
    var k = r.mob.icon + ' ' + (r.mob.base || r.mob.name);
    r.newBeast = !s.bestiary[k]; s.bestiary[k] = (s.bestiary[k] || 0) + 1;
  }
  function endLevel(win) {
    A.flushTime();
    var s = st(), d = S.day(), r = A.run, H = hs();
    r.win = win; r.chest = false; r.newBeast = false; r.item = null; r.crystals = 0;
    r.target = Math.round(r.expectSum * 1.2);
    s.totals.bestCombo = Math.max(s.totals.bestCombo, r.maxCombo);
    A.wear('amulet', 1);
    if (win) {
      var stars = r.taken === 0 ? (r.act <= r.target ? 3 : 2) : (r.taken <= 1 ? 2 : 1);
      var gold = Math.round((10 + 5 * r.g) * (1 + H.gold / 100)) + stars * 5, xp = 25 + stars * 5;
      r.stars = stars;
      if (r.idx >= 0) {
        var prev = s.levels[r.idx];
        if (!prev) gold += 10;
        s.levels[r.idx] = { stars: Math.max(prev ? prev.stars : 0, stars), time: Math.min(prev ? prev.time : 1e9, r.act), plays: (prev ? prev.plays : 0) + 1 };
        if (r.kind === 'boss' && r.info.region === Math.floor(s.pos / ROAD.SLOTS.length)) {
          // босс повержен — открывается следующая земля; последний босс круга — начинается круг повторения
          s.pos = (r.info.region + 1) * ROAD.SLOTS.length; r.nextLand = true; A.ui.viewR = null; A.ui.heroXY = null;
          if (s.pos % (r.info.circleLen * ROAD.SLOTS.length) === 0) r.circleDone = r.info.circle + 1;
        }
        if (r.kind === 'boss') { s.totals.bosses++; gold += r.info.final ? 60 : 20; xp += r.info.final ? 250 : 100; r.chest = !prev; }
        noteBeast(s, r);
      }
      if (r.fieldId) {
        noteBeast(s, r);
        r.key = A.fieldWon(r);
      }
      var lootKind = r.info && r.info.final ? 'final' : r.kind === 'boss' ? 'boss' : r.kind === 'errors' ? 'errors' : r.horde ? 'horde' : 'duel';
      r.item = RPG.loot(s, r.g, lootKind);
      if (r.item) { addToBag(s, r.item); d.loot++; }
      r.crystals = U.rnd(1, 3) + (r.kind === 'boss' ? 4 : 0);
      s.crystals += r.crystals;
      r.res = RPG.dropRes(r.g, lootKind);
      for (var rk in r.res) s.res[rk] = (s.res[rk] || 0) + r.res[rk];
      s.totals.levels++; d.lv++; d.wins++;
      if (r.taken === 0) d.perfect++;
      r.coins += gold; r.xp += xp;
      U.sound.win();
    } else { d.fail++; U.sound.fail(); }
    s.coins += r.coins;
    r.ups = RPG.gainXP(s, r.xp);
    s.coins += r.ups.length * 20;
    var got = S.checkAch();
    S.save();
    A.scr = 'result'; A.render();
    if (win) A.confetti(r.circleDone ? ['🏆', '👑', '⭐', '🎉'] : null);
    if (r.ups.length) { U.sound.win(); setTimeout(function () { A.confetti(['⭐', '✨', '⬆️', '💫']); }, 500); }
    got.forEach(function (a, k) { setTimeout(function () { A.toast('<b>' + a.icon + ' Новая награда!</b><br>' + a.name, 3200); }, 1200 + k * 1300); });
  }
  A.endLevel = endLevel;
  A.levelUp = function (ups) {
    var h = st().hero, H = hs();
    U.sound.win(); A.confetti(['⭐', '✨', '⬆️', '💫']);
    A.modal('<div class="st-ic">⬆️</div><h2>Новый уровень!</h2><div class="lvl-big">' + h.lvl + '</div>' +
      '<p>' + esc(A.heroName()) + ' теперь <b>' + H.title + '</b></p>' +
      '<div class="rstats"><div>⚔️ <b>' + H.atk + '</b><small>сила</small></div><div>❤️ <b>' + H.hp + '</b><small>здоровье</small></div><div>🪙 <b>+' + ups.length * 20 + '</b><small>награда</small></div></div>' +
      '<button class="btn big" data-act="close">Ура!</button>', 'lvlup');
  };
  A.itemLine = function (it) {
    var s = RPG.itemStats(Object.assign({}, it, { dur: 1 })), parts = [];
    for (var k in s) parts.push(RPG.STAT[k][1] + ' ' + s[k] + RPG.STAT[k][2]);
    return parts.join(' · ');
  };
  A.SCREENS.result = function () {
    var r = A.run, wrong = '';
    if (r.wrong.length) wrong = '<div class="wrong-list"><h3>Разбор ошибок</h3>' + r.wrong.map(function (t) {
      return '<div class="wl"><div class="wl-q">' + A.strip(t.q + ' ' + t.big) + '</div><div class="wl-a">✅ ' + t.show + '</div></div>';
    }).join('') + '<p class="muted small">Эти ошибки стали призраками 👻 и вернутся в следующих боях.</p></div>';
    var res = Object.keys(r.res || {}).map(function (k) { return '<span>' + A.art('res-' + k, RPG.RES[k].icon, 'res-ic') + ' +' + r.res[k] + '</span>'; }).join('');
    var loot = '<div class="loot"><span>🪙 +' + r.coins + '</span><span>✨ +' + r.xp + ' опыта</span>' + (r.crystals ? '<span>💎 +' + r.crystals + '</span>' : '') + res + '</div>' + A.xpBar();
    if (r.item) loot = '<div class="drop" style="--rc:' + RPG.RARITY[r.item.r].color + '">' + A.itemIcon(r.item, 'drop-ic') +
      '<div><small>Добыча · ' + RPG.RARITY[r.item.r].name.toLowerCase() + '</small><b>' + RPG.itemName(r.item) + '</b><span>' + A.itemLine(r.item) + '</span></div></div>' + loot;
    if (r.ups.length) loot = '<div class="lvlup-banner">⬆️ Новый уровень героя: <b>' + st().hero.lvl + '</b>! Теперь ты — ' + hs().title +
      '. Сила удара: ' + hs().atk + ' ⚔️ (+' + r.ups.length * 20 + ' 🪙)</div>' + loot;
    var q = RPG.quests(st()).filter(function (x) { return x.done && !x.claimed; }).length;
    if (!r.win) return '<div class="result fail"><div class="r-mob">' + A.art(r.mob.base, r.mob.icon) + '</div><h2>Поражение…</h2>' +
      '<p>' + r.mob.name + ' оказался сильнее. Ошибки стали призраками — победи их, а снаряжение покрепче поможет выстоять. Попробуй снова: задания будут новые!</p>' +
      '<div class="rstats"><div>⏱ <b>' + U.mmss(r.act) + '</b><small>время</small></div><div>✅ <b>' + r.correct + '</b><small>ударов</small></div><div>💢 <b>' + r.taken + '</b><small>пропущено</small></div></div>' + loot +
      wrong + '<div class="r-btns">' + (r.idx >= 0 || r.fieldId ? '<button class="btn big" data-act="again">Реванш! ⚔️</button>' : '') +
      '<button class="btn" data-act="hero">🎒 Снаряжение</button><button class="btn ghost" data-act="map">На карту</button></div></div>';
    var title = r.info && r.info.final ? 'Повелитель Дороги повержен!' : r.kind === 'boss' ? 'Босс повержен!' : r.kind === 'errors' ? 'Призраки изгнаны!' : 'Победа!';
    return '<div class="result win"><div class="r-mob dead">' + A.art(r.mob.base, r.mob.icon) + '</div><h2>' + title + '</h2><div class="r-stars">' + A.starsHTML(r.stars) + '</div>' +
      (r.circleDone ? '<div class="circle-banner">🏆 Круг ' + r.circleDone + ' пройден!<br><small>Начинается круг ' + (r.circleDone + 1) +
        ': повторяем всё, сначала — темы, где у тебя больше ошибок. Монстры сильнее, награды больше!</small></div>' : '') +
      '<div class="rstats"><div>⚔️ <b>' + r.correct + '</b><small>ударов</small></div>' +
      '<div>💢 <b>' + r.taken + '</b><small>пропущено</small></div><div>🔥 <b>' + r.maxCombo + '</b><small>серия</small></div>' +
      '<div>⏱ <b>' + U.mmss(r.act) + '</b><small>цель ' + U.mmss(r.target) + '</small></div></div>' + loot +
      (r.key && r.key.key ? '<div class="key-banner">🗝️ Часть ключа от логова босса! <span class="kparts">' + A.kparts(r.key.key) + '</span>' +
        (r.key.key >= r.key.n ? '<br><b>Ключ собран — логово босса открыто!</b>' : '') + '</div>' : '') +
      (r.nextLand ? '<div class="circle-banner">🌉 Открыта новая земля!</div>' : '') +
      (r.newBeast ? '<p>📖 Новый монстр в бестиарии!</p>' : '') + (r.fixed ? '<p>👻 Изгнано навсегда: ' + r.fixed + '</p>' : '') +
      (q ? '<p class="hotline">📜 Квест выполнен — забери награду!</p>' : '') +
      (r.stars < 3 ? '<p class="muted">' + (r.taken ? 'Три звезды — за бой без пропущенных ударов и быстрее цели.' : 'Почти три звезды! Реши чуть быстрее цели по времени.') + '</p>' : '') +
      wrong + '<div class="r-btns">' + (r.chest ? '<button class="btn big gold" data-act="chest">Открыть сундук босса 🎁</button>' :
        '<button class="btn big" data-act="map">На карту</button>') +
      (r.item ? '<button class="btn" data-act="hero">🎒 Снаряжение</button>' : '') +
      (r.idx >= 0 && !r.chest ? '<button class="btn ghost" data-act="again">Ещё раз</button>' : '') + '</div></div>';
  };

  /* ---------- сундук босса ---------- */
  A.SCREENS.chest = function () {
    var c = A.run.chestPrize;
    if (!c) return '<div class="result"><h2>Сундук босса</h2><p>Нажми на сундук!</p><button class="chest" data-act="openChest">' + A.art('chest', '🎁') + '</button></div>';
    return '<div class="result win"><div class="r-emoji">💎</div><h2>Сокровища!</h2><div class="prize">🪙 +' + c.coins + ' · 💎 +' + c.crystals + '</div>' +
      (c.potion ? '<div class="prize">🧪 Зелье лечения</div>' : '') +
      (c.skin ? '<div class="prize">Новый облик: <span class="big-ava">' + A.art(c.skin) + '</span></div>' : '') +
      '<button class="btn big" data-act="map">Дальше по дороге</button></div>';
  };
  function openChest() {
    var s = st(), fin = A.run.info && A.run.info.final, c = { coins: U.rnd(40, 90) * (fin ? 3 : 1), crystals: U.rnd(3, 6) * (fin ? 2 : 1) };
    if (U.chance(0.5)) { c.potion = true; s.potions++; }
    var free = RPG.SKINS.filter(function (a) { return s.owned.indexOf(a[0]) < 0 && a[1] <= 300; });
    if (free.length && U.chance(0.3)) { c.skin = U.pick(free)[0]; s.owned.push(c.skin); }
    s.coins += c.coins; s.crystals += c.crystals; A.run.chestPrize = c;
    S.checkAch(); S.save(); U.sound.win(); A.confetti(); A.render();
  }

  A.ACT.chest = function () { A.go('chest'); };
  A.ACT.openChest = openChest;
})();
