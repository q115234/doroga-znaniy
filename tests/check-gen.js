// Прогон всех генераторов: node tests/check-gen.js
// Ловит ответ вне вариантов, повторы вариантов, NaN/undefined в тексте, кривые банки слов.
const fs = require('fs'), path = require('path'), vm = require('vm');
const dir = path.join(__dirname, '..', 'app', 'js');
const ctx = { console, Math, JSON, Date, Array, Object, String, Number };
ctx.window = ctx; ctx.localStorage = { getItem: () => null, setItem: () => { } };
vm.createContext(ctx);
for (const f of ['util.js', 'icons.js', 'bank-rus.js', 'gen-rus.js', 'gen-math.js', 'lands.js', 'topics.js', 'rpg.js', 'store.js'])
  vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8') + '\n;this.U=U;', ctx, { filename: f });
vm.runInContext('S.load(); this.GEN=GEN; this.TOPICS=TOPICS; this.RB=RB; this.LEVEL=LEVEL; this.ROAD=ROAD; this.S=S;', ctx);
const { GEN, TOPICS, RB, LEVEL, ROAD, S } = ctx;

let bad = 0;
const fail = (g, msg, t) => { if (bad++ < 40) console.log('✗', g, msg, t ? JSON.stringify(t).slice(0, 300) : ''); };

// невидимые управляющие символы в коде (так однажды сломалась проверка ?test в адресе)
for (const f of fs.readdirSync(dir)) {
  const bad = fs.readFileSync(path.join(dir, f), 'utf8').match(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g);
  if (bad) fail(f, 'управляющие символы: ' + bad.map(c => c.charCodeAt(0)).join(','));
}

// банки: в словах с пропуском ровно одна *
for (const k of Object.keys(RB)) {
  if (!Array.isArray(RB[k]) || typeof RB[k][0] !== 'string') continue;
  if (['slovar', 'spr', 'rod', 'skl', 'padezh', 'celVysk', 'osnova', 'zvuki', 'udar', 'neGl', 'neSush'].includes(k)) continue;
  RB[k].forEach(s => { const w = s.split('|')[0]; if ((w.match(/\*/g) || []).length !== 1) fail('RB.' + k, 'нет/лишняя *: ' + s); });
}
// дубли в банках
for (const k of Object.keys(RB)) if (Array.isArray(RB[k])) {
  const seen = {}; RB[k].forEach(s => { const key = JSON.stringify(s); if (seen[key]) fail('RB.' + k, 'дубль ' + key); seen[key] = 1; });
}

// словарные: скобки парные, у каждого трудного места есть неверный вариант, отличный от верного
RB.slovar.forEach(w => {
  const br = w.match(/\[[^\]]*\]/g) || [];
  if (!br.length || /[\[\]]/.test(w.replace(/\[[^\]]*\]/g, ''))) fail('RB.slovar', 'скобки: ' + w);
  br.forEach(b => { const m = b.slice(1, -1).split(':'); if (m[1] === undefined && !'оаеияё'.includes(m[0])) fail('RB.slovar', 'нет варианта: ' + w); if (m[1] === m[0]) fail('RB.slovar', 'вариант = ответ: ' + w); });
});

// все генераторы тем существуют
for (const [id, t] of Object.entries(TOPICS)) t.gens.forEach(g => { if (!GEN[g]) fail(id, 'нет генератора ' + g); });

const textOf = t => [t.q, t.big, t.show, t.rule].concat(t.options || []).join(' ');
// оба режима математики: «в уме» (по умолчанию) и «столбиком»
for (const mental of [true, false]) { S.st.settings.mental = mental;
for (const g of Object.keys(GEN)) {
  for (let i = 0; i < 3000; i++) {
    let t;
    try { t = GEN[g](); } catch (e) { fail(g, 'исключение ' + e.message); break; }
    if (!t.key || !t.rule || t.show == null) fail(g, 'нет key/rule/show', t);
    if (/undefined|NaN|null|\[object/.test(textOf(t))) fail(g, 'мусор в тексте', t);
    if (t.type === 'choice') {
      if (!Array.isArray(t.options) || t.options.length < 2) fail(g, 'мало вариантов', t);
      else if (new Set(t.options).size !== t.options.length) fail(g, 'повтор вариантов', t);
      else if (!t.options.includes(t.answer)) fail(g, 'ответа нет среди вариантов', t);
    } else if (t.type === 'num') {
      if (typeof t.answer !== 'number' || !isFinite(t.answer) || t.answer < 0) fail(g, 'плохой числовой ответ', t);
      if (Math.abs(t.answer * 1e6 - Math.round(t.answer * 1e6)) > 1e-3) fail(g, 'ответ с хвостом', t);
      if (!t.decimal && t.answer % 1 !== 0) fail(g, 'дробный ответ без запятой на клавиатуре', t);
    } else if (t.type === 'fields') {
      if (!t.fields.every(f => Number.isInteger(f.ans) && f.ans >= 0)) fail(g, 'плохие поля', t);
    } else if (t.type === 'frac') {
      const a = t.answer;
      if (!(Number.isInteger(a.n) && Number.isInteger(a.d) && a.d > 0 && a.n >= 0)) fail(g, 'плохая дробь', t);
    } else fail(g, 'неизвестный тип ' + t.type, t);
    if (i > 50 && bad > 40) break;
  }
}
}
S.st.settings.mental = true;

// «в уме»: числа в заданиях на счёт не больше разумного
const MENTAL_MAX = { 'm.add': 20000, 'm.sub': 10000, 'm.addWord': 20000, 'm.div2': 90, 'm.eq': 10000, 'm.textWork': 1000, 'm.area': 900, 'mult': 180 };
for (const [g, mx] of Object.entries(MENTAL_MAX))
  for (let i = 0; i < 3000; i++) { const t = GEN[g](); if (t.answer > mx) { fail(g, 'в уме: ответ больше ' + mx, t); break; } }

// сборка уровней на 200 шагов дороги
for (let i = 0; i < 200; i++) {
  const info = ROAD.info(i, S.st);
  if (info.kind === 'errors') continue;
  const lv = LEVEL.build(info, S.st, []);
  if (!lv.tasks.length) fail('level ' + i, 'пусто');
  if (new Set(lv.tasks.map(t => t.id)).size !== lv.tasks.length) fail('level ' + i, 'повтор id');
}
console.log(bad ? `\nОшибок: ${bad}` : 'Все генераторы и уровни в порядке: ' + Object.keys(GEN).length + ' генераторов');
process.exit(bad ? 1 : 0);
