/* Темы в порядке школьной программы, дорога из кругов и сборка уровня.
   Круг 1 — по программе; круг 2 и дальше — повторение: впереди темы с большим числом ошибок. */
var TOPICS = {
  'm-nat': { subj: 'math', title: 'Натуральные числа', gens: ['m.place', 'm.write', 'm.cmp', 'm.round', 'm.count'] },
  'm-add': { subj: 'math', title: 'Сложение и вычитание', gens: ['m.add', 'm.sub', 'm.ratAdd', 'm.addWord'] },
  'm-mul': { subj: 'math', title: 'Умножение и деление', gens: ['m.mul1', 'm.mul2', 'm.div1', 'm.div2', 'm.rem', 'm.zeros', 'm.ratMul', 'm.distrib'] },
  'm-expr': { subj: 'math', title: 'Порядок действий и степень', gens: ['m.order', 'm.order', 'm.pow', 'm.value'] },
  'm-text': { subj: 'math', title: 'Текстовые задачи', lands: 2, gens: ['m.textMove', 'm.textBuy', 'm.textWork'] },
  'm-eq': { subj: 'math', title: 'Уравнения', gens: ['m.eq'] },
  'm-geom': { subj: 'math', title: 'Геометрия и величины', gens: ['m.perim', 'm.area', 'm.vol', 'm.angle', 'm.units'] },
  'm-divis': { subj: 'math', title: 'Делимость чисел', gens: ['m.divTest', 'm.prime', 'm.digitStar', 'm.multiple', 'm.divCount'] },
  'm-frac': { subj: 'math', title: 'Обыкновенные дроби', lands: 2, gens: ['m.fracPart', 'm.fracWhole', 'm.fracCmp', 'm.fracPic', 'm.fracType', 'm.fracMain', 'm.fracReduce', 'm.toMixed', 'm.toImproper', 'm.fracDivision'] },
  'm-fracop': { subj: 'math', title: 'Действия с дробями', lands: 2, gens: ['m.fracAddSame', 'm.fracAddDiff', 'm.mixedAdd', 'm.fracMulNat', 'm.fracMul', 'm.fracDiv', 'm.recip'] },
  'm-dec': { subj: 'math', title: 'Десятичные дроби', gens: ['m.decWrite', 'm.decFromFrac', 'm.decCmp', 'm.decRound', 'm.decUnits', 'm.decMax'] },
  'm-decop': { subj: 'math', title: 'Действия с десятичными дробями', lands: 2, gens: ['m.decAdd', 'm.decAdd', 'm.decMul10', 'm.decMulNat', 'm.decMul', 'm.decDivNat', 'm.decDivDec'] },

  'r-glas': { subj: 'rus', title: 'Безударные гласные в корне', gens: ['r.glasProv'] },
  'r-slovar': { subj: 'rus', title: 'Словарные слова', gens: ['r.slovar', 'r.slovar', 'r.slovarPick'] },
  'r-sogl': { subj: 'rus', title: 'Согласные в корне', gens: ['r.soglProv', 'r.soglNepr'] },
  'r-glag1': { subj: 'rus', title: 'Глагол: -тся/-ться, НЕ, Ь', gens: ['r.tsya', 'r.neGl', 'r.mzGl'] },
  'r-sint': { subj: 'rus', title: 'Синтаксис и пунктуация', gens: ['r.punct', 'r.osnova', 'r.celVysk'] },
  'r-fon': { subj: 'rus', title: 'Звуки, буквы, ударение', gens: ['r.zvuki', 'r.udar'] },
  'r-razd': { subj: 'rus', title: 'Разделительные Ъ и Ь', gens: ['r.razd'] },
  'r-leks': { subj: 'rus', title: 'Синонимы и антонимы', gens: ['r.syn', 'r.ant'] },
  'r-morf': { subj: 'rus', title: 'Состав слова', gens: ['r.morf'] },
  'r-cher': { subj: 'rus', title: 'Чередование гласных в корне', gens: ['r.cher'] },
  'r-prist': { subj: 'rus', title: 'Правописание приставок', gens: ['r.zs', 'r.zs', 'r.neizm', 'r.yiPrist'] },
  'r-ship': { subj: 'rus', title: 'Ё/О после шипящих, Ы/И после Ц', gens: ['r.joShip', 'r.yiC'] },
  'r-sush': { subj: 'rus', title: 'Имя существительное', gens: ['r.rod', 'r.skl', 'r.padezh', 'r.mzSush', 'r.chik', 'r.ekik', 'r.neSush'] },
  'r-sushok': { subj: 'rus', title: 'Окончания существительных', gens: ['r.okSush', 'r.okSush', 'r.oeShip'] },
  'r-pril': { subj: 'rus', title: 'Имя прилагательное', gens: ['r.okPril', 'r.okPril', 'r.kratk', 'r.chastRechi'] },
  'r-glag2': { subj: 'rus', title: 'Спряжение глагола', gens: ['r.spr', 'r.lichOk', 'r.lichOk'] },

  'mult': { subj: 'mult', title: 'Таблица умножения', gens: ['mult'] }
};
var MATH_ORDER = ['m-nat', 'm-add', 'm-mul', 'm-expr', 'm-text', 'm-eq', 'm-geom', 'm-divis', 'm-frac', 'm-fracop', 'm-dec', 'm-decop'];
var RUS_ORDER = ['r-glas', 'r-slovar', 'r-sogl', 'r-glag1', 'r-sint', 'r-fon', 'r-razd', 'r-leks', 'r-morf', 'r-cher', 'r-prist', 'r-ship', 'r-sush', 'r-sushok', 'r-pril', 'r-glag2'];

