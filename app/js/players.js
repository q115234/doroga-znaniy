/* Игроки и родители: экран «Кто играет?», новый игрок (имя + PIN), вход по PIN, «Забыли PIN?» через PIN родителя,
   раздел родителей (статистика, настройки, данные, игроки на устройстве). У каждого игрока свой прогресс — см. store.js. */
(function () {
  var st = A.st, hs = A.hs, esc = A.esc, SCR = A.SCREENS, ACT = A.ACT, ui = A.ui;

  /* ---------- кто играет ---------- */
  // номер версии (js/version.js пишет сборка APK) — видно, обновилась ли игра
  A.verLine = function () { return window.APP_VERSION ? '<p class="muted small center ver">версия ' + window.APP_VERSION + '</p>' : ''; };
  SCR.login = function () {
    var list = S.players();
    return '<div class="page login"><h1>⚔️ Дорога знаний</h1><p class="lead">' + (list.length ? 'Кто играет?' : 'Создай своего игрока') + '</p>' +
      '<div class="players">' + list.map(function (p) {
        var c = RPG.CLASSES[p.cls];
        return '<button class="pcard-btn" data-act="pickPlayer" data-id="' + p.id + '"><span class="pl-ava">' + A.art(p.avatar || '🦸') + '</span>' +
          '<b>' + esc(p.name) + '</b><small>' + (c ? c.icon + ' ' + c.name + ' · ' : '') + 'ур. ' + (p.lvl || 1) + '</small></button>';
      }).join('') + '</div>' +
      '<button class="btn big" data-act="newPlayer">➕ Новый игрок</button>' +
      (list.length ? '<button class="btn ghost" data-act="forgotPin">Забыли PIN?</button>' : '') + A.verLine() + '</div>';
  };
  ACT.pickPlayer = function (d) { A.askPin({ kind: S.hasPin(d.id) ? 'login' : 'setPlayer', id: d.id }); };
  ACT.newPlayer = function () {
    A.modal('<h2>Новый игрок</h2><p class="muted">Как тебя зовут? Это имя будет у твоего героя.</p>' +
      '<input id="newName" maxlength="14" placeholder="Имя"><button class="btn big" data-act="newPlayerOk">Дальше</button><button class="btn ghost" data-act="close">Отмена</button>');
    var i = document.getElementById('newName'); if (i) i.focus();
  };
  ACT.newPlayerOk = function () {
    var v = (document.getElementById('newName').value || '').trim();
    if (!v) { A.toast('Напиши имя'); return; }
    if (S.players().some(function (p) { return p.name.toLowerCase() === v.toLowerCase(); })) { A.toast('Такой игрок уже есть'); return; }
    A.closeModal(); A.askPin({ kind: 'newPlayer', name: v });
  };
  ACT.forgotPin = function () {
    A.modal('<h2>Забыли PIN?</h2><p class="muted">Новый PIN игрока задаёт родитель — понадобится PIN родителя.</p>' +
      S.players().map(function (p) { return '<button class="btn" data-act="forgotFor" data-id="' + p.id + '">' + (p.avatar || '🦸') + ' ' + esc(p.name) + '</button>'; }).join('') +
      '<button class="btn ghost" data-act="close">Отмена</button>');
  };
  ACT.forgotFor = function (d) { A.askPin(S.parentPin() ? { kind: 'parentThen', then: { kind: 'setPlayer', id: d.id } } : { kind: 'parentNew', then: { kind: 'setPlayer', id: d.id } }); };
  ACT.logout = function () { S.logout(); A.run = null; A.go('login'); };
  function enter(id) {
    S.login(id);
    if (A.testFromUrl) { st().settings.test = true; S.save(); }
    A.go(st().hero.cls ? 'map' : 'pick');
    A.toast('👋 Привет, ' + esc(st().hero.name) + '!');
  }

  /* ---------- PIN: один экран на все случаи ----------
     kind: login — вход игрока; setPlayer — задать PIN игроку (новый или сброс); newPlayer — создать игрока;
     parent — войти к родителям; parentNew — придумать PIN родителя; parentThen — проверить PIN родителя и перейти к then */
  var TITLE = {
    login: 'Введи свой PIN-код', setPlayer: 'Придумай PIN-код (4 цифры)', newPlayer: 'Придумай PIN-код (4 цифры)',
    parent: 'PIN-код родителя', parentNew: 'Придумайте PIN-код родителя', parentThen: 'PIN-код родителя',
    reset: 'Введи свой PIN-код — так мы поймём, что сброс не случайный'
  };
  var SETS = { setPlayer: 1, newPlayer: 1, parentNew: 1 }; // эти — придумать и повторить
  A.askPin = function (o) { o.buf = ''; o.first = ''; ui.pin = o; A.closeModal(); A.go('pin'); };
  SCR.pin = function () {
    var o = ui.pin, who = o.id ? S.player(o.id) : null;
    var title = SETS[o.kind] && o.first ? 'Повтори PIN-код' : TITLE[o.kind];
    var dots = ''; for (var i = 0; i < 4; i++) dots += '<i class="' + (i < o.buf.length ? 'on' : '') + '"></i>';
    var keys = ''; ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'back'].forEach(function (k) {
      keys += k === '' ? '<span></span>' : '<button class="k' + (k === 'back' ? ' aux' : '') + '" data-act="pinKey" data-k="' + k + '">' + (k === 'back' ? '⌫' : k) + '</button>';
    });
    var name = who ? (who.avatar || '🦸') + ' ' + esc(who.name) : o.name ? '🦸 ' + esc(o.name) : '⚙️ Для родителей';
    return '<div class="page pin"><div class="page-h"><button class="x" data-act="pinBack">←</button><h2>' + name + '</h2></div>' +
      '<p class="center">' + title + '</p><div class="dots">' + dots + '</div><div class="pad">' + keys + '</div>' +
      (o.kind === 'parentNew' ? '<p class="muted small center">PIN родителя открывает статистику и настройки и помогает, если ребёнок забыл свой PIN.</p>' : '') +
      (o.kind === 'newPlayer' || o.kind === 'setPlayer' ? '<p class="muted small center">Запомни его: без PIN-кода в твою игру никто не зайдёт.</p>' : '') + '</div>';
  };
  ACT.pinBack = function () { A.go(S.current() ? 'map' : 'login'); };
  ACT.pinKey = function (d) {
    var o = ui.pin;
    if (d.k === 'back') o.buf = o.buf.slice(0, -1);
    else if (o.buf.length < 4) o.buf += d.k;
    if (o.buf.length < 4) { A.render(); return; }
    var pin = o.buf;
    o.buf = '';
    if (SETS[o.kind] && !o.first) { o.first = pin; A.render(); return; }
    if (SETS[o.kind] && o.first !== pin) { o.first = ''; A.toast('PIN не совпал, попробуй ещё раз'); A.render(); return; }
    if (o.kind === 'login') { if (S.checkPin(o.id, pin)) enter(o.id); else { A.toast('Неверный PIN'); A.render(); } return; }
    if (o.kind === 'setPlayer') { S.setPin(o.id, pin); enter(o.id); return; }
    if (o.kind === 'newPlayer') { var id = S.create(o.name); S.setPin(id, pin); enter(id); return; }
    if (o.kind === 'reset') {
      if (!S.checkPin(o.id, pin)) { A.toast('Неверный PIN'); A.render(); return; }
      if (o.mode === 'all') { S.reset(); A.toast('Игра начата заново'); A.go('pick'); return; }
      RPG.resetHero(S.st); S.save(); A.toast('Герой начинает с 1 уровня'); A.go('hero'); return;
    }
    if (o.kind === 'parentNew') { S.parentPin(pin); if (o.then) A.askPin(o.then); else A.go('parent'); return; }
    if (S.parentPin() !== pin) { A.toast('Неверный PIN'); A.render(); return; }
    if (o.kind === 'parentThen') A.askPin(o.then); else A.go('parent');
  };
  ACT.parent = function () { A.askPin({ kind: S.parentPin() ? 'parent' : 'parentNew' }); };

  /* ---------- игроки на устройстве (в разделе родителей) ---------- */
  function playersCard() {
    return '<div class="pcard"><h3>Игроки на этом устройстве</h3>' + S.players().map(function (p) {
      var me = p.id === S.current();
      return '<div class="row"><span>' + (p.avatar || '🦸') + ' <b>' + esc(p.name) + '</b> · ур. ' + (p.lvl || 1) + (me ? ' <small class="muted">(сейчас)</small>' : '') + '</span><span>' +
        '<button class="btn small" data-act="pinFor" data-id="' + p.id + '">Новый PIN</button> ' +
        (me ? '' : '<button class="btn small danger" data-act="delPlayer" data-id="' + p.id + '">Удалить</button>') + '</span></div>';
    }).join('') + '<p class="muted small">У каждого игрока свой прогресс, герои и статистика. Статистика здесь — по игроку, который сейчас вошёл.</p></div>';
  }
  A.playersCard = playersCard;
  ACT.pinFor = function (d) { A.askPin({ kind: 'setPlayer', id: d.id }); };
  ACT.delPlayer = function (d) {
    var p = S.player(d.id);
    if (!p || !confirm('Удалить игрока «' + p.name + '» и весь его прогресс?')) return;
    S.remove(d.id); A.toast('Игрок удалён'); A.render();
  };

  /* ---------- родители ---------- */
  SCR.parent = function () {
    var tabs = [['stats', 'Статистика'], ['settings', 'Настройки'], ['data', 'Данные']], t = ui.parentTab;
    var body = t === 'stats' ? pStats() : t === 'settings' ? pSettings() : pData();
    return '<div class="page parent"><div class="page-h"><button class="x" data-act="map">←</button><h2>⚙️ Для родителей</h2></div>' +
      '<div class="tabs">' + tabs.map(function (x) { return '<button class="' + (x[0] === t ? 'on' : '') + '" data-act="ptab" data-t="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      body + '</div>';
  };
  ACT.ptab = function (d) { ui.parentTab = d.t; A.render(); };
  function pStats() {
    var s = st(), d = S.day(), rows = '', here = ROAD.info(s.pos, s);
    for (var i = 0; i < 14; i++) {
      var k = U.today(new Date(Date.now() - i * 864e5)), x = s.days[k];
      rows += '<tr' + (x && x.sec >= s.settings.goal * 60 ? ' class="goalok"' : '') + '><td>' + k.slice(8) + '.' + k.slice(5, 7) + '</td>' +
        (x ? '<td><b>' + U.minutes(x.sec) + '</b></td><td>' + U.minutes(x.raw) + '</td><td>' + x.tasks + '</td><td>' + (x.tasks ? Math.round(x.ok / x.tasks * 100) + '%' : '—') + '</td><td>' + x.lv + ' / ' + x.fail + '</td>'
          : '<td>—</td><td>—</td><td>—</td><td>—</td><td>—</td>') + '</tr>';
    }
    var weak = Object.keys(s.topics).filter(function (t) { return s.topics[t].n >= 5 && TOPICS[t]; })
      .map(function (t) { return [t, s.topics[t].bad / s.topics[t].n, s.topics[t]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 8);
    var facts = Object.keys(s.mult).map(function (f) { var m = s.mult[f]; return [f, m.bad / m.n, m]; })
      .filter(function (f) { return f[2].bad > 0; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 10);
    return '<div class="pcard"><h3>Сегодня</h3><div class="rstats">' +
      '<div><b>' + U.minutes(d.sec) + '</b><small>мин засчитано<br>(цель ' + s.settings.goal + ')</small></div>' +
      '<div><b>' + U.minutes(d.raw) + '</b><small>мин в игре</small></div><div><b>' + d.tasks + '</b><small>заданий</small></div>' +
      '<div><b>' + (d.tasks ? Math.round(d.ok / d.tasks * 100) + '%' : '—') + '</b><small>верно</small></div></div>' +
      '<p class="muted small">«Засчитано» — время только активного решения: таймер стоит, если ребёнок ничего не нажимает дольше ' + s.settings.idle +
      ' с или свернул игру, а на одно задание засчитывается не больше 2,5 нормы. «В игре» — всё время с открытым заданием.</p></div>' +
      '<div class="pcard"><h3>Где сейчас</h3><p>Круг <b>' + (here.circle + 1) + '</b>, земля <b>' + (here.rr + 1) + '</b> из ' + here.circleLen +
      '. Сейчас: ➗ ' + TOPICS[here.mathTopic].title + ', 📖 ' + TOPICS[here.rusTopic].title + '.</p>' +
      '<p class="muted small">Круг 1 идёт по школьной программе. Со 2-го круга — повторение: темы с большим числом ошибок идут первыми и получают лишнюю землю, а в каждом бою половина заданий — из прошлых тем (чаще те, где ошибок больше и что давно не повторяли).</p></div>' +
      '<div class="pcard"><h3>Последние 14 дней</h3><table class="tbl"><tr><th>день</th><th>засчит.<br>мин</th><th>в игре<br>мин</th><th>заданий</th><th>верно</th><th>бои<br>✓ / ✗</th></tr>' + rows + '</table></div>' +
      '<div class="pcard"><h3>Трудные темы</h3>' + (weak.length ? weak.map(function (w) {
        return '<div class="bar-row"><span>' + TOPICS[w[0]].title + '</span><div class="bar red"><i style="width:' + Math.round(w[1] * 100) + '%"></i></div><b>' + Math.round(w[1] * 100) + '%</b><small>' + w[2].bad + ' из ' + w[2].n + '</small></div>';
      }).join('') : '<p class="muted">Пока мало данных (нужно от 5 заданий по теме).</p>') + '</div>' +
      '<div class="pcard"><h3>Таблица умножения: где путается</h3>' + (facts.length ? '<div class="facts">' + facts.map(function (f) {
        var ab = f[0].split('x'); return '<span>' + ab[0] + '×' + ab[1] + ' <small>' + f[2].bad + '/' + f[2].n + '</small></span>';
      }).join('') + '</div>' : '<p class="muted">Ошибок нет или ещё не решал.</p>') + '</div>' +
      '<div class="pcard"><h3>Итого</h3><p>Герой: <b>' + esc(A.heroName()) + '</b>, уровень <b>' + s.hero.lvl + '</b>. Побед: <b>' + s.totals.levels + '</b><br>Заданий всего: <b>' + s.totals.tasks +
      '</b>, верно: <b>' + (s.totals.tasks ? Math.round(s.totals.ok / s.totals.tasks * 100) : 0) + '%</b><br>Ошибок в копилке: <b>' + s.errors.length + '</b>, исправлено навсегда: <b>' + s.fixed + '</b></p></div>';
  }
  function sel(name, val, opts) {
    return '<select data-set="' + name + '">' + opts.map(function (o) { return '<option value="' + o + '"' + (o == val ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select>';
  }
  function pSettings() {
    var set = st().settings;
    var topics = function (order, title) {
      return '<h4>' + title + '</h4>' + order.map(function (t) {
        return '<label class="chk"><input type="checkbox" data-topic="' + t + '"' + (set.off[t] ? '' : ' checked') + '> ' + TOPICS[t].title + '</label>';
      }).join('');
    };
    return '<div class="pcard"><h3>Занятия</h3>' +
      '<label class="row">Цель дня (засчитанных минут) ' + sel('goal', set.goal, [10, 15, 20, 30, 40, 45, 60]) + '</label>' +
      '<label class="row">Сколько ошибок в среднем выдерживает герой (броня и монстр сдвигают ±1) ' + sel('allowErr', set.allowErr, [1, 2, 3, 4]) + '</label>' +
      '<label class="row">Время не считается, если ребёнок ничего не нажимает дольше (сек) ' + sel('idle', set.idle, [20, 30, 45, 60]) + '</label>' +
      '<label class="row">🧠 Математика в уме: двузначные и круглые числа, таблица умножения до 20. «Выкл» — большие числа на счёт столбиком ' + sel('mental', set.mental !== false ? 'вкл' : 'выкл', ['вкл', 'выкл']) + '</label>' +
      '<label class="row">Звук ' + sel('sound', set.sound ? 'вкл' : 'выкл', ['вкл', 'выкл']) + '</label>' +
      '<label class="row">🧪 Режим тестирования: в бою кнопки «Верно/Ошибка»; ускорители — во вкладке «Данные» ' + sel('test', set.test ? 'вкл' : 'выкл', ['выкл', 'вкл']) + '</label></div>' +
      '<div class="pcard"><h3>Темы на дороге</h3><p class="muted small">Дорога идёт по темам в порядке школьной программы 5 класса. Снимите галочку с темы, которую ещё не проходили в школе, — она пропадёт из новых уровней. Уже пройденные уровни сохранятся.</p>' +
      topics(MATH_ORDER, 'Математика') + topics(RUS_ORDER, 'Русский язык') + '</div>' +
      '<div class="pcard"><h3>PIN-код</h3><button class="btn small" data-act="resetPin">Сменить PIN</button></div>';
  }
  function pData() {
    var test = st().settings.test ? '<div class="pcard"><h3>🧪 Ускорители для теста</h3><div class="cheats">' +
      [['gold', '+1000 🪙'], ['crystals', '+30 💎'], ['lvl', '+1 уровень героя'], ['item', 'Случайный предмет'], ['legend', 'Легендарный предмет'], ['potion', '+3 🧪'],
        ['key', 'Собрать ключ от босса'], ['fwd', 'Следующая земля'], ['back', 'Прошлая земля'], ['circle', 'Последняя земля круга'], ['break', 'Сломать надетое']].map(function (c) {
        return '<button class="btn small" data-act="cheat" data-c="' + c[0] + '">' + c[1] + '</button>';
      }).join('') + '</div><p class="muted small">После теста сбросьте прогресс ниже, чтобы статистика ребёнка начиналась с чистого листа.</p></div>' : '';
    return test + A.playersCard() + '<div class="pcard"><h3>Перенос прогресса</h3><p class="muted small">Чтобы перенести прогресс с компьютера на телефон (или обратно): скопируйте код здесь и вставьте его в поле «Загрузить» на другом устройстве.</p>' +
      '<textarea id="exp" readonly>' + esc(JSON.stringify(st())) + '</textarea><button class="btn small" data-act="copyExp">Скопировать</button>' +
      '<h4>Загрузить</h4><textarea id="imp" placeholder="Вставьте сюда код"></textarea><button class="btn small" data-act="doImp">Загрузить прогресс</button></div>' +
      '<div class="pcard"><h3>Об игре</h3>' + A.verLine() + '<p class="muted small">Иконки предметов и умений: <a href="https://game-icons.net">game-icons.net</a>, авторы ' + ICON_CREDITS.join(', ') +
      ', лицензия CC BY 3.0.</p></div>' +
      '<div class="pcard"><h3>Сброс</h3><p class="muted small">Удалит весь прогресс, героя, золото и статистику. PIN останется.</p><button class="btn small danger" data-act="reset">Сбросить прогресс</button></div>';
  }
  A.onChange = function (e) {
    var s = st(), el = e.target;
    if (el.dataset.set) {
      var v = el.value, k = el.dataset.set;
      if (k === 'sound') { s.settings.sound = v === 'вкл'; U.soundOn = s.settings.sound; }
      else if (k === 'test') s.settings.test = v === 'вкл';
      else if (k === 'mental') s.settings.mental = v === 'вкл';
      else s.settings[k] = Number(v);
      S.save(); A.toast('Сохранено');
    } else if (el.dataset.topic) {
      if (el.checked) delete s.settings.off[el.dataset.topic]; else s.settings.off[el.dataset.topic] = 1;
      S.save();
    }
  };
  ACT.cheat = function (d) {
    var s = st(), g = ROAD.info(s.pos, s).region, c = d.c;
    if (c === 'gold') s.coins += 1000;
    else if (c === 'crystals') s.crystals += 30;
    else if (c === 'lvl') { s.hero.xp = 0; s.hero.lvl++; }
    else if (c === 'item' || c === 'legend') {
      var b = U.pick(RPG.BASES.filter(function (x) { return x.tier <= RPG.tierOf(g); })), it = RPG.makeItem(s, b.id, g, c === 'legend' ? 3 : U.rnd(0, 3));
      s.inv.push(it); A.toast('Получено: ' + RPG.itemName(it));
    } else if (c === 'potion') s.potions += 3;
    else if (c === 'fwd') s.pos += 6;
    else if (c === 'back') s.pos = Math.max(0, s.pos - 6);
    else if (c === 'circle') s.pos = (ROAD.circleLen(s) * (ROAD.info(s.pos, s).circle + 1) - 1) * ROAD.SLOTS.length;
    else if (c === 'key') { s.keys = s.keys || {}; s.keys[g] = A.KEY_N; }
    else if (c === 'break') RPG.equipped(s).forEach(function (it) { it.dur = 0; });
    S.checkAch(); S.save(); A.toast('Готово'); A.render();
  };
  ACT.resetPin = function () { A.askPin({ kind: 'parentNew' }); };
  ACT.copyExp = function () {
    var t = document.getElementById('exp'); t.select();
    try { navigator.clipboard.writeText(t.value).then(function () { A.toast('Скопировано'); }, function () { document.execCommand('copy'); A.toast('Скопировано'); }); }
    catch (e) { document.execCommand('copy'); A.toast('Скопировано'); }
  };
  ACT.doImp = function () {
    var v = document.getElementById('imp').value.trim();
    if (!v) return;
    if (!confirm('Заменить текущий прогресс загруженным?')) return;
    try { S.importJSON(v); U.soundOn = st().settings.sound; A.toast('Прогресс загружен'); A.render(); } catch (e) { alert('Не получилось прочитать код: ' + e.message); }
  };
  ACT.reset = function () {
    if (!confirm('Точно удалить весь прогресс?')) return;
    if (!confirm('Это нельзя отменить. Удалить?')) return;
    S.reset(); A.toast('Прогресс сброшен'); A.go('pick');
  };
})();
