/* Экраны дороги: выбор первого героя, карта, окно перед боем, подземелье призраков, квесты, бестиарий, награды.
   Снаряжение и лавка — gear.js, игроки и раздел родителей — players.js. */
(function () {
  var st = A.st, hs = A.hs, esc = A.esc, SCR = A.SCREENS, ACT = A.ACT, ui = A.ui;

  /* ---------- выбор героя ---------- */
  SCR.pick = function () {
    var cards = Object.keys(RPG.CLASSES).map(function (k) {
      var c = RPG.CLASSES[k];
      return '<button class="cls' + (k === ui.pickCls ? ' on' : '') + '" data-act="cls" data-c="' + k + '"><span class="cls-ava">' + A.art(c.skin) + '</span>' +
        '<b>' + c.icon + ' ' + c.name + '</b><small>' + c.desc + '</small></button>';
    }).join('');
    return '<div class="page pick"><h1>⚔️ Дорога знаний</h1><p class="lead">' + esc(A.heroName()) + ', выбери своего первого героя</p><div class="clss">' + cards + '</div>' +
      '<ul class="rules"><li>🗺️ Иди по дороге через земли. На каждом шаге — монстр.</li>' +
      '<li>⚔️ Верный ответ — удар по монстру. Ошибка — монстр бьёт тебя и забирает ❤️.</li>' +
      '<li>💀 Кончились сердца — бой проигран, придётся сразиться снова.</li>' +
      '<li>⏱ Время идёт, только пока ты решаешь.</li>' +
      '<li>👻 Каждая ошибка становится призраком. Победи призраков в подземелье!</li>' +
      '<li>🔁 Прошёл круг — начнётся новый, с монстрами сильнее. Повторение — мать учения!</li>' +
      '<li>🪙 За победы — золото и опыт. Покупай оружие, доспехи и питомцев.</li>' +
      '<li>🦸 Потом можно завести и других героев — у каждого свой уровень и снаряжение.</li></ul>' +
      '<button class="btn big" data-act="startGame">В путь!</button></div>';
  };
  ACT.cls = function (d) { ui.pickCls = d.c; A.render(); };
  ACT.startGame = function () {
    var s = st(), c = RPG.CLASSES[ui.pickCls];
    s.hero.cls = ui.pickCls; s.avatar = c.skin; RPG.fixWeapons(s);
    if (s.owned.indexOf(c.skin) < 0) s.owned.push(c.skin);
    S.save(); A.go('map');
    A.toast(c.icon + ' ' + esc(s.hero.name) + ', в путь!');
  };

  function levelTopic(info) {
    if (info.final) return '🏆 Экзамен круга: все темы по математике и русскому + таблица умножения';
    if (info.kind === 'math') return '➗ ' + TOPICS[info.mathTopic].title;
    if (info.kind === 'rus') return '📖 ' + TOPICS[info.rusTopic].title;
    if (info.kind === 'mult') return '✖️ Таблица умножения';
    return '➗ ' + TOPICS[info.mathTopic].title + '<br>📖 ' + TOPICS[info.rusTopic].title + '<br>✖️ таблица умножения';
  }
  // усиления на бой, которые есть у игрока: нажал — берёшь в этот бой
  function buffsHTML(s) {
    var buffs = Object.keys(RPG.BUFFS).filter(function (b) { return s.buffs[b] > 0; }).map(function (b) {
      var B = RPG.BUFFS[b];
      return '<button class="buff-t" data-act="buffT" data-b="' + b + '">' + A.art('buff-' + b, B.icon, 'res-ic') + ' ' + B.name + ' <small>×' + s.buffs[b] + ' · ' + B.text + '</small></button>';
    }).join('');
    return buffs ? '<div class="buffs"><small class="muted">Взять в бой (нажми):</small>' + buffs + '</div>' : '';
  }
  A.buffsHTML = buffsHTML;
  A.openStart = openStart;
  function openStart(i) {
    var s = st(), info = ROAD.info(i, s), sp = LEVEL.spec(info), lv = s.levels[i], mob = RPG.monster(info), H = hs();
    // монстр «бросается» здесь же, чтобы цифры в окне совпали с боем
    var foe = RPG.foe(info.region, sp, s.settings, mob.boss);
    A.pendingFoe = { i: i, foe: foe, buff: {} };
    var dueN = Math.min(S.due(sp.subj).length, sp.due), hit = RPG.hurt(foe, { def: H.def, hp: H.hp }), survive = Math.ceil(H.hp / hit) - 1;
    var hits = mob.horde ? sp.mobs : Math.max(1, Math.ceil(foe.hp / (H.atk * 1.15))), dodge = RPG.dodgeChance(mob, H);
    var abil = (mob.abil || []).map(function (a) { var b = RPG.BOSS_SKILLS[a]; return '<li>' + b.icon + ' <b>' + b.name + '</b>: ' + b.text + '</li>'; }).join('');

    var how = mob.final ? '🐲 Финальная битва круга! Здесь можно выпить зелье 🧪'
      : mob.boss ? '👑 Босс земли! Побеждай — получишь сундук и редкую добычу. Здесь можно выпить зелье 🧪'
        : mob.horde ? '🌊 Нашествие! Каждый верный ответ уничтожает одного, крит — двоих. Быстрый ответ — бонус золота'
          : '⚔️ Дуэль один на один' + (info.circle ? '. Половина заданий — повторение прошлых тем' : '');
    A.modal('<div class="st-ic' + (mob.boss ? ' boss' : '') + '">' + A.art(mob.base, mob.icon) + '</div>' +
      '<h2>' + mob.name + '</h2><div class="muted">Уровень монстра ' + mob.lvl + '</div>' +
      '<div class="st-topic">' + levelTopic(info) + '</div>' +
      '<div class="vsbox"><div><b>⚔️ ' + H.atk + '</b><small>твоя сила</small></div><div><b>❤️ ' + H.hp + '</b><small>твоё здоровье</small></div>' +
      '<div><b>' + (mob.horde ? '👾 ' + sp.mobs : '❤️ ' + foe.hp) + '</b><small>' + (mob.horde ? 'в орде' : 'у монстра') + '</small></div></div>' +
      '<ul class="st-list"><li>' + how + '</li>' +
      '<li>🎯 Нужно примерно <b>' + hits + '</b> ' + U.plural(hits, 'верный ответ', 'верных ответа', 'верных ответов') + (mob.horde ? '' : ' — сильнее оружие, меньше ударов') + '</li>' +
      (!mob.horde && hits > 18 ? '<li class="hot">⚠️ Монстр тебе пока не по силам: улучши оружие в кузнице, собери вещь в мастерской или загляни к торговцу</li>' : '') +
      '<li>💢 Монстр бьёт на ~' + hit + ' — выдержишь <b>' + survive + '</b> ' + U.plural(survive, 'ошибку', 'ошибки', 'ошибок') + ' (крепче броня — больше)</li>' +
      '<li>💨 Монстр иногда уворачивается: ~' + dodge + '% (меткость 🎯 ' + (H.acc || 0) + '% уменьшает). Дважды подряд — никогда</li>' +
      abil + (dueN ? '<li>👻 Вернутся старые ошибки: ' + dueN + '</li>' : '') + '</ul>' +
      buffsHTML(s) +
      (lv ? '<div class="st-best">Лучший результат: <span class="stars">' + A.starsHTML(lv.stars) + '</span></div>' : '') +
      '<button class="btn big" data-act="go" data-i="' + i + '">' + (lv ? 'Сразиться снова' : 'В бой! ⚔️') + '</button>' +
      '<button class="btn ghost" data-act="close">Отступить</button>');
  }
  ACT.buffT = function (d, el) {
    var pf = A.pendingFoe; if (!pf) return;
    pf.buff[d.b] = !pf.buff[d.b]; el.classList.toggle('on', pf.buff[d.b]);
  };


  /* ---------- странствующий торговец ---------- */
  // вещи ступенью сильнее, чем в лавке (меняются раз в день), усиления на бой и ресурсы для мастерской
  function mPrice(it) { return Math.round(RPG.price(it) * 1.2); }
  ACT.merchant = function (d) {
    var s = st(), r = +d.r;
    ui.merchant = r; A.go('merchant');
  };
  SCR.merchant = function () {
    var s = st(), r = ui.merchant, land = ROAD.info(r * ROAD.SLOTS.length, s).land, items = RPG.merchantStock(s, r);
    var goods = items.map(function (it) {
      var p = mPrice(it), R = RPG.RARITY[it.r];
      return '<div class="item" style="--rc:' + R.color + '"><div class="item-ic">' + A.itemIcon(it) + '</div><b style="color:' + R.color + '">' + RPG.itemName(it) + '</b>' +
        '<small>' + R.name + ' · ' + A.itemLine(it) + '</small>' + A.vsWorn(it) + '<button class="btn small gold" data-act="mbuy" data-k="item" data-id="' + it.uid + '"' + (s.coins < p ? ' disabled' : '') + '>🪙 ' + p + '</button></div>';
    }).join('') || '<p class="muted" style="grid-column:1/-1">Вещи на сегодня раскуплены. Завтра привезу новые!</p>';
    var buffs = Object.keys(RPG.BUFFS).map(function (b) {
      var B = RPG.BUFFS[b];
      return '<div class="item"><div class="item-ic">' + A.art('buff-' + b, B.icon) + '</div><b>' + B.name + '</b><small>' + B.text + '. У тебя: ' + (s.buffs[b] || 0) + '</small>' +
        '<button class="btn small gold" data-act="mbuy" data-k="buff" data-id="' + b + '"' + (s.coins < B.price ? ' disabled' : '') + '>🪙 ' + B.price + '</button></div>';
    }).join('');
    var res = Object.keys(RPG.RES).map(function (k) {
      var R = RPG.RES[k];
      return '<div class="item"><div class="item-ic">' + A.art('res-' + k, R.icon) + '</div><b>' + R.name + '</b><small>у тебя: ' + (s.res[k] || 0) + '</small>' +
        '<button class="btn small gold" data-act="mbuy" data-k="res" data-id="' + k + '"' + (s.coins < R.buy ? ' disabled' : '') + '>🪙 ' + R.buy + '</button></div>';
    }).join('');
    return '<div class="page"><div class="page-h"><button class="x" data-act="map">←</button><h2>🧙 Торговец</h2><span class="pill">🪙 ' + s.coins + '</span></div>' +
      '<div class="merchant-hi">' + A.art('merchant', '🧙') + '<p>Здравствуй, путник! Я брожу по земле «' + land.name + '». Таких вещей в лавке не сыщешь — каждый день привожу новые.</p></div>' +
      '<h3>Редкие вещи</h3><div class="shop">' + goods + '</div>' +
      '<h3>Усиления на бой</h3><div class="shop">' + buffs + '</div>' +
      '<p class="muted small">Усиление берёшь в окне перед боем — оно действует один бой.</p>' +
      '<h3>Ресурсы для мастерской</h3><div class="shop">' + res + '</div></div>';
  };
  ACT.mbuy = function (d) {
    var s = st(), p;
    if (d.k === 'item') {
      var m = s.merchants[ui.merchant], it = m && m.items.find(function (x) { return x.uid === +d.id; });
      if (!it || s.coins < (p = mPrice(it))) return;
      s.coins -= p; m.items.splice(m.items.indexOf(it), 1); A.addToBag(s, it);
      if (!s.eq[it.slot] && RPG.forClass(it, s.hero.cls)) s.eq[it.slot] = it.uid;
    } else if (d.k === 'buff') {
      if (s.coins < (p = RPG.BUFFS[d.id].price)) return;
      s.coins -= p; s.buffs[d.id] = (s.buffs[d.id] || 0) + 1;
    } else {
      if (s.coins < (p = RPG.RES[d.id].buy)) return;
      s.coins -= p; s.res[d.id] = (s.res[d.id] || 0) + 1;
    }
    S.checkAch(); S.save(); U.sound.coin(); A.toast('Куплено! 🎉'); A.render();
  };

  /* ---------- подземелье призраков ---------- */
  SCR.errors = function () {
    var s = st(), now = Date.now(), items = S.errorsForTraining(), due = S.due().length;
    var names = { math: '➗ Математика', rus: '📖 Русский язык', mult: '✖️ Таблица умножения' }, groups = {};
    items.forEach(function (e) { (groups[e.task.subj] = groups[e.task.subj] || []).push(e); });
    var list = Object.keys(groups).map(function (g) {
      return '<h3>' + names[g] + ' <span class="muted">(' + groups[g].length + ')</span></h3>' + groups[g].map(function (e) {
        var days = Math.ceil((e.due - now) / 864e5);
        return '<div class="err">' + (e.task.big && e.task.q ? '<div class="err-t">' + A.strip(e.task.q) + '</div>' : '') +
          '<div class="err-q">👻 ' + A.strip(e.task.big || e.task.q) + '</div><div class="err-a">→ ' + A.strip(e.task.show) + '</div>' +
          '<div class="err-m"><span class="boxes">' + '●'.repeat(e.box) + '○'.repeat(3 - e.box) + '</span>' +
          (e.due <= now ? '<b class="hot">призрак рядом!</b>' : 'вернётся через ' + days + ' ' + U.plural(days, 'день', 'дня', 'дней')) + '</div></div>';
      }).join('');
    }).join('');
    return '<div class="page"><div class="page-h"><button class="x" data-act="map">←</button><h2>👻 Подземелье призраков</h2></div>' +
      '<p class="muted">Каждая ошибка — призрак. Чтобы изгнать его навсегда, нужно победить его трижды в разные дни (●●●).</p>' +
      '<div class="rstats"><div><b>' + items.length + '</b><small>призраков</small></div><div><b>' + due + '</b><small>рядом</small></div><div><b>' + s.fixed + '</b><small>изгнано</small></div></div>' +
      (items.length ? '<button class="btn big" data-act="trainErr">Спуститься в подземелье ⚔️</button>' : '<p class="center">Призраков нет — так держать! 🎉</p>') +
      list + '</div>';
  };
  ACT.errors = function () { A.go('errors'); };

  /* ---------- квесты, бестиарий, награды ---------- */
  SCR.quests = function () {
    var q = RPG.quests(st());
    return '<div class="page"><div class="page-h"><button class="x" data-act="map">←</button><h2>📜 Квесты дня</h2></div>' +
      '<p class="muted">Каждый день — новые квесты. Выполняй и забирай награду!</p>' + q.map(function (x) {
        return '<div class="quest' + (x.done ? ' done' : '') + '"><div class="q-t">' + (x.done ? '✅ ' : '⚔️ ') + x.text + '</div>' +
          '<div class="bar"><i style="width:' + (x.have / x.goal * 100) + '%"></i></div><div class="q-m"><span>' + x.have + ' / ' + x.goal + '</span><span>🪙 ' + x.gold + ' · ✨ 30</span></div>' +
          (x.claimed ? '<span class="tag">награда получена</span>' : x.done ? '<button class="btn small gold" data-act="claim" data-id="' + x.id + '">Забрать награду</button>' : '') + '</div>';
      }).join('') + '</div>';
  };
  ACT.quests = function () { A.go('quests'); };
  ACT.claim = function (d) {
    var s = st(), q = RPG.quests(s).find(function (x) { return x.id === d.id; });
    if (!q || !q.done || q.claimed) return;
    s.quests.claimed[d.id] = 1; s.coins += q.gold;
    var ups = RPG.gainXP(s, 30);
    s.coins += ups.length * 20;
    S.checkAch(); S.save(); U.sound.win(); A.toast('📜 +' + q.gold + ' 🪙 +30 ✨'); A.render();
    if (ups.length) A.levelUp(ups);
  };
  SCR.beasts = function () {
    // в режиме тестирования книга открыта целиком — посмотреть все рисунки монстров (в прогресс не пишется)
    var s = st(), all = RPG.allMonsters(), known = 0, html = '', test = s.settings.test;
    var groups = LANDS.map(function (l, i) { return { title: l.icon + ' ' + l.name, list: all.filter(function (m) { return m.land === i; }) }; });
    groups.push({ title: '🏆 Хозяин дороги', list: all.filter(function (m) { return m.land === -1; }) });
    groups.forEach(function (g) {
      html += '<h3>' + g.title + '</h3><div class="beasts">' + g.list.map(function (m) {
        var n = s.bestiary[m.icon + ' ' + m.name], open = n || test;
        if (n) known++;
        return '<div class="beast' + (open ? '' : ' unknown') + '"><span>' + A.art(m.name, m.icon) + '</span><small>' +
          (open ? m.name + '<br>' + (n ? 'побед: ' + n : '🧪 тест') : '???') + '</small></div>';
      }).join('') + '</div>';
    });
    return '<div class="page"><div class="page-h"><button class="x" data-act="map">←</button><h2>📖 Бестиарий</h2></div>' +
      '<p class="muted">Побеждённые монстры попадают в книгу. Собери всех! Открыто: <b>' + known + '</b> из ' + all.length + '</p>' +
      (test ? '<p class="hotline">🧪 Режим тестирования: показаны все монстры</p>' : '') + html + '</div>';
  };
  ACT.beasts = function () { A.go('beasts'); };
  SCR.ach = function () {
    var s = st();
    return '<div class="page"><div class="page-h"><button class="x" data-act="map">←</button><h2>🏆 Награды</h2></div><div class="ach">' +
      S.ACH.map(function (a) {
        var got = s.ach[a.id];
        return '<div class="ach-i' + (got ? ' got' : '') + '"><div class="ach-ic">' + (got ? a.icon : '🔒') + '</div><b>' + a.name + '</b><small>' + a.text + '</small></div>';
      }).join('') + '</div></div>';
  };
  ACT.ach = function () { A.go('ach'); };

})();
