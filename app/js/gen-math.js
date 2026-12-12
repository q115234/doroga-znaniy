/* Генераторы заданий по математике, 5 класс (федеральная рабочая программа). Числа каждый раз новые. */
var MG = (function () {
  var X = ' · ', DV = ' : ', MI = ' − ';
  var api = { multWeight: function () { return 1; }, mental: function () { return true; } };
  var rnd = U.rnd, pick = U.pick, N = U.num, F = U.frHTML;
  var x = '<i>x</i>';

  /* Режим «в уме» (настройка родителя, по умолчанию включён, 15.11.2026): числа такие, чтобы ребёнок 5 класса
     посчитал без бумаги — двузначные, круглые, таблица до 20. Выключен — прежние задания на счёт столбиком. */
  function M() { return api.mental(); }
  // пара чисел a > b для сложения и вычитания в уме
  function mpair() {
    var r = rnd(0, 2), a, b;
    if (r === 0) { a = rnd(21, 99); b = rnd(11, a - 5); }                     // 74 и 38
    else if (r === 1) {                                                        // 347 и 50, 347 и 200
      a = rnd(11, 99) * 10 + rnd(1, 9);
      b = U.chance(0.5) ? rnd(1, 9) * 10 : rnd(1, Math.floor(a / 100)) * 100;
    } else { a = rnd(3, 99) * 100; b = rnd(1, a / 100 - 1) * 100; }            // 4 300 и 2 800
    return [a, b];
  }
  var ADD_M = 'Считаем в уме по частям: сначала круглые, потом остальное: 47 + 38 = 47 + 30 + 8 = 85. Круглые сотни — как простые числа: 34 сотни + 27 сотен = 61 сотня = 6 100.';
  var SUB_M = 'Вычитаем по частям: 83 − 47 = 83 − 40 − 7 = 36. Круглые сотни — как простые числа: 52 сотни − 18 сотен = 34 сотни = 3 400. Проверка: разность + вычитаемое = уменьшаемое.';

  function T(o) {
    o.subj = 'math';
    o.type = o.type || 'num';
    o.expect = o.expect || 20;
    if (M()) o.mental = 1; // задание «в уме»: старые задания из копилки (без метки) в этом режиме заменяются похожими
    return o;
  }
  function frac(n, d, form) { var f = U.fr(n, d); return { type: 'frac', answer: f, form: form || 'any' }; }
  function ext(a, b) { for (var k in b) a[k] = b[k]; return a; }

  var G = {};

  /* ---------- Натуральные числа ---------- */
  var RAZR = ['единиц', 'десятков', 'сотен', 'единиц тысяч', 'десятков тысяч', 'сотен тысяч', 'единиц миллионов', 'десятков миллионов'];
  G['m.place'] = function () {
    var len = rnd(6, 8), n = rnd(U.pow10(len - 1), U.pow10(len) - 1), p = rnd(0, len - 1);
    var d = Math.floor(n / U.pow10(p)) % 10;
    return T({ gen: 'm.place', key: 'pl' + n + p, q: 'Какая цифра стоит в разряде <b>' + RAZR[p] + '</b>?', big: N(n),
      answer: d, show: String(d), expect: 15,
      rule: 'Разряды считаем справа налево: единицы, десятки, сотни; потом единицы, десятки, сотни тысяч; потом миллионы.' });
  };
  G['m.write'] = function () {
    var mil = U.chance(0.7) ? rnd(1, 99) : 0;
    var th = U.chance(0.4) ? rnd(1, 9) : (U.chance(0.85) ? rnd(10, 999) : 0);
    var un = U.chance(0.3) ? rnd(1, 9) : (U.chance(0.85) ? rnd(10, 999) : 0);
    if (!mil && !th) th = rnd(10, 999);
    var parts = [];
    if (mil) parts.push(mil + ' млн');
    if (th) parts.push(th + ' тыс.');
    if (un) parts.push(String(un));
    var n = mil * 1e6 + th * 1e3 + un;
    return T({ gen: 'm.write', key: 'wr' + n, q: 'Запиши число цифрами', big: parts.join(' '), answer: n, show: N(n), expect: 25,
      rule: 'В каждом классе (единицы, тысячи, миллионы) по три разряда. Пустые разряды заполняем нулями: 3 млн 5 тыс. 7 = 3 005 007.' });
  };
  G['m.cmp'] = function () {
    var len = rnd(4, 7), a = rnd(U.pow10(len - 1), U.pow10(len) - 1), b, r = rnd(0, 9);
    if (r === 0) b = a;
    else if (r < 3) b = rnd(U.pow10(len - 2), U.pow10(len - 1) - 1) * 10 + rnd(0, 9);
    else {
      var s = String(a).split(''), i = rnd(1, s.length - 1), dg;
      do { dg = rnd(0, 9); } while (String(dg) === s[i]);
      s[i] = String(dg); b = Number(s.join(''));
    }
    if (U.chance(0.5)) { var t = a; a = b; b = t; }
    var ans = a > b ? '>' : a < b ? '<' : '=';
    return T({ gen: 'm.cmp', key: 'cm' + a + '_' + b, type: 'choice', q: 'Сравни числа', big: N(a) + ' <span class="gap">?</span> ' + N(b),
      options: ['<', '=', '>'], answer: ans, show: N(a) + ' ' + ans + ' ' + N(b), expect: 12,
      rule: 'Больше то число, в котором больше цифр. Если цифр поровну — сравниваем по разрядам слева направо.' });
  };
  G['m.round'] = function () {
    var n = rnd(1000, 999999), k = rnd(1, 3), names = ['', 'десятков', 'сотен', 'тысяч'];
    var a = Math.round(n / U.pow10(k)) * U.pow10(k);
    return T({ gen: 'm.round', key: 'rn' + n + k, q: 'Округли до <b>' + names[k] + '</b>', big: N(n), answer: a, show: N(a), expect: 20,
      rule: 'Смотрим на цифру справа от разряда округления: если 0–4, оставляем разряд как есть, если 5–9 — увеличиваем на 1. Цифры правее заменяем нулями.' });
  };
  G['m.count'] = function () {
    var n = rnd(10000, 9999999), k = rnd(1, 3), names = ['', 'десятков', 'сотен', 'тысяч'];
    var a = Math.floor(n / U.pow10(k));
    return T({ gen: 'm.count', key: 'ct' + n + k, q: 'Сколько всего <b>' + names[k] + '</b> в числе?', big: N(n), answer: a, show: N(a), expect: 20,
      rule: 'Чтобы узнать, сколько всего сотен, отбрось две последние цифры (45 678 → 456); десятков — одну, тысяч — три.' });
  };

  /* ---------- Сложение и вычитание ---------- */
  G['m.add'] = function () {
    var a = rnd(1000, 99999), b = U.chance(0.5) ? rnd(100, 9999) : rnd(1000, 99999), m = M();
    if (m) { var p = U.shuffle(mpair()); a = p[0]; b = p[1]; }
    return T({ gen: 'm.add', key: 'ad' + a + '_' + b, q: 'Вычисли', big: N(a) + ' + ' + N(b), answer: a + b, show: N(a + b), expect: m ? 20 : 35,
      rule: m ? ADD_M : 'Складываем столбиком: единицы под единицами, десятки под десятками; не забываем перенос в следующий разряд.' });
  };
  G['m.sub'] = function () {
    var a = U.chance(0.3) ? rnd(1, 9) * U.pow10(rnd(3, 5)) : rnd(10000, 999999), b = rnd(Math.floor(a / 10), a - 1), m = M();
    if (m) { var p = U.chance(0.25) ? [rnd(1, 9) * 100, rnd(11, 99)] : mpair(); a = p[0]; b = p[1]; }   // 500 − 37
    return T({ gen: 'm.sub', key: 'sb' + a + '_' + b, q: 'Вычисли', big: N(a) + MI + N(b), answer: a - b, show: N(a - b), expect: m ? 25 : 40,
      rule: m ? SUB_M : 'Вычитаем столбиком; если цифры не хватает, занимаем десяток у соседнего разряда. Проверка: разность + вычитаемое = уменьшаемое.' });
  };
  G['m.ratAdd'] = function () {
    var big = U.chance(0.4), base = big ? 1000 : 100;
    var a = big ? rnd(101, 899) : rnd(11, 89), c = base - a, b = big ? rnd(100, 999) : rnd(12, 98);
    var t = U.shuffle([a, b, c]);
    return T({ gen: 'm.ratAdd', key: 'ra' + t.join('_'), q: 'Вычисли удобным способом', big: t.join(' + '), answer: a + b + c, show: N(a + b + c), expect: 25,
      rule: 'Слагаемые можно менять местами. Сначала сложи те, что дают круглое число: ' + a + ' + ' + c + ' = ' + base + '.' });
  };
  G['m.addWord'] = function () {
    var a = rnd(300, 9999), b = rnd(100, a - 50), r = rnd(0, 4), q, ans;
    if (M()) { var p = mpair(); a = p[0]; b = p[1]; }
    if (r === 0) { q = 'Увеличь ' + N(a) + ' на ' + N(b); ans = a + b; }
    else if (r === 1) { q = 'Уменьши ' + N(a) + ' на ' + N(b); ans = a - b; }
    else if (r === 2) { q = 'На сколько ' + N(a) + ' больше, чем ' + N(b) + '?'; ans = a - b; }
    else if (r === 3) { q = 'Найди сумму чисел ' + N(a) + ' и ' + N(b); ans = a + b; }
    else { q = 'Найди разность чисел ' + N(a) + ' и ' + N(b); ans = a - b; }
    return T({ gen: 'm.addWord', key: 'aw' + r + a + '_' + b, q: q, big: '', answer: ans, show: N(ans), expect: 35,
      rule: '«Увеличь на» и «сумма» — сложение. «Уменьши на», «на сколько больше» и «разность» — вычитание.' });
  };

  /* ---------- Умножение и деление ---------- */
  G['m.mul1'] = function () {
    var a = rnd(102, 9999), b = rnd(2, 9), m = M(), r = rnd(0, 2);
    if (m && r === 0) { b = rnd(2, 9); a = rnd(11, b > 5 ? 39 : 99); }      // 47 · 4, 28 · 7
    else if (m && r === 1) a = rnd(2, 9) * U.pow10(rnd(2, 3));               // 700 · 8, 6 000 · 4
    else if (m) { a = rnd(11, 30) * 10; b = rnd(2, 5); }                     // 230 · 4
    return T({ gen: 'm.mul1', key: 'm1' + a + '_' + b, q: 'Вычисли', big: N(a) + X + b, answer: a * b, show: N(a * b), expect: m ? 25 : 35,
      rule: m ? 'Разложи на круглое и единицы и умножь каждое: 47 · 6 = 40 · 6 + 7 · 6 = 240 + 42 = 282. У круглых чисел умножь без нулей и допиши нули: 700 · 8 = 56 сотен = 5 600.'
        : 'Умножаем столбиком, начиная с единиц, и прибавляем перенос к следующему разряду.' });
  };
  G['m.mul2'] = function () {
    var a = rnd(12, 400), b = rnd(11, 99), m = M(), r = rnd(0, 2);
    if (m && r === 0) { a = rnd(11, 49); b = rnd(2, 5) * 10; }              // 23 · 30
    else if (m && r === 1) { a = rnd(2, 9) * 10; b = rnd(2, 9) * 10; }      // 40 · 70
    else if (m) { a = rnd(12, 19); b = rnd(11, 12); }                        // 14 · 12
    return T({ gen: 'm.mul2', key: 'm2' + a + '_' + b, q: 'Вычисли', big: a + X + b, answer: a * b, show: N(a * b), expect: m ? 30 : 60, idle: 60,
      rule: m ? 'Круглый множитель: умножь без нуля и допиши ноль (23 · 30 = 69 · 10 = 690). Число от 11 до 19 раскладывай: 14 · 12 = 14 · 10 + 14 · 2 = 140 + 28 = 168.'
        : 'Умножаем на единицы, потом на десятки (со сдвигом на один разряд влево) и складываем неполные произведения.' });
  };
  G['m.div1'] = function () {
    var d = rnd(2, 9), q = rnd(12, 999), m = M(), r = rnd(0, 2);
    if (m && r === 0) q = rnd(11, 20);                                       // 112 : 7 — таблица до 20
    else if (m && r === 1) q = rnd(2, 9) * U.pow10(rnd(1, 2));               // 5 600 : 8, 560 : 8
    else if (m) { d = rnd(2, 5); q = rnd(21, 49); }                          // 135 : 3
    return T({ gen: 'm.div1', key: 'd1' + q + '_' + d, q: 'Вычисли', big: N(q * d) + DV + d, answer: q, show: N(q), expect: m ? 25 : 40,
      rule: m ? 'Дели по частям: сначала круглое, потом остаток: 96 : 4 = 80 : 4 + 16 : 4 = 20 + 4 = 24. Круглые: 5 600 : 8 = 56 сотен : 8 = 7 сотен = 700. Проверка: частное · делитель = делимое.'
        : 'Делим уголком: находим первое неполное делимое, подбираем цифру частного, умножаем, вычитаем и сносим следующую цифру. Проверка: частное · делитель = делимое.' });
  };
  G['m.div2'] = function () {
    var d = rnd(11, 49), q = rnd(5, 99), m = M();
    if (m && U.chance(0.5)) { d = rnd(11, 20); q = rnd(2, 9); }               // 126 : 14
    else if (m) { d = rnd(2, 9) * 10; q = rnd(2, 9) * (U.chance(0.5) ? 10 : 1); } // 2 400 : 30, 240 : 30
    return T({ gen: 'm.div2', key: 'd2' + q + '_' + d, q: 'Вычисли', big: N(q * d) + DV + d, answer: q, show: String(q), expect: m ? 25 : 50, idle: 60,
      rule: m ? 'Подбери частное по таблице: 126 : 14 = 9, потому что 14 · 9 = 126. У круглых сначала зачеркни одинаковые нули: 2 400 : 30 = 240 : 3 = 80.'
        : 'Чтобы подобрать цифру частного, округли делитель: например, 23 ≈ 20. Проверка: частное · делитель = делимое.' });
  };
  G['m.rem'] = function () {
    var d = rnd(3, 9), q = M() ? rnd(2, 12) : rnd(5, 40), r = rnd(1, d - 1), a = q * d + r;
    return T({ gen: 'm.rem', key: 'rm' + a + '_' + d, type: 'fields', q: 'Раздели с остатком', big: a + DV + d,
      fields: [{ label: 'неполное частное', ans: q }, { label: 'остаток', ans: r }],
      show: a + DV + d + ' = ' + q + ' (ост. ' + r + ')', expect: 30,
      rule: 'Остаток всегда меньше делителя. Проверка: ' + q + X + d + ' + ' + r + ' = ' + a + '.' });
  };
  G['m.zeros'] = function () {
    var a = rnd(2, 9) * U.pow10(rnd(1, 2)), b = rnd(2, 9) * U.pow10(rnd(1, 2)), p = a * b;
    if (U.chance(0.5)) return T({ gen: 'm.zeros', key: 'zm' + a + '_' + b, q: 'Вычисли', big: N(a) + X + N(b), answer: p, show: N(p), expect: 20,
      rule: 'Умножь числа без нулей, а потом допиши справа столько нулей, сколько их в обоих множителях вместе.' });
    return T({ gen: 'm.zeros', key: 'zd' + p + '_' + b, q: 'Вычисли', big: N(p) + DV + N(b), answer: a, show: N(a), expect: 25,
      rule: 'Сначала зачеркни одинаковое число нулей в делимом и делителе, потом дели.' });
  };
  G['m.ratMul'] = function () {
    var pr = pick([[25, 4], [125, 8], [50, 2], [20, 5], [4, 25], [5, 20]]), y = rnd(11, 99);
    var t = U.shuffle([pr[0], y, pr[1]]), ans = pr[0] * pr[1] * y;
    return T({ gen: 'm.ratMul', key: 'rmu' + t.join('_'), q: 'Вычисли удобным способом', big: t.join(X), answer: ans, show: N(ans), expect: 25,
      rule: 'Множители можно менять местами. Сначала перемножь ' + pr[0] + X + pr[1] + ' = ' + pr[0] * pr[1] + '.' });
  };
  G['m.distrib'] = function () {
    var a = rnd(11, 89), b = 100 - a, c = rnd(2, 40);
    return T({ gen: 'm.distrib', key: 'ds' + a + '_' + c, q: 'Вычисли удобным способом', big: a + X + c + ' + ' + b + X + c,
      answer: 100 * c, show: '(' + a + ' + ' + b + ')' + X + c + ' = ' + N(100 * c), expect: 30,
      rule: 'Распределительное свойство: a · c + b · c = (a + b) · c. Вынеси общий множитель ' + c + ' за скобки.' });
  };

  /* ---------- Порядок действий, степень ---------- */
  var ORDER = [
    function () { var a = rnd(10, 99), b = rnd(2, 12), c = rnd(2, 12); return [a + ' + ' + b + X + c, a + b * c]; },
    function () {
      var a = rnd(5, 40), b = rnd(5, 40), c = rnd(2, 9);
      if (M()) { var s = rnd(2, 8) * 10; a = rnd(5, s - 5); b = s - a; }    // в скобках выходит круглое: (27 + 13) · 6
      return ['(' + a + ' + ' + b + ')' + X + c, (a + b) * c];
    },
    function () {
      var a = rnd(5, 15), b = rnd(5, 15), c = rnd(2, 9), d = rnd(2, 9);
      if (a * b < c * d) { var t = a; a = c; c = t; t = b; b = d; d = t; }
      return [a + X + b + MI + c + X + d, a * b - c * d];
    },
    function () { var c = rnd(2, 9), k = rnd(2, 12), a = rnd(k + 1, 99); return [a + MI + c * k + DV + c, a - k]; },
    function () { var c = rnd(2, 9), k = rnd(2, 15), b = rnd(5, 50), d = rnd(1, 50); return ['(' + (b + c * k) + MI + b + ')' + DV + c + ' + ' + d, k + d]; },
    function () {
      var a = rnd(2, 9), b = rnd(5, 30), c = rnd(5, 30), d = rnd(1, a * (b + c) - 1);
      if (M()) { b = rnd(5, 25); c = (rnd(1, 5) * 10 - b % 10) || 10; d = rnd(1, Math.min(60, a * (b + c) - 1)); }   // в скобках круглое: 6 · (17 + 13) − 45
      return [a + X + '(' + b + ' + ' + c + ')' + MI + d, a * (b + c) - d];
    },
    function () { var b = rnd(2, 9), k = rnd(2, 12), c = rnd(2, 9), d = rnd(2, 9); return [b * k + DV + b + ' + ' + c + X + d, k + c * d]; },
    function () { var a = M() ? rnd(14, 50) * 10 : rnd(140, 500), b = rnd(2, 9), c = rnd(2, 9), e = rnd(10, 50); return [a + MI + '(' + b + X + c + ' + ' + e + ')', a - (b * c + e)]; }
  ];
  G['m.order'] = function () {
    var r = pick(ORDER)();
    return T({ gen: 'm.order', key: 'or' + r[0], q: 'Найди значение выражения', big: r[0], answer: r[1], show: String(r[1]), expect: 40,
      rule: 'Порядок действий: сначала действия в скобках, потом умножение и деление (слева направо), потом сложение и вычитание (слева направо).' });
  };
  G['m.pow'] = function () {
    var r = rnd(0, 4), s, v, a, b;
    if (r === 0) { a = rnd(2, 15); s = a + '<sup>2</sup>'; v = a * a; }
    else if (r === 1) { a = rnd(2, 6); s = a + '<sup>3</sup>'; v = a * a * a; }
    else if (r === 2) { a = rnd(2, 6); s = '10<sup>' + a + '</sup>'; v = U.pow10(a); }
    else if (r === 3) { a = rnd(3, 8); s = '2<sup>' + a + '</sup>'; v = Math.pow(2, a); }
    else { a = rnd(2, 9); b = rnd(2, 9); s = a + '<sup>2</sup> + ' + b + '<sup>2</sup>'; v = a * a + b * b; }
    return T({ gen: 'm.pow', key: 'pw' + s, q: 'Вычисли', big: s, answer: v, show: N(v), expect: 20,
      rule: 'Степень — произведение одинаковых множителей: 5² = 5 · 5 = 25, 2³ = 2 · 2 · 2 = 8. Степень вычисляют раньше умножения и сложения.' });
  };
  G['m.value'] = function () {
    var k = rnd(2, 9), v = rnd(3, 15), b = rnd(1, k * v - 1), plus = U.chance(0.4);
    var ans = plus ? k * v + b : k * v - b;
    return T({ gen: 'm.value', key: 'vl' + k + v + b + plus, q: 'Найди значение выражения при ' + x + ' = ' + v,
      big: k + X + x + (plus ? ' + ' : MI) + b, answer: ans, show: String(ans), expect: 25,
      rule: 'Подставь число вместо буквы и выполни действия по порядку: ' + k + X + v + (plus ? ' + ' : MI) + b + ' = ' + ans + '.' });
  };

  /* ---------- Уравнения ---------- */
  G['m.eq'] = function () {
    var t = rnd(0, 8), v, a, s, m = M(), p = U.shuffle(mpair());
    if (t === 0) { v = m ? p[0] : rnd(100, 999); a = m ? p[1] : rnd(100, 999); s = x + ' + ' + a + ' = ' + (v + a); }
    else if (t === 1) { v = m ? p[0] : rnd(100, 999); a = m ? p[1] : rnd(100, 999); s = a + ' + ' + x + ' = ' + (v + a); }
    else if (t === 2) { v = rnd(200, 999); a = rnd(50, v - 1); if (m) { p = mpair(); v = p[0]; a = p[1]; } s = x + MI + a + ' = ' + (v - a); }
    else if (t === 3) { a = rnd(200, 999); v = rnd(20, a - 1); if (m) { p = mpair(); a = p[0]; v = p[1]; } s = a + MI + x + ' = ' + (a - v); }
    else if (t === 4) { a = m ? rnd(2, 9) : rnd(2, 12); v = m ? rnd(2, 20) : rnd(5, 99); s = a + X + x + ' = ' + a * v; }
    else if (t === 5) { a = rnd(2, 9); var b = m ? rnd(2, 20) : rnd(5, 99); v = a * b; s = x + DV + a + ' = ' + b; }
    else if (t === 6) { v = rnd(2, 12); var bb = rnd(3, 30); s = v * bb + DV + x + ' = ' + bb; }
    else if (t === 7) { var k = rnd(2, 9), m = rnd(1, 50); v = rnd(2, 20); s = k + x + ' + ' + m + ' = ' + (k * v + m); }
    else { var k1 = rnd(2, 9), k2 = rnd(2, 9); v = rnd(2, 15); s = k1 + x + ' + ' + k2 + x + ' = ' + (k1 + k2) * v; }
    return T({ gen: 'm.eq', key: 'eq' + s, q: 'Реши уравнение. Чему равен ' + x + '?', big: s, answer: v, show: x + ' = ' + v, expect: 40,
      rule: 'Неизвестное слагаемое = сумма − известное слагаемое. Неизвестное вычитаемое = уменьшаемое − разность. Неизвестное уменьшаемое = разность + вычитаемое. Неизвестный множитель = произведение : известный множитель. Обязательно сделай проверку.' });
  };

  /* ---------- Текстовые задачи ---------- */
  var NAMES = ['Маша', 'Петя', 'Саша', 'Оля', 'Дима', 'Катя', 'Ваня', 'Лиза', 'Артём', 'Настя'];
  var NAMES_GEN = { 'Маша': 'Маши', 'Петя': 'Пети', 'Саша': 'Саши', 'Оля': 'Оли', 'Дима': 'Димы', 'Катя': 'Кати', 'Ваня': 'Вани', 'Лиза': 'Лизы', 'Артём': 'Артёма', 'Настя': 'Насти' };
  var MOVERS = [['Пешеход', 'шёл', 3, 6, 0], ['Велосипедист', 'ехал', 10, 18, 0], ['Автомобиль', 'ехал', 50, 90, 0], ['Поезд', 'шёл', 60, 110, 0], ['Лодка', 'плыла', 8, 20, 1]];
  G['m.textMove'] = function () {
    var m = pick(MOVERS), v = rnd(m[2], m[3]), t = rnd(2, 6), r = rnd(0, 4), q, ans, la = m[4] ? 'а' : '', on = m[4] ? 'она' : 'он';
    if (M() && m[2] >= 50) v = rnd(m[2] / 10, Math.floor(m[3] / 10)) * 10; // в уме: машина 70 км/ч, а не 73
    var rule = 'Расстояние = скорость · время; скорость = расстояние : время; время = расстояние : скорость.';
    if (r === 0) { q = m[0] + ' ' + m[1] + ' ' + t + ' ч со скоростью ' + v + ' км/ч. Какое расстояние (в км) ' + on + ' преодолел' + la + '?'; ans = v * t; }
    else if (r === 1) { q = m[0] + ' за ' + t + ' ч преодолел' + la + ' ' + v * t + ' км. С какой скоростью (в км/ч) ' + on + ' ' + m[1] + '?'; ans = v; }
    else if (r === 2) { q = m[0] + ' ' + m[1] + ' со скоростью ' + v + ' км/ч и преодолел' + la + ' ' + v * t + ' км. Сколько часов ' + on + ' был' + la + ' в пути?'; ans = t; }
    else if (r === 3) {
      var c1 = rnd(10, 18), c2 = rnd(10, 18);
      q = 'Из двух сёл навстречу друг другу одновременно выехали два велосипедиста. Скорость одного ' + c1 + ' км/ч, другого ' + c2 + ' км/ч. Расстояние между сёлами ' + (c1 + c2) * t + ' км. Через сколько часов они встретятся?';
      ans = t; rule = 'При движении навстречу скорости складываются (скорость сближения). Время встречи = расстояние : скорость сближения.';
    } else {
      var a1 = M() ? rnd(5, 9) * 10 : rnd(50, 90), a2 = M() ? rnd(5, 9) * 10 : rnd(50, 90);
      q = 'Из одного посёлка в противоположных направлениях одновременно выехали две машины со скоростями ' + a1 + ' км/ч и ' + a2 + ' км/ч. Какое расстояние (в км) будет между ними через ' + t + ' ч?';
      ans = (a1 + a2) * t; rule = 'При движении в противоположных направлениях скорости складываются (скорость удаления). Расстояние = скорость удаления · время.';
    }
    return T({ gen: 'm.textMove', key: 'tm' + q, q: q, big: '', answer: ans, show: N(ans), expect: 60, idle: 90, rule: rule, text: true });
  };
  var GOODS = [['тетрадь', 'тетради', 'тетрадей', 20, 60], ['ручка', 'ручки', 'ручек', 15, 90], ['карандаш', 'карандаша', 'карандашей', 10, 40],
    ['альбом', 'альбома', 'альбомов', 60, 200], ['книга', 'книги', 'книг', 200, 600], ['мяч', 'мяча', 'мячей', 300, 900],
    ['булочка', 'булочки', 'булочек', 20, 60], ['шоколадка', 'шоколадки', 'шоколадок', 50, 120]];
  function g(it, n) { return n + ' ' + U.plural(n, it[0], it[1], it[2]); }
  // цена товара; в уме — круглая: 35 руб., 450 руб.
  function price(it) {
    if (!M()) return rnd(it[3], it[4]);
    var st = it[4] > 150 ? 50 : 5;
    return rnd(Math.ceil(it[3] / st), Math.floor(it[4] / st)) * st;
  }
  G['m.textBuy'] = function () {
    var it = pick(GOODS), p = price(it), n = rnd(2, 9), r = rnd(0, 4), nm = pick(NAMES), q, ans, rule = 'Стоимость = цена · количество; цена = стоимость : количество; количество = стоимость : цена.';
    if (r === 0) { q = '1 ' + it[0] + ' стоит ' + p + ' руб. Сколько рублей стоят ' + g(it, n) + '?'; ans = p * n; }
    else if (r === 1) { q = 'За ' + g(it, n) + ' заплатили ' + p * n + ' руб. Сколько рублей стоит 1 ' + it[0] + '?'; ans = p; }
    else if (r === 2) {
      var money = Math.ceil((p * n + 1) / 100) * 100 + pick([0, 100, 400]);
      q = 'У ' + NAMES_GEN[nm] +
        ' было ' + money + ' руб. Купили ' + g(it, n) + ' по ' + p + ' руб. Сколько рублей сдачи получили?';
      ans = money - p * n; rule = 'Сначала найди стоимость покупки (цена · количество), потом вычти её из имевшихся денег.';
    } else if (r === 3) {
      var it2 = pick(GOODS.filter(function (z) { return z !== it; })), p2 = price(it2), n2 = rnd(2, 6);
      q = 'Купили ' + g(it, n) + ' по ' + p + ' руб. и ' + g(it2, n2) + ' по ' + p2 + ' руб. Сколько рублей стоит вся покупка?';
      ans = p * n + p2 * n2; rule = 'Найди стоимость каждой покупки отдельно (цена · количество) и сложи.';
    } else {
      var have = p * n + rnd(0, p - 1);
      q = 'Сколько ' + it[2] + ' по ' + p + ' руб. можно купить на ' + have + ' руб.?';
      ans = n; rule = 'Раздели деньги на цену. Если получился остаток, его не хватит ещё на одну штуку — берём только целую часть.';
    }
    return T({ gen: 'm.textBuy', key: 'tb' + q, q: q, big: '', answer: ans, show: N(ans), expect: 60, idle: 90, rule: rule, text: true });
  };
  G['m.textWork'] = function () {
    var r = rnd(0, 5), q, ans, rule, k, t, a, b, m = M(), kmax = m ? 20 : 25;
    var det = function (n) { return n + ' ' + U.plural(n, 'деталь', 'детали', 'деталей'); };
    if (r === 0) { k = rnd(6, kmax); t = rnd(3, 8); q = 'Мастер делает ' + det(k) + ' в час. Сколько деталей он сделает за ' + t + ' ч?'; ans = k * t; rule = 'Работа = производительность · время.'; }
    else if (r === 1) { k = rnd(6, kmax); t = rnd(3, 8); q = 'За ' + t + ' ч рабочий сделал ' + det(k * t) + '. Сколько деталей он делал за 1 час?'; ans = k; rule = 'Производительность = работа : время.'; }
    else if (r === 2) { k = m ? rnd(5, 20) : rnd(5, 30); t = m ? rnd(2, 9) : rnd(4, 12); q = 'Насос перекачивает ' + k + ' л воды в минуту. За сколько минут он перекачает ' + k * t + ' л?'; ans = t; rule = 'Время = работа : производительность.'; }
    else if (r === 3) { a = M() ? rnd(2, 15) * 10 : rnd(20, 150); k = rnd(2, 5); q = 'Первая бригада собрала ' + a + ' кг яблок, а вторая — в ' + k + ' раза больше. Сколько килограммов собрали обе бригады вместе?'; ans = a + a * k; rule = '«В ' + k + ' раза больше» — умножаем на ' + k + '. Потом складываем, сколько собрали обе бригады.'; }
    else if (r === 4) { a = rnd(15, 90); b = rnd(5, 40); q = 'В одном ящике ' + a + ' кг груш, а в другом на ' + b + ' кг больше. Сколько килограммов груш в двух ящиках?'; ans = a + a + b; rule = '«На ' + b + ' больше» — прибавляем ' + b + '. Сначала найди, сколько во втором ящике, потом сложи.'; }
    else { a = rnd(6, 40); k = rnd(2, 6); q = 'У Пети ' + a + ' ' + U.plural(a, 'марка', 'марки', 'марок') + ', а у Саши в ' + k + ' раза больше. На сколько марок у Саши больше, чем у Пети?'; ans = a * k - a; rule = 'Сначала найди, сколько марок у Саши (умножение), потом — на сколько больше (вычитание).'; }
    return T({ gen: 'm.textWork', key: 'tw' + q, q: q, big: '', answer: ans, show: N(ans), expect: 60, idle: 90, rule: rule, text: true });
  };

  /* ---------- Геометрия и величины ---------- */
  G['m.perim'] = function () {
    var r = rnd(0, 3), a = rnd(3, 30), b = rnd(3, 30), q, ans;
    if (r === 0) { q = 'Найди периметр прямоугольника со сторонами ' + a + ' см и ' + b + ' см (в см).'; ans = 2 * (a + b); }
    else if (r === 1) { q = 'Найди периметр квадрата со стороной ' + a + ' см (в см).'; ans = 4 * a; }
    else if (r === 2) { q = 'Периметр прямоугольника ' + 2 * (a + b) + ' см, одна его сторона ' + a + ' см. Найди другую сторону (в см).'; ans = b; }
    else { q = 'Периметр квадрата ' + 4 * a + ' см. Найди его сторону (в см).'; ans = a; }
    return T({ gen: 'm.perim', key: 'pe' + q, q: q, big: '', answer: ans, show: ans + ' см', expect: 35, text: true,
      rule: 'Периметр — сумма длин всех сторон. Прямоугольник: P = 2 · (a + b). Квадрат: P = 4 · a.' });
  };
  G['m.area'] = function () {
    var r = rnd(0, 3), a = rnd(2, 25), b = rnd(2, 25), q, ans, u = ' см²';
    if (M()) { a = rnd(2, 20); b = rnd(2, 9); if (U.chance(0.5)) { var t = a; a = b; b = t; } } // одна сторона до 9: 14 · 6
    if (r === 0) { q = 'Найди площадь прямоугольника со сторонами ' + a + ' см и ' + b + ' см (в см²).'; ans = a * b; }
    else if (r === 1) { a = rnd(2, 15); q = 'Найди площадь квадрата со стороной ' + a + ' см (в см²).'; ans = a * a; }
    else if (r === 2) { q = 'Площадь прямоугольника ' + a * b + ' см², одна сторона ' + a + ' см. Найди другую сторону (в см).'; ans = b; u = ' см'; }
    else { a = rnd(2, 9); q = 'Сколько квадратных сантиметров в ' + a + ' дм²?'; ans = a * 100; }
    return T({ gen: 'm.area', key: 'ar' + q, q: q, big: '', answer: ans, show: ans + u, expect: 35, text: true,
      rule: 'Площадь прямоугольника S = a · b, квадрата S = a · a. Сторона = площадь : другая сторона. 1 дм² = 100 см², 1 м² = 100 дм².' });
  };
  G['m.vol'] = function () {
    var r = rnd(0, 2), a = rnd(2, 12), b = rnd(2, 12), c = rnd(2, 10), q, ans, m = M();
    if (m) { a = rnd(2, 10); b = rnd(2, 6); c = pick([2, 3, 4, 5, 10]); }
    if (r === 0) { q = 'Найди объём прямоугольного параллелепипеда с измерениями ' + a + ' см, ' + b + ' см и ' + c + ' см (в см³).'; ans = a * b * c; }
    else if (r === 1) { a = m ? pick([2, 3, 4, 5, 10]) : rnd(2, 10); q = 'Найди объём куба с ребром ' + a + ' см (в см³).'; ans = a * a * a; }
    else { q = 'Объём аквариума в форме прямоугольного параллелепипеда ' + a * b * c + ' дм³. Длина ' + a + ' дм, ширина ' + b + ' дм. Найди высоту (в дм).'; ans = c; }
    return T({ gen: 'm.vol', key: 'vo' + q, q: q, big: '', answer: ans, show: N(ans), expect: 45, text: true,
      rule: 'Объём параллелепипеда V = a · b · c, куба V = a · a · a. Высота = объём : (длина · ширина).' });
  };
  G['m.angle'] = function () {
    if (U.chance(0.5)) {
      var deg = U.chance(0.2) ? 90 : U.chance(0.15) ? 180 : (U.chance(0.5) ? rnd(5, 89) : rnd(91, 179));
      var ans = deg < 90 ? 'острый' : deg === 90 ? 'прямой' : deg < 180 ? 'тупой' : 'развёрнутый';
      return T({ gen: 'm.angle', key: 'an' + deg, type: 'choice', q: 'Какой это угол?', big: deg + '°',
        options: ['острый', 'прямой', 'тупой', 'развёрнутый'], answer: ans, show: deg + '° — ' + ans, expect: 10,
        rule: 'Острый угол меньше 90°, прямой равен 90°, тупой больше 90°, но меньше 180°, развёрнутый равен 180°.' });
    }
    var q, a2;
    if (U.chance(0.5)) {
      var tot = rnd(40, 170), p = rnd(10, tot - 10);
      q = 'Луч OC делит угол AOB на два угла. ∠AOB = ' + tot + '°, ∠AOC = ' + p + '°. Найди ∠COB (в градусах).'; a2 = tot - p;
    } else {
      var p2 = rnd(10, 170);
      q = 'Угол AOC развёрнутый, ∠AOB = ' + p2 + '°. Найди ∠BOC (в градусах).'; a2 = 180 - p2;
    }
    return T({ gen: 'm.angle', key: 'an' + q, q: q, big: '', answer: a2, show: a2 + '°', expect: 35, text: true,
      rule: 'Если луч делит угол на две части, сумма частей равна всему углу. Развёрнутый угол равен 180°.' });
  };
  var UNITS = [['м', 'см', 100], ['дм', 'см', 10], ['км', 'м', 1000], ['м', 'мм', 1000], ['см', 'мм', 10], ['кг', 'г', 1000],
    ['т', 'кг', 1000], ['ц', 'кг', 100], ['ч', 'мин', 60], ['мин', 'с', 60], ['сут.', 'ч', 24], ['м²', 'дм²', 100],
    ['дм²', 'см²', 100], ['м³', 'дм³', 1000], ['л', 'мл', 1000], ['год', 'мес.', 12]];
  G['m.units'] = function () {
    var u = pick(UNITS), n = rnd(2, 9), r = rnd(0, 2), q, ans;
    if (r === 0) { q = n + ' ' + u[0] + ' = ? ' + u[1]; ans = n * u[2]; }
    else if (r === 1) { var m = rnd(1, u[2] - 1); q = n + ' ' + u[0] + ' ' + m + ' ' + u[1] + ' = ? ' + u[1]; ans = n * u[2] + m; }
    else { q = n * u[2] + ' ' + u[1] + ' = ? ' + u[0]; ans = n; }
    return T({ gen: 'm.units', key: 'un' + q, q: 'Переведи единицы', big: q, answer: ans, show: q.replace('?', N(ans)), expect: 25,
      rule: '1 ' + u[0] + ' = ' + u[2] + ' ' + u[1] + '.' });
  };

  /* ---------- Делимость ---------- */
  var DIVR = { 2: 'на 2 делятся числа, оканчивающиеся чётной цифрой (0, 2, 4, 6, 8)', 3: 'на 3 делятся числа, у которых сумма цифр делится на 3',
    5: 'на 5 делятся числа, оканчивающиеся на 0 или 5', 9: 'на 9 делятся числа, у которых сумма цифр делится на 9', 10: 'на 10 делятся числа, оканчивающиеся на 0' };
  G['m.divTest'] = function () {
    var d = pick([2, 3, 5, 9, 10]), yes, opts = [];
    do { yes = rnd(100, 9999); } while (yes % d !== 0);
    while (opts.length < 3) {
      var n = rnd(100, 9999);
      if (d === 9 && U.chance(0.5)) n = n - n % 3; // делится на 3, но не на 9 — ловушка
      if (n % d !== 0 && opts.indexOf(n) < 0) opts.push(n);
    }
    var all = U.shuffle(opts.concat(yes)).map(String);
    return T({ gen: 'm.divTest', key: 'dt' + d + yes, type: 'choice', q: 'Какое число делится на ' + d + ' без остатка?', big: '',
      options: all, answer: String(yes), show: String(yes), expect: 25, rule: 'Признак делимости: ' + DIVR[d] + '.' });
  };
  var PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97];
  var TRICKY = [21, 27, 33, 39, 49, 51, 57, 63, 69, 77, 81, 87, 91, 93, 15, 25, 35, 45, 55, 65, 85, 95, 99, 1];
  G['m.prime'] = function () {
    var findPrime = U.chance(0.6), a, opts;
    if (findPrime) { a = pick(PRIMES.slice(4)); opts = U.sample(TRICKY.filter(function (z) { return z !== 1; }), 3).concat(a); }
    else { a = pick(TRICKY); opts = U.sample(PRIMES.slice(3), 3).concat(a); }
    return T({ gen: 'm.prime', key: 'pr' + a + findPrime, type: 'choice', q: findPrime ? 'Какое из чисел простое?' : 'Какое из чисел НЕ является простым?', big: '',
      options: U.shuffle(opts).map(String), answer: String(a), show: String(a), expect: 25,
      rule: 'Простое число делится только на 1 и на само себя (2, 3, 5, 7, 11, 13…). Составное имеет и другие делители (91 = 7 · 13). Число 1 — ни простое, ни составное.' });
  };
  G['m.digitStar'] = function () {
    var len = rnd(3, 4), ds, pos, star, s;
    do {
      ds = []; for (var i = 0; i < len; i++) ds.push(i === 0 ? rnd(1, 9) : rnd(0, 9));
      pos = rnd(1, len - 1);
      s = ds.reduce(function (z, v, i) { return i === pos ? z : z + v; }, 0);
      star = (9 - s % 9) % 9;
    } while (star === 0);
    ds[pos] = '*';
    return T({ gen: 'm.digitStar', key: 'st' + ds.join(''), q: 'Какую цифру поставить вместо *, чтобы число делилось на 9?', big: ds.join(''),
      answer: star, show: String(star), expect: 30, rule: 'Число делится на 9, если сумма его цифр делится на 9. Сумма известных цифр — ' + s + ', до кратного 9 не хватает ' + star + '.' });
  };
  G['m.multiple'] = function () {
    var k = rnd(3, 15), q, ans;
    if (U.chance(0.6)) { var n = rnd(20, 200); q = 'Найди наименьшее число, кратное ' + k + ', которое больше ' + n + '.'; ans = (Math.floor(n / k) + 1) * k; }
    else { q = 'Найди наибольшее двузначное число, кратное ' + k + '.'; ans = Math.floor(99 / k) * k; }
    return T({ gen: 'm.multiple', key: 'mu' + q, q: q, big: '', answer: ans, show: String(ans), expect: 35, text: true,
      rule: 'Кратное числа ' + k + ' делится на ' + k + ' без остатка: ' + k + ', ' + 2 * k + ', ' + 3 * k + '…' });
  };
  G['m.divCount'] = function () {
    var n = pick([6, 8, 9, 10, 12, 14, 15, 16, 18, 20, 21, 24, 28, 30, 36]), list = [];
    for (var i = 1; i <= n; i++) if (n % i === 0) list.push(i);
    return T({ gen: 'm.divCount', key: 'dc' + n, q: 'Сколько делителей у числа ' + n + '? (считай и 1, и само число)', big: '', answer: list.length,
      show: list.length + ' <span class="muted">(' + list.join(', ') + ')</span>', expect: 30, text: true,
      rule: 'Делитель — число, на которое данное делится без остатка. Ищи парами: 1 и ' + n + ', 2 и ' + n / 2 + '…' });
  };

  /* ---------- Обыкновенные дроби ---------- */
  G['m.fracPart'] = function () {
    var d = rnd(2, 10), n = rnd(1, d - 1), k = rnd(2, 15), W = d * k, ans = n * k, ctx = rnd(0, 2), q;
    if (ctx === 0) q = 'Найди ' + F(n, d) + ' от числа ' + W + '.';
    else if (ctx === 1) q = 'В классе ' + W + ' учеников, ' + F(n, d) + ' из них занимаются спортом. Сколько учеников занимаются спортом?';
    else q = 'Длина дороги ' + W + ' км. Отремонтировали ' + F(n, d) + ' дороги. Сколько километров отремонтировали?';
    return T({ gen: 'm.fracPart', key: 'fp' + n + d + W + ctx, q: q, big: '', answer: ans, show: String(ans), expect: 35, text: true,
      rule: 'Чтобы найти часть от числа, раздели число на знаменатель и умножь на числитель: ' + W + ' : ' + d + X + n + ' = ' + ans + '.' });
  };
  G['m.fracWhole'] = function () {
    var d = rnd(2, 10), n = rnd(1, d - 1), k = rnd(2, 12), part = n * k, ans = d * k;
    return T({ gen: 'm.fracWhole', key: 'fw' + n + d + part, q: F(n, d) + ' числа равны ' + part + '. Найди всё число.', big: '', answer: ans,
      show: String(ans), expect: 35, text: true,
      rule: 'Чтобы найти число по его части, раздели часть на числитель и умножь на знаменатель: ' + part + ' : ' + n + X + d + ' = ' + ans + '.' });
  };
  G['m.fracCmp'] = function () {
    var r = rnd(0, 2), a, b, va, vb, s;
    if (r === 0) { var d = rnd(3, 15); a = [rnd(1, 2 * d), d]; b = [rnd(1, 2 * d), d]; }
    else if (r === 1) { var n = rnd(1, 9); a = [n, rnd(n + 1, 15)]; b = [n, rnd(n + 1, 15)]; }
    else { var d2 = rnd(3, 12); a = [rnd(1, 2 * d2), d2]; b = [1, 1]; }
    va = a[0] / a[1]; vb = b[0] / b[1];
    s = va > vb + 1e-12 ? '>' : va < vb - 1e-12 ? '<' : '=';
    var bs = r === 2 ? '1' : F(b[0], b[1]);
    return T({ gen: 'm.fracCmp', key: 'fc' + a + b, type: 'choice', q: 'Сравни', big: F(a[0], a[1]) + ' <span class="gap">?</span> ' + bs,
      options: ['<', '=', '>'], answer: s, show: F(a[0], a[1]) + ' ' + s + ' ' + bs, expect: 15,
      rule: 'При одинаковых знаменателях больше та дробь, у которой больше числитель. При одинаковых числителях больше та, у которой знаменатель меньше. Правильная дробь меньше 1, неправильная — больше или равна 1.' });
  };
  G['m.fracPic'] = function () {
    var d = rnd(2, 12), n = rnd(1, d - 1), w = 280, h = 46, cw = w / d, svg = '<svg class="fpic" viewBox="0 0 ' + (w + 4) + ' ' + (h + 4) + '">';
    var shaded = U.sample(Array.from({ length: d }, function (_, i) { return i; }), n);
    for (var i = 0; i < d; i++) svg += '<rect x="' + (2 + i * cw) + '" y="2" width="' + cw + '" height="' + h + '" class="' + (shaded.indexOf(i) >= 0 ? 'on' : 'off') + '"/>';
    svg += '</svg>';
    return T(ext({ gen: 'm.fracPic', key: 'fpic' + n + d, q: 'Какая часть полоски закрашена? Запиши дробью.', big: '', visual: svg,
      show: F(n, d), expect: 20, rule: 'Знаменатель — на сколько равных частей разделили целое (' + d + '), числитель — сколько частей взяли (' + n + ').' }, frac(n, d)));
  };
  G['m.fracType'] = function () {
    var d = rnd(2, 12), n = U.chance(0.5) ? rnd(1, d - 1) : rnd(d, 2 * d), ans = n < d ? 'правильная' : 'неправильная';
    return T({ gen: 'm.fracType', key: 'ft' + n + d, type: 'choice', q: 'Какая это дробь?', big: F(n, d), options: ['правильная', 'неправильная'],
      answer: ans, show: ans, expect: 10, rule: 'Правильная дробь — числитель меньше знаменателя (она меньше 1). Неправильная — числитель больше знаменателя или равен ему.' });
  };
  G['m.fracMain'] = function () {
    var d = rnd(2, 9), n = rnd(1, d - 1), k = rnd(2, 6), up = U.chance(0.5), big, ans;
    var G2 = '<span class="gap">?</span>';
    if (up) { big = F(n, d) + ' = ' + F(G2, d * k); ans = n * k; } else { big = F(n, d) + ' = ' + F(n * k, G2); ans = d * k; }
    return T({ gen: 'm.fracMain', key: 'fm' + n + d + k + up, q: 'Найди пропущенное число', big: big, answer: ans, show: F(n, d) + ' = ' + F(n * k, d * k), expect: 20,
      rule: 'Основное свойство дроби: если числитель и знаменатель умножить на одно и то же число, дробь не изменится.' });
  };
  G['m.fracReduce'] = function () {
    var d = rnd(2, 12), n = rnd(1, d - 1); while (U.gcd(n, d) !== 1) n = rnd(1, d - 1);
    var k = rnd(2, 9);
    return T(ext({ gen: 'm.fracReduce', key: 'fr' + n + d + k, q: 'Сократи дробь', big: F(n * k, d * k), show: F(n, d), expect: 25,
      rule: 'Раздели числитель и знаменатель на их общий делитель (здесь на ' + k + '). Дробь сокращена до конца, если у числителя и знаменателя нет общих делителей, кроме 1.' }, frac(n, d, 'reduced')));
  };
  function coprime(d) { var r; do { r = rnd(1, d - 1); } while (U.gcd(r, d) !== 1); return r; }
  G['m.toMixed'] = function () {
    var d = rnd(2, 9), w = rnd(1, 6), r = coprime(d), n = w * d + r;
    return T(ext({ gen: 'm.toMixed', key: 'tmx' + n + d, q: 'Выдели целую часть', big: F(n, d), show: U.mixedHTML(n, d), expect: 25,
      rule: 'Раздели числитель на знаменатель: частное — целая часть (' + w + '), остаток — новый числитель (' + r + '), знаменатель тот же.' }, frac(n, d, 'mixed')));
  };
  G['m.toImproper'] = function () {
    var d = rnd(2, 9), w = rnd(1, 6), r = coprime(d), n = w * d + r;
    return T(ext({ gen: 'm.toImproper', key: 'tim' + n + d, q: 'Запиши в виде неправильной дроби', big: w + F(r, d), show: F(n, d), expect: 25,
      rule: 'Умножь целую часть на знаменатель и прибавь числитель: ' + w + X + d + ' + ' + r + ' = ' + n + '. Знаменатель тот же.' }, frac(n, d, 'improper')));
  };
  G['m.fracDivision'] = function () {
    var b = rnd(2, 15), a = rnd(1, 3 * b);
    return T(ext({ gen: 'm.fracDivision', key: 'fd' + a + b, q: 'Запиши частное в виде дроби', big: a + DV + b, show: F(a, b), expect: 15,
      rule: 'Частное двух чисел можно записать дробью: делимое — в числитель, делитель — в знаменатель (a : b = a/b).' }, frac(a, b)));
  };

  /* ---------- Действия с дробями ---------- */
  function fop(id, key, big, n, d, rule, expect) { return T(ext({ gen: id, key: key, q: 'Вычисли', big: big, show: U.mixedHTML(n, d), expect: expect || 30, rule: rule }, frac(n, d))); }
  G['m.fracAddSame'] = function () {
    var d = rnd(3, 15), a = rnd(1, d - 1), b = rnd(1, d - 1), sub = U.chance(0.5);
    if (sub && a < b) { var t = a; a = b; b = t; }
    if (sub && a === b) a = Math.min(d - 1, a + 1), b = Math.max(1, b - 1);
    return fop('m.fracAddSame', 'fs' + a + b + d + sub, F(a, d) + (sub ? MI : ' + ') + F(b, d), sub ? a - b : a + b, d,
      'При одинаковых знаменателях складываем (вычитаем) числители, а знаменатель оставляем тот же. Ответ сократи и выдели целую часть, если можно.');
  };
  var DENS = [2, 3, 4, 5, 6, 8, 9, 10, 12];
  G['m.fracAddDiff'] = function () {
    var d1, d2;
    do { d1 = pick(DENS); d2 = pick(DENS); } while (d1 === d2 || U.lcm(d1, d2) > 36);
    var a = rnd(1, d1 - 1), b = rnd(1, d2 - 1), sub = U.chance(0.5), l = U.lcm(d1, d2);
    if (sub && a / d1 < b / d2) { var t = a; a = b; b = t; t = d1; d1 = d2; d2 = t; }
    var n = sub ? a * (l / d1) - b * (l / d2) : a * (l / d1) + b * (l / d2);
    if (n === 0) return G['m.fracAddDiff']();
    return fop('m.fracAddDiff', 'fa' + a + d1 + b + d2 + sub, F(a, d1) + (sub ? MI : ' + ') + F(b, d2), n, l,
      'Приведи дроби к общему знаменателю (' + l + '), потом сложи или вычти числители.', 45);
  };
  G['m.mixedAdd'] = function () {
    var d = rnd(3, 9), w1 = rnd(1, 7), w2 = rnd(1, 5), a = rnd(1, d - 1), b = rnd(1, d - 1), sub = U.chance(0.4);
    var v1 = w1 * d + a, v2 = w2 * d + b;
    if (sub && v1 <= v2) { var t = w1; w1 = w2; w2 = t; t = a; a = b; b = t; v1 = w1 * d + a; v2 = w2 * d + b; }
    if (sub && v1 === v2) sub = false;
    return fop('m.mixedAdd', 'ma' + w1 + a + w2 + b + d + sub, w1 + F(a, d) + (sub ? MI : ' + ') + w2 + F(b, d), sub ? v1 - v2 : v1 + v2, d,
      'Складываем (вычитаем) отдельно целые части и отдельно дробные. Если дробной части не хватает для вычитания, займи 1 у целой части.', 45);
  };
  G['m.fracMulNat'] = function () {
    var d = rnd(3, 12), a = rnd(1, d - 1), k = rnd(2, 9);
    return fop('m.fracMulNat', 'mn' + a + d + k, F(a, d) + X + k, a * k, d, 'Чтобы умножить дробь на натуральное число, умножь на него числитель, а знаменатель оставь. Потом сократи.');
  };
  G['m.fracMul'] = function () {
    var d1 = rnd(2, 9), d2 = rnd(2, 9), a = rnd(1, d1 - 1), b = rnd(1, d2 - 1);
    return fop('m.fracMul', 'fmu' + a + d1 + b + d2, F(a, d1) + X + F(b, d2), a * b, d1 * d2, 'Чтобы перемножить дроби, перемножь отдельно числители и знаменатели. Сокращать удобно ещё до умножения.', 35);
  };
  G['m.fracDiv'] = function () {
    var d1 = rnd(2, 9), d2 = rnd(2, 9), a = rnd(1, d1 - 1), b = rnd(1, d2 - 1);
    return fop('m.fracDiv', 'fdv' + a + d1 + b + d2, F(a, d1) + DV + F(b, d2), a * d2, d1 * b, 'Чтобы разделить на дробь, умножь на обратную ей дробь: ' + F(b, d2) + ' → ' + F(d2, b) + '.', 40);
  };
  G['m.recip'] = function () {
    var d = rnd(2, 12), n = rnd(1, 12); while (n === d) n = rnd(1, 12);
    return T(ext({ gen: 'm.recip', key: 'rc' + n + d, q: 'Найди число, обратное данному', big: F(n, d), show: n === 1 ? String(d) : F(d, n), expect: 15,
      rule: 'Взаимно обратные числа в произведении дают 1. Чтобы найти обратное к дроби, поменяй местами числитель и знаменатель.' }, frac(d, n)));
  };

  /* ---------- Десятичные дроби ---------- */
  var PL = ['', 'десят', 'сот', 'тысячн'];
  function agree(n, stem) { // 1 целая, 2 целых; 1 десятая, 5 десятых
    var one = n % 10 === 1 && n % 100 !== 11;
    if (stem === 'цел') return one ? 'целая' : 'целых';
    return stem + (one ? 'ая' : 'ых');
  }
  function dval(i, s) { return i / U.pow10(s); }
  G['m.decWrite'] = function () {
    var w = U.chance(0.3) ? 0 : rnd(1, 25), s = rnd(1, 3), f = rnd(1, U.pow10(s) - 1), v = w + dval(f, s);
    var txt = w + ' ' + agree(w, 'цел') + ' ' + f + ' ' + agree(f, PL[s]);
    return T({ gen: 'm.decWrite', key: 'dw' + txt, q: 'Запиши десятичной дробью', big: txt, answer: v, show: U.dec(v), expect: 25, decimal: true,
      rule: 'После запятой столько цифр, сколько нулей в знаменателе: десятые — 1 цифра, сотые — 2, тысячные — 3. Недостающие места заполняем нулями (7 сотых = 0,07).' });
  };
  G['m.decFromFrac'] = function () {
    var s = rnd(1, 3), f = rnd(1, U.pow10(s) - 1), w = U.chance(0.5) ? 0 : rnd(1, 9), v = w + dval(f, s);
    return T({ gen: 'm.decFromFrac', key: 'df' + w + '_' + f + '_' + s, q: 'Запиши десятичной дробью', big: (w ? w : '') + F(f, U.pow10(s)), answer: v,
      show: U.dec(v), expect: 20, decimal: true,
      rule: 'Знаменатель 10 — одна цифра после запятой, 100 — две, 1000 — три. Например, 7/100 = 0,07.' });
  };
  G['m.decCmp'] = function () {
    var w = rnd(0, 9), d1 = rnd(1, 9), r = rnd(0, 3), a, b;
    if (r === 0) { a = [w * 10 + d1, 1]; b = [w * 100 + (d1 - 1) * 10 + rnd(1, 9), 2]; }
    else if (r === 1) { a = [w * 100 + d1, 2]; b = [w * 10 + d1, 1]; }
    else if (r === 2) { a = [w * 10 + d1, 1]; b = [w * 100 + d1 * 10, 2]; }
    else { a = [rnd(1, 999), 2]; b = [rnd(1, 999), 2]; }
    if (U.chance(0.5)) { var t = a; a = b; b = t; }
    var va = dval(a[0], a[1]), vb = dval(b[0], b[1]), s = U.same(va, vb) ? '=' : va > vb ? '>' : '<';
    var as = va.toFixed(a[1]).replace('.', ','), bs = vb.toFixed(b[1]).replace('.', ',');
    return T({ gen: 'm.decCmp', key: 'dcm' + as + bs, type: 'choice', q: 'Сравни', big: as + ' <span class="gap">?</span> ' + bs, options: ['<', '=', '>'],
      answer: s, show: as + ' ' + s + ' ' + bs, expect: 15,
      rule: 'Уравняй число цифр после запятой, дописав нули (0,5 = 0,50), и сравни как обычные числа: 0,50 > 0,49.' });
  };
  G['m.decRound'] = function () {
    var i = rnd(1001, 99999), k = rnd(0, 2), names = ['единиц', 'десятых', 'сотых'];
    var ans = Math.round(i / U.pow10(3 - k)) / U.pow10(k);
    return T({ gen: 'm.decRound', key: 'dr' + i + k, q: 'Округли до <b>' + names[k] + '</b>', big: U.dec(i / 1000), answer: ans, show: U.dec(ans), expect: 20, decimal: true,
      rule: 'Смотрим на цифру справа от нужного разряда: 0–4 — оставляем, 5–9 — прибавляем 1. Остальные цифры после запятой отбрасываем.' });
  };
  var DUNITS = [['см', 'м', 100], ['мм', 'см', 10], ['г', 'кг', 1000], ['м', 'км', 1000], ['кг', 'т', 1000], ['коп.', 'руб.', 100], ['кг', 'ц', 100]];
  G['m.decUnits'] = function () {
    var u = pick(DUNITS), q, ans;
    if (U.chance(0.5)) { var n = rnd(1, u[2] * 5); while (n % u[2] === 0) n = rnd(1, u[2] * 5); q = n + ' ' + u[0] + ' = ? ' + u[1]; ans = n / u[2]; }
    else { var a = rnd(1, 9), b = rnd(1, u[2] - 1); q = a + ' ' + u[1] + ' ' + b + ' ' + u[0] + ' = ? ' + u[1]; ans = (a * u[2] + b) / u[2]; }
    return T({ gen: 'm.decUnits', key: 'du' + q, q: 'Вырази десятичной дробью', big: q, answer: ans, show: q.replace('?', U.dec(ans)), expect: 25, decimal: true,
      rule: '1 ' + u[1] + ' = ' + u[2] + ' ' + u[0] + ', значит 1 ' + u[0] + ' = ' + U.dec(1 / u[2]) + ' ' + u[1] + '.' });
  };
  G['m.decMax'] = function () {
    var w = rnd(0, 5), vals = [];
    while (vals.length < 4) {
      var s = rnd(1, 3), v = w + dval(rnd(1, U.pow10(s) - 1), s);
      if (!vals.some(function (z) { return U.same(z, v); })) vals.push(v);
    }
    var mx = Math.max.apply(null, vals), big = U.chance(0.5), ans = big ? mx : Math.min.apply(null, vals);
    return T({ gen: 'm.decMax', key: 'dm' + vals.join('_'), type: 'choice', q: big ? 'Какое число наибольшее?' : 'Какое число наименьшее?', big: '',
      options: vals.map(U.dec), answer: U.dec(ans), show: U.dec(ans), expect: 20,
      rule: 'Сравниваем по разрядам: сначала целые, потом десятые, сотые, тысячные. Можно дописать нули, чтобы цифр после запятой стало поровну.' });
  };

  /* ---------- Действия с десятичными дробями ---------- */
  function dop(id, key, big, ans, rule, expect) { return T({ gen: id, key: key, q: 'Вычисли', big: big, answer: ans, show: U.dec(ans), expect: expect || 35, decimal: true, rule: rule }); }
  G['m.decAdd'] = function () {
    var s1 = rnd(1, 2), s2 = rnd(1, 2), a = rnd(11, M() ? 99 : 9999), b = rnd(11, M() ? 99 : 9999), S = Math.max(s1, s2), sub = U.chance(0.5);
    var ai = a * U.pow10(S - s1), bi = b * U.pow10(S - s2);
    if (sub && ai < bi) { var t = a; a = b; b = t; t = s1; s1 = s2; s2 = t; t = ai; ai = bi; bi = t; }
    var r = sub ? ai - bi : ai + bi;
    return dop('m.decAdd', 'da' + a + s1 + b + s2 + sub, U.dec(dval(a, s1)) + (sub ? MI : ' + ') + U.dec(dval(b, s2)), dval(r, S),
      'Записываем запятую под запятой и уравниваем число знаков после запятой нулями. Складываем (вычитаем), как обычные числа, и ставим запятую под запятыми.');
  };
  G['m.decMul10'] = function () {
    var s = rnd(1, 3), i = rnd(1, 99999), f = pick([10, 100, 1000]), mul = U.chance(0.5), v = dval(i, s);
    var ans = mul ? i * f / U.pow10(s) : i / (f * U.pow10(s));
    return dop('m.decMul10', 'dm10' + i + s + f + mul, U.dec(v) + (mul ? X : DV) + N(f), ans,
      'При умножении на 10, 100, 1000 переносим запятую вправо на столько цифр, сколько нулей; при делении — влево.', 20);
  };
  G['m.decMulNat'] = function () {
    var s = rnd(1, 2), i = rnd(11, M() ? 99 : 999), k = rnd(2, 9);
    return dop('m.decMulNat', 'dmn' + i + s + k, U.dec(dval(i, s)) + X + k, i * k / U.pow10(s),
      'Умножь, не обращая внимания на запятую, а потом отдели запятой справа столько цифр, сколько их после запятой в дроби.');
  };
  G['m.decMul'] = function () {
    var a = rnd(2, 40), b = M() ? rnd(2, 9) : rnd(2, 40); if (a % 10 === 0) a++; if (b % 10 === 0) b++; // в уме: 3,7 · 0,6
    return dop('m.decMul', 'dmu' + a + '_' + b, U.dec(a / 10) + X + U.dec(b / 10), a * b / 100,
      'Умножь числа, не обращая внимания на запятые. Потом отдели запятой справа столько цифр, сколько их после запятых в обоих множителях вместе.', 40);
  };
  G['m.decDivNat'] = function () {
    var q = M() ? rnd(2, 20) : rnd(11, 999), k = rnd(2, 9); // в уме: 1,26 : 7
    return dop('m.decDivNat', 'ddn' + q + k, U.dec(q * k / 100) + DV + k, q / 100,
      'Делим, как натуральные числа, а запятую в частном ставим, когда закончили делить целую часть.', 40);
  };
  G['m.decDivDec'] = function () {
    var q = M() ? rnd(2, 20) : rnd(2, 99), d = M() ? rnd(2, 9) : rnd(2, 30); if (d % 10 === 0) d++; // в уме: 0,98 : 0,7
    return dop('m.decDivDec', 'ddd' + q + '_' + d, U.dec(q * d / 100) + DV + U.dec(d / 10), q / 10,
      'Чтобы разделить на десятичную дробь, перенеси запятые в делимом и делителе вправо на столько цифр, сколько их после запятой в делителе, и раздели на натуральное число.', 50);
  };

  /* ---------- Таблица умножения ---------- */
  // в режиме «в уме» 4 задания из 10 — расширенная таблица: 2…9 × 11…20 (7 × 14 = 70 + 28)
  G['mult'] = function () {
    var facts = [], ext20 = M() && U.chance(0.4);
    for (var a = 2; a <= 9; a++) for (var b = ext20 ? 11 : 2; b <= (ext20 ? 20 : 9); b++) facts.push([a, b, api.multWeight(a, b)]);
    var sum = facts.reduce(function (s, f) { return s + f[2]; }, 0), r = Math.random() * sum, f = facts[0];
    for (var i = 0; i < facts.length; i++) { r -= facts[i][2]; if (r <= 0) { f = facts[i]; break; } }
    var A = f[0], B = f[1], C = A * B, form = Math.random(), big, ans;
    if (ext20 && U.chance(0.5)) { var t = A; A = B; B = t; }                 // 14 × 7 и 7 × 14
    if (form < 0.6) { big = A + ' × ' + B; ans = C; }
    else if (form < 0.85) { big = C + ' : ' + A; ans = B; }
    else { big = A + ' × <span class="gap">?</span> = ' + C; ans = B; }
    var lo = Math.min(A, B), hi = Math.max(A, B);
    return { subj: 'mult', gen: 'mult', topic: 'mult', type: 'num', key: 'mx' + big, fact: lo + 'x' + hi, q: '', big: big,
      answer: ans, show: A + ' × ' + B + ' = ' + C, expect: ext20 ? 12 : 6, idle: ext20 ? 30 : 20, slow: ext20 ? 15 : 8,
      rule: ext20 ? 'Разложи большее число на 10 и остаток: ' + lo + ' × ' + hi + ' = ' + lo + ' × 10 + ' + lo + ' × ' + (hi - 10) + ' = ' + lo * 10 + ' + ' + lo * (hi - 10) + ' = ' + C + '.'
        : 'Запомни: ' + A + ' × ' + B + ' = ' + C + '.' };
  };

  return { G: G, api: api };
})();