var GEN = {};
[MG.G, RG.G].forEach(function (g) { for (var k in g) GEN[k] = g[k]; });

// насколько тему пора повторить: больше ошибок и дольше не видели — чаще попадается
function topicWeight(t, st) {
  var s = st.topics && st.topics[t];
  if (!s) return 2;
  var rate = (s.bad + 1) / (s.n + 3), days = s.last ? (Date.now() - s.last) / 864e5 : 7;
  return 0.5 + 4 * rate + Math.min(3, days / 3);
}
function weightedPick(list, st) {
  var w = list.map(function (t) { return topicWeight(t, st); }), sum = w.reduce(function (a, b) { return a + b; }, 0), r = Math.random() * sum;
  for (var i = 0; i < list.length; i++) { r -= w[i]; if (r <= 0) return list[i]; }
  return list[list.length - 1];
}

var ROAD = (function () {
  var SLOTS = ['math', 'rus', 'mult', 'math', 'rus', 'boss'];
  var KIND = {
    math: { icon: '➗', name: 'Математика' }, rus: { icon: '📖', name: 'Русский язык' },
    mult: { icon: '✖️', name: 'Таблица умножения' }, boss: { icon: '👑', name: 'Битва с боссом' },
    errors: { icon: '👻', name: 'Подземелье призраков' }
  };

  function enabled(order, st) {
    var off = st.settings.off || {}, e = order.filter(function (t) { return !off[t]; });
    return e.length ? e : order.slice();
  }
  // круг 1: школьный порядок, трудным темам — по две земли подряд
  function firstCircle(order, st) {
    var out = [];
    enabled(order, st).forEach(function (t) { for (var k = 0; k < (TOPICS[t].lands || 1); k++) out.push(t); });
    return out;
  }
  function circleLen(st) { return Math.max(firstCircle(MATH_ORDER, st).length, firstCircle(RUS_ORDER, st).length); }
  // круг 2+: сначала темы с большим числом ошибок; самые трудные получают ещё одну землю в конце круга
  function weakFirst(order, st, L) {
    var list = enabled(order, st).slice().sort(function (a, b) { return topicWeight(b, st) - topicWeight(a, st); });
    var out = list.slice();
    for (var k = 0; out.length < L; k++) out.push(list[k % list.length]);
    return out;
  }
  function plan(c, st) {
    var L = circleLen(st);
    if (c === 0) return { M: firstCircle(MATH_ORDER, st), R: firstCircle(RUS_ORDER, st), L: L };
    var saved = st.circles && st.circles[c];
    if (saved) {
      var off = st.settings.off || {}, keep = function (l) { var x = l.filter(function (t) { return !off[t] && TOPICS[t]; }); return x.length ? x : null; };
      var M = keep(saved.math), R = keep(saved.rus);
      if (M && R) return { M: M, R: R, L: L };
    }
    var p = { M: weakFirst(MATH_ORDER, st, L), R: weakFirst(RUS_ORDER, st, L), L: L };
    // порядок круга замораживаем, когда герой до него дошёл, — чтобы подписи земель на карте не прыгали
    if (st.pos >= c * L * SLOTS.length) { st.circles = st.circles || {}; st.circles[c] = { math: p.M, rus: p.R }; }
    return p;
  }
  function uniq(list) { return list.filter(function (t, k) { return list.indexOf(t) === k; }); }

  function info(i, st) {
    var region = Math.floor(i / SLOTS.length), slot = i % SLOTS.length, L = circleLen(st);
    var c = Math.floor(region / L), rr = region % L, p = plan(c, st);
    var mt = p.M[rr % p.M.length], rt = p.R[rr % p.R.length];
    // повторение: в круге 1 — пройденное раньше, дальше — всё
    var mRev = uniq(c ? p.M : p.M.slice(0, rr)).filter(function (t) { return t !== mt; });
    var rRev = uniq(c ? p.R : p.R.slice(0, rr)).filter(function (t) { return t !== rt; });
    return {
      i: i, region: region, rr: rr, circle: c, circleLen: L, slot: slot, kind: SLOTS[slot], land: LANDS[region % LANDS.length],
      final: slot === SLOTS.length - 1 && rr === L - 1,
      mathTopic: mt, rusTopic: rt, mathReview: mRev, rusReview: rRev, mathAll: uniq(p.M), rusAll: uniq(p.R)
    };
  }
  return { SLOTS: SLOTS, KIND: KIND, info: info, circleLen: circleLen };
})();

