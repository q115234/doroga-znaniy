// Прогон игры в настоящем Chrome (без окна): node tests/e2e.js [папка-для-скриншотов]
// Проходит уровни, ошибается нарочно, проверяет бездействие, сундук, копилку, раздел родителей; ловит ошибки JS.
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9339, OUT = process.argv[2] || path.join(os.tmpdir(), 'doroga-shots');
const URL = 'file:///' + path.join(__dirname, '..', 'app', 'index.html').replace(/\\/g, '/');
const prof = path.join(os.tmpdir(), 'doroga-e2e-prof-' + Date.now());
fs.mkdirSync(OUT, { recursive: true });

const sleep = ms => new Promise(r => setTimeout(r, ms));
let ws, seq = 0;
const pending = {}, errors = [];
function send(method, params = {}) {
  const id = ++seq;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((res, rej) => { pending[id] = { res, rej }; });
}
async function ev(expr) {
  const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error('eval: ' + (r.exceptionDetails.exception && r.exceptionDetails.exception.description || r.exceptionDetails.text) + '\n' + expr.slice(0, 200));
  return r.result.value;
}
async function shot(name) {
  const r = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(OUT, name + '.png'), Buffer.from(r.data, 'base64'));
}
const click = sel => ev(`(function(){var b=document.querySelector(${JSON.stringify(sel)}); if(!b) throw new Error('нет ${sel.replace(/'/g, '')}'); b.click(); return true;})()`);

// ответить на текущее задание: верно или нет; keys — набрать с клавиатуры
const HELPER = `
window.__ans = function (correct, keys) {
  var r = APP._run(), t = r.t;
  if (t.type === 'choice') {
    var idx = correct ? t.options.indexOf(t.answer) : t.options.findIndex(function (o) { return o !== t.answer; });
    var b = document.querySelector('.opt[data-o="' + idx + '"]'); b.classList.remove('locked'); b.click(); return t.type;
  }
  var a = t.answer, s;
  if (t.type === 'num') s = String(+((correct ? a : a + 1).toFixed(6))).replace('.', ',');
  else if (t.type === 'fields') s = t.fields.map(function (f) { return correct ? f.ans : f.ans + 1; }).join('→');
  else if (t.form === 'mixed' && a.n > a.d) s = Math.floor(a.n / a.d) + '→' + (a.n % a.d) + '/' + a.d;
  else s = (correct ? a.n : a.n + 1) + '/' + a.d;
  if (t.type === 'frac' && !(t.form === 'mixed' && a.n > a.d)) s = s; // начинаем с числителя
  if (keys) {
    s.split('').forEach(function (ch) {
      var k = ch === '→' ? 'Tab' : ch;
      document.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
    });
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  } else {
    if (t.type === 'num') r.inp = s;
    else if (t.type === 'fields') r.inpF = s.split('→');
    else { var p = s.split('→'), w = p.length > 1 ? p[0] : '', f = p[p.length - 1].split('/'); r.inpF = [w, f[0], f[1]]; }
    var c = document.getElementById('checkBtn'); c.disabled = false; c.click();
  }
  return t.type + (t.form ? ':' + t.form : '');
};`;

async function newPlayer(name, pin) {
  await click('[data-act=newPlayer]'); await sleep(80);
  await ev(`document.getElementById('newName').value = ${JSON.stringify(name)}`);
  await click('[data-act=newPlayerOk]'); await sleep(80);
  for (const k of pin + pin) await click(`[data-act=pinKey][data-k="${k}"]`);
  await sleep(150);
}
async function nextTask() { await ev(`(function(){var b=document.querySelector('[data-act=next]'); if(b) b.click();})()`); await sleep(60); }
const scrName = () => ev('document.getElementById("app").className');

