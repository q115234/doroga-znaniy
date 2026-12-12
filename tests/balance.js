// Баланс боя цифрами: node tests/balance.js
// Сколько верных ответов нужно на монстра и на каком ударе погибает герой — для разного героя и снаряжения.
// Ориентир: «нормальное» снаряжение — ~9 ответов и гибель на ~3-м ударе; сильное — меньше ответов, больше ударов.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ctx = { console, Math, JSON, Date, Array, Object, String, Number };
ctx.window = ctx; ctx.localStorage = { getItem: () => null, setItem: () => { } };
vm.createContext(ctx);
for (const f of ['util', 'icons', 'bank-rus', 'gen-rus', 'gen-math', 'lands', 'topics', 'rpg', 'store'])
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'app', 'js', f + '.js'), 'utf8'), ctx);
vm.runInContext('S.load(); this.S = S; this.RPG = RPG; this.LEVEL = LEVEL;', ctx);
const { S, RPG, LEVEL } = ctx, st = S.st;

const avg = (f, n = 600) => { let a = 0; for (let i = 0; i < n; i++) a += f(); return a / n; };
function equip(cls, lvl, g, r) {
  st.hero.cls = cls; st.hero.lvl = lvl; st.inv = []; st.eq = { weapon: 0, helm: 0, armor: 0, amulet: 0 };
  if (r < 0) { RPG.starterItems(st); return RPG.stats(st); }
  for (const sl of ['weapon', 'helm', 'armor']) {
    const b = RPG.BASES.filter(x => x.slot === sl && x.tier === RPG.tierOf(g))[0], it = RPG.makeItem(st, b.id, g, r);
    st.inv.push(it); st.eq[sl] = it.uid;
  }
  return RPG.stats(st);
}
const CASES = [
  ['warrior', 1, 0, -1, 'воин-новичок, земля 1, стартовые вещи'], ['mage', 1, 0, -1, 'маг-новичок, земля 1, стартовые вещи'],
  ['mage', 5, 2, 0, 'маг ур.5, земля 3, обычные'], ['mage', 9, 6, 0, 'маг ур.9, земля 7, обычные'], ['mage', 9, 6, 1, 'маг ур.9, земля 7, редкие'],
  ['mage', 12, 12, 0, 'маг ур.12, земля 13, обычные'], ['mage', 12, 12, 2, 'маг ур.12, земля 13, эпические'],
  ['mage', 12, 12, 3, 'маг ур.12, земля 13, легендарные'], ['mage', 8, 12, 0, 'маг ур.8, земля 13, отстал по уровню'],
  ['archer', 14, 16, 1, 'лучник ур.14, круг 2, редкие']
];
const sp = LEVEL.SPEC.math;
for (const [cls, lvl, g, r, label] of CASES) {
  const H = equip(cls, lvl, g, r);
  const hits = avg(() => { const f = RPG.foe(g, sp, st.settings, false); return Math.min(sp.max, Math.max(sp.min, Math.ceil(f.hp / (H.atk * 1.15)))); });
  const die = avg(() => { const f = RPG.foe(g, sp, st.settings, false); return Math.ceil(H.hp / RPG.hurt(f, H)); });
  console.log(label.padEnd(40), 'сила', String(H.atk).padStart(3), '❤', String(H.hp).padStart(4), '🛡', String(H.def).padStart(3),
    '| ответов на монстра ≈', hits.toFixed(1), '| гибель на ударе ≈', die.toFixed(1));
}