var LEVEL = (function () {
  // единственное место, где сказано, сколько в бою заданий: бой идёт, пока жив монстр (или орда) и герой.
  // hits — сколько верных ответов нужно «нормальному» герою этой земли (здоровье честное: кончилось — монстр умер);
  // min/max — только размер запаса заданий;
  // mobs — размер орды; due — сколько старых ошибок подмешать; subj — из каких предметов брать ошибки
  var SPEC = {
    math: { min: 4, max: 10, hits: 5, due: 2, subj: ['math'] }, rus: { min: 4, max: 10, hits: 5, due: 2, subj: ['rus'] },
    mult: { mobs: 7, min: 5, max: 8, due: 3, subj: ['mult'] },
    // монстры поляны: задания вперемешку (математика, русский, таблица, повторение) — как у босса
    field: { min: 4, max: 10, hits: 5, due: 2, subj: null }, fieldHorde: { mobs: 6, min: 5, max: 8, due: 2, subj: null },
    boss: { min: 6, max: 14, hits: 9, due: 3, subj: null }, final: { min: 8, max: 16, hits: 11, due: 3, subj: null },
    errors: { n: 10, due: 0, subj: null }
  };
  function spec(info) { return SPEC[info.final ? 'final' : info.kind]; }
  // запас заданий: на максимум верных ответов и ещё на промахи
  function poolSize(sp, settings) { return sp.max + (settings.allowErr || 2) + 4; }

  var uid = 0;
  function make(genId, topic, seen) {
    var t;
    for (var k = 0; k < 6; k++) {
      t = GEN[genId]();
      if (!seen[t.key]) break;
    }
    seen[t.key] = 1;
    t.topic = t.topic || topic;
    t.id = ++uid;
    return t;
  }
  // виды заданий темы идут «колодой»: все по разу в случайном порядке, потом заново; один вид дважды подряд не встаёт
  function fromTopic(topic, seen) {
    var decks = seen.__decks = seen.__decks || {}, d = decks[topic];
    if (!d || !d.left.length) {
      var gens = TOPICS[topic].gens.filter(function (g, i, a) { return a.indexOf(g) === i; }), left = U.shuffle(gens);
      if (d && left.length > 1 && left[left.length - 1] === d.last) left.unshift(left.pop());
      d = decks[topic] = { left: left, last: d && d.last };
    }
    d.last = d.left.pop();
    return make(d.last, topic, seen);
  }
  function review(list, fallback, st, seen) { return fromTopic(list.length ? weightedPick(list, st) : fallback, seen); }

  // задание из копилки ошибок: русский и таблицу повторяем дословно, математику — сначала ту же, потом похожую
  function fromError(item, seen) {
    var t;
    var oldBig = item.task.subj === 'math' && !item.task.mental && MG.api.mental(); // ошибка из режима «столбиком», а сейчас — «в уме»
    if (item.task.subj === 'math' && (item.box > 0 || oldBig) && GEN[item.task.gen]) t = make(item.task.gen, item.task.topic, seen);
    else {
      t = JSON.parse(JSON.stringify(item.task));
      if (t.options && t.type === 'choice' && !/^[<=>]$/.test(t.options[0])) t.options = U.shuffle(t.options);
      t.id = ++uid;
    }
    t.fromErr = item.id;
    return t;
  }

  function build(info, st, due) {
    var seen = {}, kind = info.kind, sp = spec(info), N = poolSize(sp, st.settings), tasks = [], k;
    var next;
    if (kind === 'math' || kind === 'rus') {
      // в кругах повторения половина заданий — повтор (по весу: ошибки и давность)
      var curShare = info.circle ? 0.5 : 0.7, topic = kind === 'math' ? info.mathTopic : info.rusTopic, list = kind === 'math' ? info.mathReview : info.rusReview;
      next = function (k) { return Math.random() < curShare || k < 2 ? fromTopic(topic, seen) : review(list, topic, st, seen); };
      for (k = 0; k < N; k++) tasks.push(next(k));
      // словарные слова учатся только повторением — по одному в каждом бою по русскому
      if (kind === 'rus' && topic !== 'r-slovar' && !(st.settings.off || {})['r-slovar']) tasks[U.rnd(1, 5)] = fromTopic('r-slovar', seen);
    } else if (kind === 'mult') {
      for (k = 0; k < N; k++) tasks.push(make('mult', 'mult', seen));
    } else if (info.final) {
      for (k = 0; k < N; k++) tasks.push(k % 5 === 4 ? make('mult', 'mult', seen) : k % 2 ? review(info.rusAll, info.rusTopic, st, seen) : review(info.mathAll, info.mathTopic, st, seen));
    } else {
      for (k = 0; k < N; k++) {
        var m = k % 6;
        tasks.push(m === 5 ? make('mult', 'mult', seen) : m === 4 ? review(k % 12 < 6 ? info.mathReview : info.rusReview, k % 12 < 6 ? info.mathTopic : info.rusTopic, st, seen)
          : m % 2 ? fromTopic(info.rusTopic, seen) : fromTopic(info.mathTopic, seen));
      }
    }
    // старые ошибки — в первые задания боя, чтобы точно попались
    (due || []).slice(0, sp.due).forEach(function (it) { tasks.splice(U.rnd(0, 5), 0, fromError(it, seen)); });
    return { tasks: tasks.slice(0, N), spec: sp };
  }
  function buildErrors(items, settings) {
    var seen = {}, tasks = U.shuffle(items.slice(0, SPEC.errors.n).map(function (it) { return fromError(it, seen); }));
    return { tasks: tasks, spec: { mobs: tasks.length, min: tasks.length, max: tasks.length, requeue: true } };
  }

  return { SPEC: SPEC, spec: spec, poolSize: poolSize, build: build, buildErrors: buildErrors, fromTopic: fromTopic };
})();
