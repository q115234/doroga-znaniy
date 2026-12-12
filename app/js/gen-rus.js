/* Генераторы заданий по русскому языку. Каждый возвращает задание-объект (см. README.md). */
var RG = (function () {
  // подменяется хранилищем: не давать недавно виденные слова
  var api = { isRecent: function () { return false; } };

  function pickItem(bank, prefix, keyOf) {
    var it, key;
    for (var i = 0; i < 12; i++) {
      it = U.pick(bank);
      key = prefix + ':' + (keyOf ? keyOf(it) : it);
      if (!api.isRecent(key)) break;
    }
    return { it: it, key: key };
  }
  function gap(w) { return w.replace('*', '<span class="gap">?</span>'); }
  function fill(w, a) { return w.replace('*', a === '-' ? '' : '<u>' + a + '</u>'); }
  function T(o) {
    o.subj = 'rus';
    o.type = o.type || 'choice';
    o.expect = o.expect || 12;
    return o;
  }

  var FAM = { 'о': ['о', 'а'], 'а': ['а', 'о'], 'е': ['е', 'и'], 'и': ['и', 'е'], 'я': ['я', 'е'], 'ё': ['ё', 'о'] };
  var PAIR = { 'б': 'п', 'п': 'б', 'в': 'ф', 'ф': 'в', 'г': 'к', 'к': 'г', 'д': 'т', 'т': 'д', 'ж': 'ш', 'ш': 'ж', 'з': 'с', 'с': 'з' };

  // общий конструктор «вставь букву»
  function gapGen(id, bank, prefix, optsOf, rule, q, noChk) {
    return function () {
      var p = pickItem(bank, prefix), f = p.it.split('|');
      var w = f[0], a = f[1], chk = noChk ? '' : (f[2] || ''), opts = f[3] ? f[3].split(',') : optsOf(a, f);
      return T({
        gen: id, key: p.key, q: q || 'Вставь пропущенную букву',
        big: gap(w), options: U.shuffle(opts), answer: a,
        show: fill(w, a) + (chk ? ' <span class="muted">(проверка: ' + chk + ')</span>' : ''),
        rule: typeof rule === 'function' ? rule(f) : rule
      });
    };
  }

  var G = {};
  G['r.glasProv'] = gapGen('r.glasProv', RB.glasProv, 'gp', function (a) { return FAM[a]; },
    'Безударную гласную в корне проверяем ударением: подбери однокоренное слово, где эта гласная под ударением.');
  /* ---------- словарные слова ---------- */
  // 'к[о][лл:л]екция' -> [{t:'к'}, {a:'о', alt:['а']}, {a:'лл', alt:['л']}, {t:'екция'}]
  function slovParse(w) {
    var parts = [], re = /\[([^\]:]+)(?::([^\]]+))?\]/g, last = 0, m;
    while ((m = re.exec(w))) {
      if (m.index > last) parts.push({ t: w.slice(last, m.index) });
      var a = m[1], alt = m[2] ? m[2].split(',') : (FAM[a] || [a]).filter(function (x) { return x !== a; });
      parts.push({ a: a, alt: alt });
      last = re.lastIndex;
    }
    if (last < w.length) parts.push({ t: w.slice(last) });
    return parts;
  }
  function slovWord(parts, pick) { // pick[номер трудного места] — что вставить вместо верного
    var k = -1;
    return parts.map(function (p) { if (p.t !== undefined) return p.t; k++; return pick && pick[k] !== undefined ? pick[k] : p.a; }).join('');
  }
  function slovShow(parts) { return parts.map(function (p) { return p.t !== undefined ? p.t : '<u>' + p.a + '</u>'; }).join(''); }
  var SLOV_RULE = 'Это словарное слово: правилом его не проверить, написание нужно запомнить. Трудные места подчёркнуты.';
  G['r.slovar'] = function () {
    var p = pickItem(RB.slovar, 'sl'), parts = slovParse(p.it), gaps = [];
    parts.forEach(function (x, i) { if (x.a !== undefined) gaps.push(i); });
    var gi = U.pick(gaps), g = parts[gi], dbl = /^(.)\1$/.test(g.a) || /^(.)\1$/.test(g.alt[0]);
    var big = parts.map(function (x, i) { return i === gi ? '<span class="gap">?</span>' : (x.t !== undefined ? x.t : x.a); }).join('');
    return T({ gen: 'r.slovar', key: p.key + ':' + gi, q: dbl ? 'Одна буква или две?' : 'Вставь пропущенную букву',
      big: big, options: U.shuffle([g.a].concat(g.alt)), answer: g.a, show: slovShow(parts), rule: SLOV_RULE });
  };
  G['r.slovarPick'] = function () {
    var p = pickItem(RB.slovar, 'slp'), parts = slovParse(p.it);
    var n = parts.filter(function (x) { return x.a !== undefined; }).length, right = slovWord(parts), opts = [right];
    for (var tries = 0; tries < 30 && opts.length < 3; tries++) {
      var pick = {}, k = -1, changed = false;
      parts.forEach(function (x) {
        if (x.a === undefined) return;
        k++;
        if (n === 1 || U.chance(0.6)) { pick[k] = U.pick(x.alt); changed = true; }
      });
      var w = slovWord(parts, pick);
      if (changed && opts.indexOf(w) < 0) opts.push(w);
      // у слова одно трудное место с одним неверным вариантом — хватит двух вариантов ответа
      if (n === 1 && opts.length === 2 && tries > 3) break;
    }
    return T({ gen: 'r.slovarPick', key: p.key, q: 'Как правильно пишется слово?', big: '', options: U.shuffle(opts), answer: right, wide: true,
      show: slovShow(parts), rule: SLOV_RULE });
  };
  G['r.soglProv'] = gapGen('r.soglProv', RB.soglProv, 'sp', function (a) { return [a, PAIR[a]]; },
    'Парный согласный в корне проверяем словом, где после него стоит гласная (дуб — дубы, ложка — ложечка).');
  G['r.soglNepr'] = gapGen('r.soglNepr', RB.soglNepr, 'sn', function (a, f) {
    if (a !== '-') return [a, '-'];
    return [/ск|сн/.test(f[0].replace('*', '')) ? 'т' : 'д', '-'];
  }, 'Непроизносимую согласную проверяем словом, где она слышна (честный — честь). Если в проверочном слове её нет — не пишем (вкусный — вкус).');
  G['r.razd'] = gapGen('r.razd', RB.razd, 'rz', function () { return ['ъ', 'ь']; },
    'Ъ пишем после приставки на согласный перед е, ё, ю, я (подъезд, съёмка). Ь пишем внутри корня и перед окончанием (семья, вьюга, ручьи).', 'Ъ или Ь?');
  G['r.zs'] = gapGen('r.zs', RB.zs, 'zs', function () { return ['з', 'с']; },
    'Приставки без-/бес-, раз-/рас-, из-/ис-, воз-/вос-, низ-/нис-, чрез-/чрес-: перед звонким согласным и гласной пишем З, перед глухим — С.');
  G['r.neizm'] = gapGen('r.neizm', RB.neizm, 'nz', function (a) { return [a, PAIR[a]]; },
    'Приставки от-, под-, над-, о-, об-, с- пишутся всегда одинаково, как бы они ни слышались (отбежать, подписать, сделать).', null, true);
  G['r.yiPrist'] = gapGen('r.yiPrist', RB.yiPrist, 'yp', function () { return ['ы', 'и']; },
    'После приставок на согласный вместо И пишем Ы (подыграть, безынтересный). После меж- и сверх- пишем И (сверхинтересный).');
  G['r.yiC'] = gapGen('r.yiC', RB.yiC, 'yc', function () { return ['ы', 'и']; },
    'После Ц в корне пишем И (цирк, станция). Исключения: цыган, на цыпочках, цыплёнок, цыц. В окончаниях и суффиксах — Ы (огурцы, сестрицын).');
  G['r.joShip'] = gapGen('r.joShip', RB.joShip, 'jo', function () { return ['ё', 'о']; },
    'В корне после шипящих под ударением пишем Ё, если есть однокоренное слово с Е (жёлтый — желтеть). Если такого слова нет — О (шорох, шоколад): эти слова запоминаем.');
  G['r.cher'] = gapGen('r.cher', RB.cher, 'ch', function (a) { return FAM[a]; },
    function (f) { return RB.cherRules[f[2]]; }, null, true);
  G['r.mzSush'] = gapGen('r.mzSush', RB.mzSush, 'ms', function () { return ['ь', '-']; },
    'Ь после шипящих пишем у существительных женского рода 3-го склонения (ночь, мышь). У мужского рода и во множественном числе родительного падежа Ь не пишем (мяч, много туч).', 'Нужен ли Ь?');
  G['r.mzGl'] = gapGen('r.mzGl', RB.mzGl, 'mg', function () { return ['ь', '-']; },
    'У глаголов после шипящих Ь пишем всегда: в неопределённой форме (беречь), во 2-м лице (пишешь, учишься), в повелительном наклонении (спрячь).', 'Нужен ли Ь?');
  G['r.kratk'] = gapGen('r.kratk', RB.kratk, 'kr', function () { return ['ь', '-']; },
    'У кратких прилагательных после шипящих Ь не пишем (горяч, свеж). А у существительных 3-го склонения пишем (ночь, рожь).', 'Нужен ли Ь?');
  G['r.chik'] = gapGen('r.chik', RB.chik, 'ck', function () { return ['ч', 'щ']; },
    'После Д, Т, З, С, Ж пишем -ЧИК (разведчик, лётчик, перебежчик), после остальных согласных — -ЩИК (каменщик, гонщик).', 'Ч или Щ?');
  G['r.ekik'] = gapGen('r.ekik', RB.ekik, 'ek', function () { return ['е', 'и']; },
    'Измени слово: если при склонении гласная выпадает — пишем -ЕК (замочек — замочка), если остаётся — -ИК (ключик — ключика).');
  G['r.okSush'] = gapGen('r.okSush', RB.okSush, 'os', function () { return ['е', 'и']; },
    'Слова 1-го и 2-го склонения в предложном падеже (и 1-го в дательном) пишем с -Е (в роще, к тёте). Слова 3-го склонения в Р., Д., П. падежах — с -И (в тетради). Слова на -ий, -ия, -ие в предложном падеже — с -И (о линии, в здании).', 'Вставь окончание');
  G['r.oeShip'] = gapGen('r.oeShip', RB.oeShip, 'oe', function () { return ['о', 'е']; },
    'После шипящих и Ц в окончаниях и суффиксах под ударением пишем О (плечом, большого), без ударения — Е (тучей, хорошего).');
  G['r.lichOk'] = gapGen('r.lichOk', RB.lichOk, 'lo', function (a, f) { return [a, f[2]]; },
    'I спряжение: окончания -ешь, -ет, -ем, -ете, -ут/-ют. II спряжение (глаголы на -ить и исключения: гнать, держать, дышать, слышать, смотреть, видеть, ненавидеть, обидеть, терпеть, вертеть, зависеть): -ишь, -ит, -им, -ите, -ат/-ят. Брить и стелить — I спряжение.', 'Вставь букву в окончание', true);

  G['r.okPril'] = function () {
    var p = pickItem(RB.okPril, 'op'), f = p.it.split('|');
    return T({
      gen: 'r.okPril', key: p.key, q: 'Вставь окончание прилагательного', big: gap(f[0]),
      options: U.shuffle([f[1]].concat(f[2].split(','))), answer: f[1], show: fill(f[0], f[1]), expect: 15,
      rule: 'Задай вопрос от существительного к прилагательному: окончание прилагательного обычно совпадает с окончанием вопроса (в море (каком?) синем).'
    });
  };

  G['r.tsya'] = function () {
    var p = pickItem(RB.tsya, 'ts'), f = p.it.split('|');
    return T({
      gen: 'r.tsya', key: p.key, q: '-тся или -ться?', big: f[0].replace('т*ся', '<span class="gap">?</span>'),
      options: ['тся', 'ться'], answer: f[1], show: f[0].replace('т*ся', '<u>' + f[1] + '</u>'), expect: 15,
      rule: 'Задай вопрос к глаголу: что делает? (что сделает?) — пишем -тся; что делать? (что сделать?) — пишем -ться.'
    });
  };
  G['r.neGl'] = function () {
    var p = pickItem(RB.neGl, 'ng'), f = p.it.split('|');
    var w = f[0].replace('(не)', ''), opts = ['не ' + w, 'не' + w];
    return T({
      gen: 'r.neGl', key: p.key, q: 'Как правильно написать?', big: f[0], options: opts, answer: f[1], show: f[1],
      rule: 'НЕ с глаголами пишем раздельно (не знал, не бойся). Слитно — только если без НЕ слово не употребляется (ненавидеть, негодовать, недоумевать).'
    });
  };
  G['r.neSush'] = function () {
    var p = pickItem(RB.neSush, 'nsu'), f = p.it.split('|');
    var m = f[0].match(/\(не\)([а-яё]+)/i), w = m[1];
    return T({
      gen: 'r.neSush', key: p.key, q: 'Как правильно написать?', big: f[0].replace('(не)' + w, '<b>(не)' + w + '</b>'),
      options: ['не ' + w, 'не' + w], answer: f[1], show: f[0].replace('(не)' + w, '<u>' + f[1] + '</u>'), expect: 15,
      rule: 'НЕ с существительными пишем слитно, если слово можно заменить синонимом без НЕ (недруг — враг) или без НЕ оно не употребляется (невежда, неряха). Раздельно — если есть противопоставление с союзом А (не друг, а враг).'
    });
  };
  G['r.rod'] = function () {
    var p = pickItem(RB.rod, 'rd'), f = p.it.split('|'), names = { 'м': 'мужской', 'ж': 'женский', 'ср': 'средний' };
    return T({
      gen: 'r.rod', key: p.key, q: 'Какого рода это существительное?', big: f[0],
      options: ['мужской', 'женский', 'средний'], answer: names[f[1]], show: f[0] + ' — ' + names[f[1]] + ' род',
      rule: 'Подставь слово: мой (мужской), моя (женский), моё (средний). Запомни: кофе, тюль, шампунь — мужской род; пальто, метро, кино — средний.'
    });
  };
  G['r.skl'] = function () {
    var p = pickItem(RB.skl, 'sk'), f = p.it.split('|');
    return T({
      gen: 'r.skl', key: p.key, q: 'Какого склонения это существительное?', big: f[0],
      options: ['1-е', '2-е', '3-е'], answer: f[1] + '-е', show: f[0] + ' — ' + f[1] + '-е склонение',
      rule: '1-е склонение — слова на -а, -я (мама, папа, земля). 2-е — мужской род с нулевым окончанием и средний род на -о, -е (дом, окно, поле). 3-е — женский род на Ь (ночь, мышь).'
    });
  };
  var PAD = { 'И': 'именительный', 'Р': 'родительный', 'Д': 'дательный', 'В': 'винительный', 'Т': 'творительный', 'П': 'предложный' };
  G['r.padezh'] = function () {
    var p = pickItem(RB.padezh, 'pd'), f = p.it.split('|');
    var opts = U.sample(Object.keys(PAD).filter(function (k) { return k !== f[1]; }), 3).concat(f[1]);
    return T({
      gen: 'r.padezh', key: p.key, q: 'В каком падеже выделенное слово?', big: f[0],
      options: U.shuffle(opts.map(function (k) { return PAD[k]; })), answer: PAD[f[1]], show: PAD[f[1]] + ' падеж', expect: 18,
      rule: 'Задай вопрос от главного слова: И. — кто? что? Р. — кого? чего? Д. — кому? чему? В. — кого? что? Т. — кем? чем? П. — о ком? о чём?'
    });
  };
  G['r.chastRechi'] = function () {
    var p = pickItem(RB.chastRechi, 'cr', function (x) { return x[0]; });
    var i = U.rnd(0, 2), names = ['существительное', 'прилагательное', 'глагол'];
    return T({
      gen: 'r.chastRechi', key: p.key + i, q: 'Какая это часть речи?', big: p.it[i],
      options: names.slice(), answer: names[i], show: p.it[i] + ' — ' + names[i],
      rule: 'Существительное отвечает на вопрос кто? что? (' + p.it[0] + '), прилагательное — какой? (' + p.it[1] + '), глагол — что делать? (' + p.it[2] + ').'
    });
  };

  // состав слова
  function variants(correct, extra) {
    var s = [correct];
    extra.forEach(function (x) { if (x && s.indexOf(x) < 0) s.push(x); });
    return s;
  }
  G['r.morf'] = function () {
    var p = pickItem(RB.morf, 'mf', function (x) { return x[0]; }), m = p.it;
    var w = m[0], pre = m[1], root = m[2], suf = m[3], end = m[4];
    var kind = U.pick(pre ? ['root', 'root', 'pre', 'end'] : ['root', 'root', 'end']);
    var o;
    if (kind === 'root') {
      o = { q: 'Найди корень слова', answer: root,
        options: variants(root, [pre + root, root + suf.slice(0, 2), root.slice(0, -1), suf ? root + suf : root + end]).slice(0, 4),
        rule: 'Корень — общая часть родственных слов. Подбери однокоренные слова и найди, что у них общее.' };
    } else if (kind === 'pre') {
      o = { q: 'Найди приставку', answer: pre,
        options: variants(pre, [pre + root.charAt(0), pre.slice(0, -1) || null, 'нет приставки']).slice(0, 4),
        rule: 'Приставка стоит перед корнем и служит для образования новых слов (ход — переход, выход).' };
    } else {
      var e = end || 'нулевое';
      o = { q: 'Найди окончание', answer: e,
        options: variants(e, [end ? 'нулевое' : w.slice(-1), w.slice(-2), suf ? suf + end : null, w.slice(-3)]).slice(0, 4),
        rule: 'Окончание — изменяемая часть слова: измени слово, и увидишь его (вода — воды). Если в начальной форме окончание не слышно и не пишется, оно нулевое (дом, переход).' };
    }
    var parts = (pre ? pre + '|' : '') + '<b>' + root + '</b>' + (suf ? '|' + suf : '') + (end ? '|' + end : '');
    return T({ gen: 'r.morf', key: p.key + kind, q: o.q, big: w, options: U.shuffle(o.options), answer: o.answer,
      show: o.answer + ' <span class="muted">(' + parts + ')</span>', rule: o.rule, expect: 18 });
  };

  function lexGen(id, bank, prefix, what, rule) {
    return function () {
      var p = pickItem(bank, prefix, function (x) { return x[0]; });
      var dir = U.rnd(0, 1), w = p.it[dir], a = p.it[1 - dir];
      // синонимы ответа и самого слова в отвлекающие не берём — они тоже были бы верными
      var near = [w, a];
      RB.syn.forEach(function (pr) { if (pr.indexOf(w) >= 0 || pr.indexOf(a) >= 0) near = near.concat(pr); });
      var others = [];
      bank.concat(id === 'r.syn' ? RB.ant : RB.syn).forEach(function (pr) {
        if (pr !== p.it) pr.forEach(function (x) { if (near.indexOf(x) < 0 && others.indexOf(x) < 0) others.push(x); });
      });
      return T({ gen: id, key: p.key + dir, q: 'Подбери ' + what + ' к слову', big: w,
        options: U.shuffle([a].concat(U.sample(others, 2))), answer: a, show: w + ' — ' + a, rule: rule });
    };
  }
  G['r.syn'] = lexGen('r.syn', RB.syn, 'sy', 'синоним', 'Синонимы — слова, близкие по значению (храбрый — смелый).');
  G['r.ant'] = lexGen('r.ant', RB.ant, 'an', 'антоним', 'Антонимы — слова с противоположным значением (день — ночь).');

  G['r.celVysk'] = function () {
    var p = pickItem(RB.celVysk, 'cv'), f = p.it.split('|'), n = { 'п': 'повествовательное', 'в': 'вопросительное', 'б': 'побудительное' };
    return T({ gen: 'r.celVysk', key: p.key, q: 'Какое это предложение по цели высказывания?', big: f[0],
      options: ['повествовательное', 'вопросительное', 'побудительное'], answer: n[f[1]], show: n[f[1]],
      rule: 'Повествовательное — сообщает о чём-то. Вопросительное — содержит вопрос. Побудительное — просит, советует, приказывает.' });
  };
  G['r.punct'] = function () {
    var p = pickItem(RB.punct, 'pu', function (x) { return x[0]; });
    return T({ gen: 'r.punct', key: p.key, q: 'Где знаки препинания расставлены верно?', big: '',
      options: U.shuffle(p.it.slice()), answer: p.it[0], show: p.it[0], expect: 25, wide: true,
      rule: 'Однородные члены без союзов разделяем запятыми; перед А и НО ставим запятую; одиночный союз И запятой не отделяем. Обращение выделяем запятыми с обеих сторон.' });
  };
  G['r.osnova'] = function () {
    var p = pickItem(RB.osnova, 'ob'), f = p.it.split('|');
    var subj = U.chance(0.5), a = subj ? f[1] : f[2];
    var words = f[0].replace(/[.,!?]/g, '').split(' ').map(function (x) { return x.toLowerCase(); })
      .filter(function (x) { return x.length > 2 && x !== a; });
    var opts = [a].concat(U.sample(words, 3));
    return T({ gen: 'r.osnova', key: p.key + subj, q: subj ? 'Найди подлежащее' : 'Найди сказуемое', big: f[0],
      options: U.shuffle(opts), answer: a, show: 'подлежащее — ' + f[1] + ', сказуемое — ' + f[2], expect: 18,
      rule: 'Подлежащее отвечает на вопрос кто? или что? и обозначает, о ком говорится. Сказуемое отвечает на вопрос что делает? и говорит, что делает подлежащее.' });
  };
  G['r.zvuki'] = function () {
    var p = pickItem(RB.zvuki, 'zv'), f = p.it.split('|'), snd = U.chance(0.7);
    var a = Number(snd ? f[2] : f[1]);
    return T({ gen: 'r.zvuki', key: p.key + snd, type: 'num', q: snd ? 'Сколько <b>звуков</b> в слове?' : 'Сколько <b>букв</b> в слове?',
      big: f[0], answer: a, show: a + ' ' + (snd ? 'зв.' : 'б.') + ' <span class="muted">' + f[3] + '</span>', expect: 15,
      rule: 'Е, Ё, Ю, Я в начале слова, после гласной и после Ь, Ъ обозначают два звука ([й’] + гласный). Ь и Ъ звуков не обозначают.' });
  };
  G['r.udar'] = function () {
    var p = pickItem(RB.udar, 'ud'), f = p.it.split('|');
    return T({ gen: 'r.udar', key: p.key, q: 'Где ударение верное? (ударная буква — заглавная)', big: '',
      options: U.shuffle(f.slice()), answer: f[0], show: f[0],
      rule: 'Это слово из словаря ударений — его произношение нужно запомнить.' });
  };
  G['r.spr'] = function () {
    var p = pickItem(RB.spr, 'sr'), f = p.it.split('|');
    return T({ gen: 'r.spr', key: p.key, q: 'Какого спряжения глагол?', big: f[0], options: ['I', 'II'], answer: f[1],
      show: f[0] + ' — ' + f[1] + ' спряжение',
      rule: 'II спряжение — глаголы на -ить (кроме брить, стелить) и 11 исключений: гнать, держать, дышать, слышать, смотреть, видеть, ненавидеть, обидеть, терпеть, вертеть, зависеть. Остальные — I спряжение.' });
  };

  return { G: G, api: api };
})();