// подойти к монстру на поляне и открыть «Напасть?» (герой идёт к нему до 0,9 с)
async function openMob() { await click('.fmob'); await sleep(1000); }
async function startMob() { await openMob(); await click('[data-act=goField]'); await sleep(150); }
// бой: 'mob' — первый монстр поляны, 'lair' — босс; wrongAt — номера заданий, где ошибиться
async function playLevel(i, wrongAt = [], shots = {}) {
  if (i === 'lair') { await click('.lair'); await sleep(1100); } else await openMob();
  if (shots.start) await shot(shots.start);
  await click(i === 'lair' ? '[data-act=go]' : '[data-act=goField]'); await sleep(150);
  const seen = {};
  for (let k = 0; k < 60; k++) {
    if ((await scrName()) !== 'scr-task') break;
    const type = await ev('APP._run().t.type + (APP._run().t.form ? ":" + APP._run().t.form : "")');
    if (shots.types && !seen[type]) { seen[type] = 1; await shot(shots.types + '-' + type.replace(':', '-')); }
    const wrong = wrongAt.includes(k);
    await ev(`__ans(${!wrong}, ${k % 3 === 0})`);
    await sleep(80);
    const fb = await ev(`(document.querySelector('.fb')||{}).className||''`);
    if (wrong && !/bad/.test(fb)) errors.push(`уровень ${i}, задание ${k}: ждали ошибку, а вышло «${fb}»`);
    if (!wrong && !/ok/.test(fb)) errors.push(`уровень ${i}, задание ${k} (${type}): верный ответ не засчитан: ` + await ev('JSON.stringify(APP._run().t).slice(0,300)'));
    if (wrong && shots.wrong && !seen.__w) { seen.__w = 1; await shot(shots.wrong); }
    await nextTask();
  }
  return scrName();
}

