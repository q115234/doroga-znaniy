// Каталог заданий с живыми примерами: node tools/task-catalog.js → docs/spisok-zadaniy.html
// Примеры берутся из настоящих генераторов игры, при каждом запуске — новые.
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..'), dir = path.join(root, 'app', 'js');
const ctx = { console, Math, JSON, Date, Array, Object, String, Number };
ctx.window = ctx; ctx.localStorage = { getItem: () => null, setItem: () => { } };
vm.createContext(ctx);
for (const f of ['util.js', 'icons.js', 'bank-rus.js', 'gen-rus.js', 'gen-math.js', 'lands.js', 'topics.js', 'rpg.js', 'store.js'])
  vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), ctx, { filename: f });
vm.runInContext('S.load(); this.GEN=GEN; this.TOPICS=TOPICS; this.ROAD=ROAD; this.S=S; this.MATH_ORDER=MATH_ORDER; this.RUS_ORDER=RUS_ORDER; this.LANDS=LANDS;', ctx);
const { GEN, TOPICS, ROAD, S, MATH_ORDER, RUS_ORDER, LANDS } = ctx;
const PER_GEN = 4;

// на каких землях первого круга идёт тема
const where = {};
for (let r = 0; r < 16; r++) {
  const info = ROAD.info(r * ROAD.SLOTS.length, S.st), name = 'Земля ' + (r + 1) + ' (' + info.land.name + ')';
  [info.mathTopic, info.rusTopic].forEach(t => { (where[t] = where[t] || []).push(name); });
}

const text = h => String(h == null ? '' : h).replace(/<br\s*\/?>/g, ' ');
function example(t) {
  const q = text(t.q), big = t.big ? '<div class="big">' + text(t.big) + '</div>' : '';
  const opts = t.options && t.type === 'choice' ? '<div class="opts">варианты: ' + t.options.map(o => '<span>' + text(o) + '</span>').join(' ') + '</div>' : '';
  return '<li><div class="q">' + q + '</div>' + big + opts + '<div class="ans">✅ ' + text(t.show) + '</div></li>';
}
function topicHTML(id) {
  const T = TOPICS[id], gens = [...new Set(T.gens)];
  let n = 0;
  const body = gens.map(g => {
    const seen = {}, ex = [];
    for (let k = 0; k < 40 && ex.length < PER_GEN; k++) { const t = GEN[g](); if (!seen[t.key]) { seen[t.key] = 1; ex.push(t); } }
    n++;
    return '<div class="gen"><h4>Вид ' + n + ' <small>' + g + '</small></h4><ol>' + ex.map(example).join('') + '</ol></div>';
  }).join('');
  return '<section><h3>' + T.title + ' <small>' + gens.length + ' ' + (gens.length === 1 ? 'вид' : gens.length < 5 ? 'вида' : 'видов') + ' заданий</small></h3>' +
    (where[id] ? '<p class="where">' + where[id].join(', ') + '</p>' : '') + body + '</section>';
}

const total = MATH_ORDER.concat(RUS_ORDER, ['mult']).reduce((a, t) => a + new Set(TOPICS[t].gens).size, 0);
const html = `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Дорога знаний — все задания</title><style>
body { font: 16px/1.45 system-ui, sans-serif; color: #1d2133; background: #f5f6fa; margin: 0; padding: 16px; }
main { max-width: 980px; margin: 0 auto; }
h1 { margin: 0 0 4px; } h2 { margin: 32px 0 8px; padding-top: 8px; border-top: 3px solid #d8dbe8; }
h3 { margin: 22px 0 2px; } h3 small, h4 small { color: #8a8fa8; font-weight: 400; font-size: 13px; }
.where { margin: 0 0 8px; color: #5b6180; font-size: 14px; }
nav a { display: inline-block; margin: 2px 8px 2px 0; }
.gen { background: #fff; border: 1px solid #e1e3ee; border-radius: 10px; padding: 8px 14px; margin: 8px 0; }
h4 { margin: 4px 0; font-size: 15px; }
ol { margin: 0; padding-left: 22px; display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 6px 18px; }
li { padding: 4px 0; }
.q { font-size: 14px; color: #3b4060; } .big { font-size: 18px; font-weight: 600; margin: 2px 0; }
.opts { font-size: 13px; color: #6a7090; } .opts span { display: inline-block; background: #eef0f7; border-radius: 6px; padding: 0 6px; margin: 1px 2px; }
.ans { font-size: 14px; color: #1d7a3e; }
.fr { display: inline-flex; flex-direction: column; vertical-align: middle; text-align: center; font-size: .82em; margin: 0 3px; line-height: 1.1; }
.fr span:first-child { border-bottom: 2px solid currentColor; padding: 0 3px; }
.gap { display: inline-block; min-width: 1.1em; border-bottom: 2px solid #4a6cf7; color: #4a6cf7; }
svg { max-height: 70px; vertical-align: middle; }
</style></head><body><main>
<h1>Дорога знаний — все задания</h1>
<p>Всего ${total} ${total % 10 === 1 && total % 100 !== 11 ? 'вид' : 'видов'} заданий. У каждого вида — ${PER_GEN} случайных примера; числа и слова каждый раз новые.
Список собран из кода игры ${new Date().toLocaleDateString('ru-RU')}. Обновить: <code>node tools/task-catalog.js</code>.</p>
<nav><a href="#math">Математика</a><a href="#rus">Русский язык</a><a href="#mult">Таблица умножения</a></nav>
<h2 id="math">Математика</h2>${MATH_ORDER.map(topicHTML).join('')}
<h2 id="rus">Русский язык</h2>${RUS_ORDER.map(topicHTML).join('')}
<h2 id="mult">Таблица умножения</h2>${topicHTML('mult')}
</main></body></html>`;
fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
const out = path.join(root, 'docs', 'spisok-zadaniy.html');
fs.writeFileSync(out, html);
console.log('Готово:', out, '— видов заданий:', total);