(async () => {
  const ch = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${prof}`, '--no-first-run',
    '--no-default-browser-check', '--disable-gpu', 'about:blank'], { stdio: 'ignore' });
  let page;
  for (let t = 0; t < 50 && !page; t++) {
    await sleep(200);
    try { page = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find(p => p.type === 'page'); } catch (e) { }
  }
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);
  ws.onmessage = m => {
    const d = JSON.parse(m.data);
    if (d.id && pending[d.id]) { (d.error ? pending[d.id].rej : pending[d.id].res)(d.error || d.result); delete pending[d.id]; }
    if (d.method === 'Runtime.exceptionThrown') { const x = d.params.exceptionDetails; errors.push('JS: ' + ((x.exception || {}).description || x.text) + ' @ ' + (x.url || '').split('/').pop() + ':' + x.lineNumber + ':' + x.columnNumber); }
    if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errors.push('console: ' + d.params.args.map(a => a.value).join(' '));
  };
  await send('Runtime.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 412, height: 915, deviceScaleFactor: 2, mobile: true });
  await send('Page.navigate', { url: URL }); await sleep(800);
  await ev(HELPER);

  try {
    // вход: новый игрок с именем и PIN, потом выбор первого героя
    await shot('00-login');
    if (!/^версия 1\.0\.\d+$/.test(await ev('(document.querySelector(".ver") || {}).textContent'))) errors.push('на экране входа нет номера версии');
    await newPlayer('Ученик', '1234');
    await shot('01-pick');
    await click('[data-act=cls][data-c=mage]');
    await click('[data-act=startGame]'); await sleep(150);
    if ((await ev('S.st.hero.cls + "|" + S.st.hero.name')) !== 'mage|Ученик') errors.push('герой не создан');
    // у мага — посох, а не меч; меч из старой версии превращается в оружие мага той же редкости
    if ((await ev('RPG.base(RPG.stats(S.st).weapon.base).cls')) !== 'mage') errors.push('у нового мага не магическое оружие: ' + await ev('RPG.stats(S.st).weapon.base'));
    if ((await ev('(function(){var it=RPG.stats(S.st).weapon; it.base="w-battleaxe"; it.r=2; it.up=3; RPG.fixWeapons(S.st); var r = RPG.base(it.base).cls + it.r + it.up; it.r = 0; it.up = 0; return r;})()')) !== 'mage23') errors.push('топор у мага не превратился в посох');
    if (await ev('S.st.shop = null; RPG.shopItems(S.st, 0).some(function (it) { return !RPG.forClass(it, "mage"); })')) errors.push('в лавке оружие не для мага');
    await shot('02-map');
    if ((await ev('document.querySelectorAll(".fmob").length')) !== 7) errors.push('на поляне не 7 монстров');
    if (!(await ev('!!document.querySelector(".lair.locked")'))) errors.push('логово босса не запечатано в начале');
    let s = await playLevel('mob', [2], { start: '03-start', types: '04-task', wrong: '05-wrong' });
    await shot('06-result');
    if (s !== 'scr-result') errors.push('после уровня 1 не итоги: ' + s);
    await click('[data-act=map]');
    // фарм до ключа: часть падает в половине побед, две неудачи подряд — третья точно
    for (let k = 0; k < 14 && (await ev('(S.st.keys[0] || 0)')) < 4; k++) {
      s = await playLevel('mob', k === 1 ? [1] : []);
      if (s !== 'scr-result') errors.push('бой на поляне не закончился: ' + s);
      if (k === 0) await shot('07-key');
      await click('[data-act=map]');
    }
    if ((await ev('(S.st.keys[0] || 0)')) < 4) errors.push('ключ не собрался за 14 побед');
    if ((await ev('S.st.fields[0].mobs.length')) !== 7) errors.push('побеждённые монстры не возвращаются на поляну');
    await shot('08-key-ready');
    if (!(await ev('!!document.querySelector(".lair.open")'))) errors.push('логово не открылось с ключом');
    // босс: три ошибки, на третьей — зелье, дальше без ошибок
    await ev('S.st.potions = 1; S.save()');
    await click('.lair'); await sleep(1100); await click('[data-act=go]'); await sleep(150);
    await shot('09-boss');
    // ошибаемся, пока герой не упадёт, — тогда у босса предлагается зелье
    for (let k = 0; k < 8; k++) {
      await ev('__ans(false)'); await sleep(300);
      if (await ev('APP._run().dead')) break;
      await nextTask();
    }
    await shot('09b-boss-potion');
    if (!(await ev('!!document.querySelector(".fb [data-act=potion]")'))) errors.push('нет кнопки зелья при 0 сердец у босса');
    await click('.fb [data-act=potion]'); await sleep(50); await nextTask();
    if ((await scrName()) !== 'scr-task') errors.push('после зелья бой не продолжился');
    for (let k = 0; k < 60 && (await scrName()) === 'scr-task'; k++) { await ev('__ans(true)'); await sleep(40); await nextTask(); }
    await shot('10-boss-win');
    await click('[data-act=chest]'); await sleep(100);
    await click('[data-act=openChest]'); await sleep(200);
    await shot('11-chest');
    await click('[data-act=map]'); await sleep(200);
    await shot('12-map-land2');
    // провал уровня
    if ((await ev('S.st.pos')) !== 6) errors.push('после босса не открылась земля 2: pos ' + await ev('S.st.pos'));
    if (!/Земля 2/.test(await ev('document.querySelector(".land-t b").textContent'))) errors.push('после босса карта не на земле 2');
    s = await playLevel('mob', [0, 1, 2, 3, 4, 5, 6, 7, 8]);
    await shot('13-fail');
    if (!(await ev('document.querySelector(".result.fail")!==null'))) errors.push('уровень с 4 ошибками не провален');
    await click('[data-act=map]');
    // бездействие: окна паузы нет, но время не идёт, пока ничего не нажимают
    await startMob();
    await ev('APP._run().lastInput = Date.now() - 100000'); await sleep(1300);
    if (await ev('!!document.getElementById("pause")')) errors.push('появилось окно паузы');
    const t1 = await ev('APP._run().act'); await sleep(1200);
    if ((await ev('APP._run().act')) !== t1) errors.push('время идёт, когда ребёнок ничего не нажимает');
    await ev('APP._run().lastInput = Date.now()'); await sleep(1100);
    if ((await ev('APP._run().act')) <= t1) errors.push('время не пошло после нажатия');
    await click('[data-act=quit]'); await click('[data-act=quitYes]'); await sleep(100);
    // копилка ошибок
    await click('[data-act=errors]'); await sleep(100);
    await shot('15-errors');
    await click('[data-act=trainErr]'); await sleep(150);
    await shot('16-errors-level');
    for (let k = 0; k < 60 && (await scrName()) === 'scr-task'; k++) { await ev('__ans(true)'); await sleep(40); await nextTask(); }
    await click('[data-act=map]');
    // дроби: прыгаем в землю с дробями и ищем задание с вводом дроби
    await ev('S.st.pos = 54; S.save()');
    await click('[data-act=shop]'); await click('[data-act=map]'); await sleep(200);
    await startMob();
    let fracShot = false;
    for (let k = 0; k < 60 && (await scrName()) === 'scr-task'; k++) {
      const ty = await ev('APP._run().t.type');
      if (ty === 'frac' && !fracShot) { fracShot = true; await shot('17-frac'); await ev('__ans(true, true)'); await sleep(80); await shot('18-frac-ok'); }
      else await ev('__ans(true)');
      await sleep(40); await nextTask();
    }
    await click('[data-act=map]');
    // второй круг: порядок тем фиксируется по слабым местам, монстры с номером круга, половина заданий — повтор
    const L6 = await ev('ROAD.circleLen(S.st) * 6');
    await ev(`S.st.pos = ${L6}; S.save()`);
    await click('[data-act=shop]'); await click('[data-act=map]'); await sleep(200);
    await shot('18b-circle2');
    if (!(await ev('!!(S.st.circles && S.st.circles[1])'))) errors.push('порядок второго круга не зафиксирован');
    if (!/ II$/.test(await ev(`RPG.monster(ROAD.info(${L6}, S.st)).name`))) errors.push('у монстра второго круга нет номера');
    if (!(await ev(`ROAD.info(${L6} - 1, S.st).final`))) errors.push('в конце первого круга нет финального босса');
    if (!/ II$/.test(await ev('S.st.fields[' + L6 / 6 + '].mobs[0].name'))) errors.push('у монстров поляны второго круга нет номера');
    s = await playLevel('mob', []);
    if (s !== 'scr-result') errors.push('бой второго круга не завершился: ' + s);
    await click('[data-act=map]');
    // магазин, награды, родители
    await click('[data-act=shop]'); await sleep(100); await shot('19-shop');
    await click('[data-act=stab][data-t=gear]'); await sleep(100); await shot('19-shop-gear');
    // у каждого товара — сравнение с надетым (сильнее / слабее / слот пуст)
    if ((await ev('document.querySelectorAll(".shop .item .vs").length')) !== (await ev('document.querySelectorAll(".shop [data-act=buy][data-k=gear]").length')))
      errors.push('в лавке не у всех вещей сравнение с надетым');
    await click('[data-act=map]');
    await click('[data-act=ach]'); await sleep(100); await shot('20-ach'); await click('[data-act=map]');
    // лавка: покупка вещи дня
    await ev('S.st.coins = 5000; S.st.crystals = 50; S.save()');
    const inv0 = await ev('S.st.inv.length');
    await click('[data-act=shop]'); await click('[data-act=buy][data-k=gear]'); await sleep(100); await shot('19c-shop-bought');
    if ((await ev('S.st.inv.length')) !== inv0 + 1) errors.push('вещь из лавки не попала в рюкзак');
    await click('[data-act=map]');
    // снаряжение: карточка надетого оружия, улучшение, поломка и починка
    await click('[data-act=hero]'); await sleep(100); await shot('19b-hero');
    const wuid = await ev('S.st.eq.weapon');
    await click(`[data-act=item][data-uid="${wuid}"]`); await sleep(100); await shot('19f-item');
    const atk0 = await ev('RPG.stats(S.st).atk');
    await click('[data-act=upgrade]'); await sleep(100);
    if ((await ev(`S.st.inv.find(x => x.uid === ${wuid}).up`)) !== 1) errors.push('улучшение в кузнице не сработало');
    if ((await ev('RPG.stats(S.st).atk')) <= atk0) errors.push('после улучшения сила не выросла');
    await click('[data-act=close]');
    await ev(`S.st.inv.find(x => x.uid === ${wuid}).dur = 0; S.save()`);
    if ((await ev('RPG.stats(S.st).atk')) >= atk0) errors.push('сломанное оружие продолжает давать силу');
    await click('[data-act=map]'); await click('[data-act=hero]'); await sleep(100);
    await click('[data-act=repairAll]'); await sleep(100);
    if ((await ev(`S.st.inv.find(x => x.uid === ${wuid}).dur`)) <= 0) errors.push('починка не сработала');
    await click('[data-act=map]');
    // честное здоровье: у монстра 1 ❤ — первый же верный удар (без уворота) его добивает
    await ev('S.st.buffs = { str: 1, acc: 0 }; S.save()');
    await openMob();
    await shot('19k-start-buffs');
    if (!(await ev('!!document.querySelector("[data-act=buffT][data-b=str]")'))) errors.push('в окне перед боем нет эликсира');
    await click('[data-act=buffT][data-b=str]');
    await click('[data-act=goField]'); await sleep(150);
    if (!(await ev('APP._run().buff.str && S.st.buffs.str === 0'))) errors.push('эликсир не взят в бой');
    await ev('var r = APP._run(); r.lastDodge = true; if (r.horde) r.kills = r.mobs - 1; else r.mhp = 1');
    await ev('__ans(true)'); await sleep(100);
    if (!(await ev('APP._run().won'))) errors.push('монстр с 1 ❤ не умер от удара');
    await nextTask(); await sleep(100);
    if ((await scrName()) !== 'scr-result') errors.push('после добивания нет итогов: ' + await scrName());
    if (!(await ev('Object.keys(APP._run().res || {}).length'))) errors.push('с монстра не выпали ресурсы');
    await shot('19l-result-res');
    await click('[data-act=map]'); await sleep(150);
    // торговец на дороге
    if (!(await ev('!!document.querySelector(".fnpc")'))) errors.push('на карте нет торговца');
    await ev('A.ACT.merchant({ r: "0" })'); await sleep(150);
    await shot('19m-merchant');
    if ((await ev('document.querySelectorAll(".shop .item .vs").length')) !== (await ev('document.querySelectorAll("[data-act=mbuy][data-k=item]").length')))
      errors.push('у торговца не у всех вещей сравнение с надетым');
    const inv1 = await ev('S.st.inv.length');
    await click('[data-act=mbuy][data-k=item]'); await sleep(80);
    if ((await ev('S.st.inv.length')) !== inv1 + 1) errors.push('вещь торговца не попала в рюкзак');
    await click('[data-act=mbuy][data-k=buff][data-id=acc]'); await click('[data-act=mbuy][data-k=res][data-id=essence]'); await sleep(80);
    if (!(await ev('S.st.buffs.acc === 1 && S.st.res.essence >= 1'))) errors.push('усиление или ресурс у торговца не купились');
    await click('[data-act=map]');
    // мастерская и продажа
    await ev('S.st.res = { wood: 10, ore: 10, leather: 10, essence: 5 }; S.save()');
    const inv2 = await ev('S.st.inv.length');
    await click('[data-act=hero]'); await click('[data-act=workshop]'); await sleep(100);
    await shot('19n-workshop');
    await click('[data-act=craft][data-sl=weapon][data-boost="1"]'); await sleep(100);
    await shot('19o-crafted');
    if ((await ev('S.st.inv.length')) !== inv2 + 1) errors.push('мастерская не собрала вещь');
    if (!(await ev('S.st.inv[S.st.inv.length - 1].r >= 1 && S.st.res.ore === 6 && S.st.res.essence === 4'))) errors.push('мастерская: не та редкость или не списались ресурсы');
    await click('[data-act=close]');
    await click('[data-act=stab][data-t=res]'); await sleep(80); await shot('19p-res-sell');
    const c0 = await ev('S.st.coins');
    await click('[data-act=sellRes][data-k=wood][data-n=all]'); await sleep(80);
    if ((await ev("S.st.coins")) !== c0 + 8 * 4 || (await ev('S.st.res.wood')) !== 0) errors.push('продажа ресурсов не сработала');
    const bagUid = await ev('S.st.inv.find(x => !RPG.SLOTS.some(sl => S.st.eq[sl] === x.uid) && !RPG.wornBy(S.st, x.uid)).uid');
    await click('[data-act=map]'); await click('[data-act=hero]'); await click(`[data-act=item][data-uid="${bagUid}"]`); await sleep(80);
    const c1 = await ev('S.st.coins');
    await click('[data-act=sell]'); await sleep(80);
    if ((await ev('S.st.coins')) <= c1 || (await ev(`!!S.st.inv.find(x => x.uid === ${bagUid})`))) errors.push('продажа вещи не сработала');
    await click('[data-act=map]');
    // умения и режим тестирования в бою
    await ev('S.st.settings.test = true; S.st.hero.lvl = Math.max(S.st.hero.lvl, 6); S.save()');
    await startMob();
    await ev('APP._run().energy = 10');
    await ev(`document.querySelector('[data-act=skill]').click()`); await sleep(80);
    await shot('19g-skill-test');
    if (!(await ev('!!document.querySelector(".testbar")'))) errors.push('нет панели режима тестирования');
    if ((await ev('APP._run().energy')) >= 10) errors.push('умение не потратило энергию');
    for (let k = 0; k < 30 && (await scrName()) === 'scr-task'; k++) {
      await ev(`(document.querySelector('[data-act=testOk]')||{click(){}}).click()`); await sleep(40); await nextTask();
    }
    if ((await scrName()) !== 'scr-result') errors.push('бой кнопкой «Верно» не завершился');
    await shot('19h-result-loot');
    await ev('S.st.settings.test = false; S.save()');
    await click('[data-act=map]');
    await click('[data-act=quests]'); await sleep(100); await shot('19d-quests'); await click('[data-act=map]');
    await click('[data-act=beasts]'); await sleep(100); await shot('19e-beasts'); await click('[data-act=map]');
    // герои: новый воин начинает на 3 уровня ниже, маг при возврате сохраняет свой уровень
    const mageLvl = await ev('S.st.hero.lvl');
    await click('[data-act=hero]'); await sleep(100);
    await click('[data-act=heroSwitch][data-c=warrior]'); await sleep(100); await shot('19i-heroes');
    if ((await ev('S.st.hero.cls + ":" + S.st.hero.lvl')) !== 'warrior:' + Math.max(1, mageLvl - 3)) errors.push('новый герой начал не с того уровня: ' + await ev('S.st.hero.lvl'));
    if (!(await ev('RPG.stats(S.st).weapon'))) errors.push('у нового героя нет оружия');
    await click('[data-act=heroSwitch][data-c=mage]'); await sleep(100);
    if ((await ev('S.st.hero.cls + ":" + S.st.hero.lvl')) !== 'mage:' + mageLvl) errors.push('маг потерял уровень после переключения');
    // сброс только героя: уровень 1, стартовое оружие, дорога и рюкзак на месте
    const posR = await ev('S.st.pos'), invR = await ev('S.st.inv.length');
    await click('[data-act=restart]'); await sleep(80); await shot('19q-restart');
    await click('[data-act=restartGo][data-m=hero]'); await sleep(80);
    for (const k of '0000') await click(`[data-act=pinKey][data-k="${k}"]`);
    if ((await ev('S.st.hero.lvl')) !== mageLvl) errors.push('сброс героя прошёл с неверным PIN');
    for (const k of '1234') await click(`[data-act=pinKey][data-k="${k}"]`); await sleep(100);
    if ((await ev('S.st.hero.lvl + "|" + S.st.pos + "|" + S.st.inv.length')) !== '1|' + posR + '|' + (invR + 2)) errors.push('сброс героя: ' + await ev('S.st.hero.lvl + "|" + S.st.pos + "|" + S.st.inv.length'));
    await click('[data-act=map]');
    // второй игрок на том же устройстве: свой прогресс; неверный PIN не пускает
    const pos1 = await ev('S.st.pos');
    await click('[data-act=logout]'); await sleep(100);
    await newPlayer('Аня', '5678');
    if ((await ev('S.st.pos + "|" + S.st.hero.name')) !== '0|Аня') errors.push('у второго игрока не чистый прогресс');
    await click('[data-act=cls][data-c=archer]'); await click('[data-act=startGame]'); await sleep(100);
    // сброс всей игры: снова выбор героя, золото и дорога с нуля
    await ev('S.st.coins = 999; S.st.pos = 7; S.save()');
    await click('[data-act=hero]'); await click('[data-act=restart]'); await click('[data-act=restartGo][data-m=all]'); await sleep(80);
    for (const k of '5678') await click(`[data-act=pinKey][data-k="${k}"]`); await sleep(100);
    if ((await scrName()) !== 'scr-pick' || (await ev('S.st.pos + "|" + S.st.coins + "|" + S.st.hero.name')) !== '0|' + (await ev('S.def().coins')) + '|Аня') errors.push('сброс всей игры не сработал: ' + await scrName() + ' ' + await ev('S.st.pos + "|" + S.st.coins'));
    await click('[data-act=cls][data-c=archer]'); await click('[data-act=startGame]'); await sleep(100);
    await click('[data-act=logout]'); await sleep(100);
    await shot('19j-login-two');
    const maxId = await ev(`S.players().find(p => p.name === 'Ученик').id`);
    await click(`[data-act=pickPlayer][data-id="${maxId}"]`);
    for (const k of '0000') await click(`[data-act=pinKey][data-k="${k}"]`);
    if ((await scrName()) !== 'scr-pin') errors.push('неверный PIN пустил в игру');
    for (const k of '1234') await click(`[data-act=pinKey][data-k="${k}"]`);
    await sleep(100);
    if ((await ev('S.st.hero.name + "|" + S.st.pos')) !== 'Ученик|' + pos1) errors.push('после входа не тот прогресс: ' + await ev('S.st.hero.name + "|" + S.st.pos'));
    await click('[data-act=parent]');
    for (const k of '12341234') { await click(`[data-act=pinKey][data-k="${k}"]`); }
    await sleep(100);
    await shot('21-parent');
    await click('[data-act=ptab][data-t=settings]'); await sleep(100); await shot('22-settings');
    // «Математика в уме»: по умолчанию включена, выключается в настройках родителя
    if ((await ev('S.st.settings.mental')) !== true) errors.push('режим «в уме» не включён по умолчанию');
    await ev(`(function(){var s=document.querySelector('[data-set=mental]'); s.value='выкл'; s.dispatchEvent(new Event('change',{bubbles:true})); return 1;})()`);
    if ((await ev('S.st.settings.mental + "|" + /столбиком/.test(GEN["m.add"]().rule)')) !== 'false|true') errors.push('переключатель «в уме» не выключает режим');
    await ev(`(function(){var s=document.querySelector('[data-set=mental]'); s.value='вкл'; s.dispatchEvent(new Event('change',{bubbles:true})); return 1;})()`);
    if ((await ev('S.st.settings.mental')) !== true) errors.push('переключатель «в уме» не включает режим обратно');
    const st = await ev('JSON.stringify({pos:S.st.pos, hero:S.st.hero, coins:S.st.coins, err:S.st.errors.length, beasts:Object.keys(S.st.bestiary).length, days:S.st.days, ach:Object.keys(S.st.ach)})');
    console.log('Состояние:', st);
  } catch (e) { errors.push('СБОЙ: ' + e.message); try { await shot('99-crash'); } catch (_) { } }

  ch.kill();
  setTimeout(() => { try { fs.rmSync(prof, { recursive: true, force: true }); } catch (e) { } }, 1500);
  console.log('Скриншоты:', OUT);
  console.log(errors.length ? 'ПРОБЛЕМЫ:\n' + errors.join('\n') : 'Прогон без ошибок');
  setTimeout(() => process.exit(errors.length ? 1 : 0), 1600);
})();
