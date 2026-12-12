/* RPG: герой и классы с умениями, предметы (редкость, случайные характеристики, прочность, улучшение),
   добыча, сила монстров, опыт, квесты дня.
   Баланс: монстр рассчитан так, что при «нормальном» снаряжении для этой земли его убивают ~9 верных ответов,
   а герой выдерживает ~3 удара (настройка родителя «ошибок можно» + 1). Снаряжение и случайность сдвигают обе цифры. */
var RPG = (function () {
  var CLASSES = {
    warrior: { name: 'Воин', icon: '⚔️', skin: '🦸', desc: 'Удар сильнее на 20%, здоровья больше на 15%', dmg: 1.2, hp: 1.15, crit: 0, gold: 0, energy: 0, shot: '',
      skills: [
        { id: 'power', name: 'Мощный удар', icon: 'sword-brandish', cost: 3, lvl: 1, text: 'Следующий верный ответ бьёт ×2,5' },
        { id: 'stance', name: 'Железная стойка', icon: 'magic-shield', cost: 4, lvl: 3, once: true, text: 'Следующий удар монстра не пройдёт' },
        { id: 'shout', name: 'Боевой клич', icon: 'lightning-shout', cost: 6, lvl: 6, text: '3 следующих удара ×1,5 и +1 🪙 за каждый' }] },
    mage: { name: 'Маг', icon: '🔮', skin: '🧙', desc: 'Крит на 10% чаще, бой начинается с 1 ⚡', dmg: 1, hp: 1, crit: 10, gold: 0, energy: 1, shot: '🔥',
      skills: [
        { id: 'wisdom', name: 'Свиток мудрости', icon: 'scroll-unfurled', cost: 2, lvl: 1, text: 'Показывает правило к заданию' },
        { id: 'fireball', name: 'Огненный шар', icon: 'fireball', cost: 5, lvl: 3, text: 'Сразу наносит двойной урон (добить можно только ответом)' },
        { id: 'heal', name: 'Исцеление', icon: 'heart-plus', cost: 5, lvl: 6, once: true, text: 'Восстанавливает 40% здоровья' }] },
    archer: { name: 'Лучник', icon: '🏹', skin: '🧝', desc: 'Золота на 15% больше, крит на 5% чаще, меткость +5%', dmg: 1, hp: 1, crit: 5, gold: 15, energy: 0, acc: 5, shot: '➶',
      skills: [
        { id: 'aim', name: 'Меткий глаз', icon: 'arrow-scope', cost: 3, lvl: 1, text: 'Следующий верный ответ — точно крит' },
        { id: 'scout', name: 'Разведка', icon: 'eye-target', cost: 3, lvl: 3, text: 'Убирает один неверный вариант или говорит, сколько цифр в ответе' },
        { id: 'trap', name: 'Ловушка', icon: 'wolf-trap', cost: 5, lvl: 6, once: true, text: 'Монстр промахнётся 2 раза' }] }
  };
  var PETS = [
    { id: 'none', name: 'Без питомца', icon: '➖', gold: 0, price: 0 },
    { id: 'wolf', name: 'Волчонок', icon: '🐺', gold: 5, price: 100 },
    { id: 'owl', name: 'Сова мудрости', icon: '🦉', gold: 10, price: 250 },
    { id: 'fox', name: 'Лис-хитрец', icon: '🦊', gold: 12, price: 350 },
    { id: 'dragon', name: 'Дракончик', icon: '🐉', gold: 20, price: 700 },
    { id: 'unicorn', name: 'Единорог', icon: '🦄', gold: 25, price: 1000 }
  ];
  var SKINS = [['🦸', 0], ['🧙', 0], ['🧝', 0], ['🥷', 120], ['🤺', 120], ['🦹', 200], ['🐺', 200], ['🧛', 250],
    ['🧟', 300], ['🤖', 300], ['👨‍🚀', 350], ['🐲', 500]];
  var POTION_PRICE = 40;
  var TITLES = [[1, 'Новичок'], [3, 'Оруженосец'], [5, 'Стражник'], [8, 'Рыцарь'], [12, 'Ветеран'], [16, 'Чемпион'],
    [20, 'Герой'], [25, 'Легенда'], [30, 'Мастер знаний']];

  /* ---------- предметы ---------- */
  var RARITY = [
    { name: 'Обычный', color: '#b8bccf', mult: 1, extra: 0 }, { name: 'Редкий', color: '#4da3ff', mult: 1.3, extra: 1 },
    { name: 'Эпический', color: '#c07bff', mult: 1.7, extra: 2 }, { name: 'Легендарный', color: '#ff9f1c', mult: 2.2, extra: 3 }];
  var SLOT = { weapon: { name: 'Оружие', dur: 120 }, helm: { name: 'Шлем', dur: 40 }, armor: { name: 'Броня', dur: 40 }, amulet: { name: 'Амулет', dur: 25 } };
  var SLOTS = ['weapon', 'helm', 'armor', 'amulet'];
  var WEAPON_CLS = { 'w-staff': 'mage', 'w-cwand': 'mage', 'w-wand0': 'mage', 'w-moonstaff': 'mage', 'w-firestaff': 'mage', 'w-starstaff': 'mage',
    'w-pocketbow': 'archer', 'w-longbow': 'archer', 'w-bow0': 'archer', 'w-crossbow': 'archer', 'w-heavycb': 'archer', 'w-elfbow': 'archer', 'w-sunbow': 'archer' };
  var STAT = { atk: ['Сила', '⚔️', ''], crit: ['Крит', '💥', '%'], hp: ['Здоровье', '❤️', ''], def: ['Защита', '🛡️', ''],
    xp: ['Опыт', '✨', '%'], gold: ['Золото', '🪙', '%'], energy: ['Энергия в начале боя', '⚡', ''], acc: ['Меткость', '🎯', '%'] };
  // [id, слот, ступень 0–5, название, иконка, {характеристики обычного предмета 1-й земли}]
  var BASES = [
    ['w-rusty', 'weapon', 0, 'Ржавый меч', 'rusty-sword', { atk: 4, crit: 2 }], ['w-dagger', 'weapon', 0, 'Кинжал', 'plain-dagger', { atk: 3, crit: 6 }],
    ['w-stoneaxe', 'weapon', 0, 'Каменный топор', 'stone-axe', { atk: 5 }], ['w-pocketbow', 'weapon', 1, 'Короткий лук', 'pocket-bow', { atk: 5, crit: 4, acc: 3 }],
    ['w-broad', 'weapon', 1, 'Широкий меч', 'broadsword', { atk: 7, crit: 3 }], ['w-battleaxe', 'weapon', 1, 'Боевой топор', 'battle-axe', { atk: 8, crit: 1 }],
    ['w-staff', 'weapon', 1, 'Посох мага', 'wizard-staff', { atk: 6, crit: 7 }], ['w-mace', 'weapon', 2, 'Шипастая булава', 'spiked-mace', { atk: 10, crit: 2 }],
    ['w-longbow', 'weapon', 2, 'Длинный лук', 'bow-arrow', { atk: 8, crit: 7, acc: 4 }], ['w-cwand', 'weapon', 2, 'Кристальный жезл', 'crystal-wand', { atk: 8, crit: 10 }],
    ['w-trident', 'weapon', 3, 'Трезубец', 'trident', { atk: 12, crit: 6 }], ['w-warhammer', 'weapon', 3, 'Боевой молот', 'warhammer', { atk: 14, crit: 3 }],
    ['w-rune', 'weapon', 3, 'Рунный меч', 'rune-sword', { atk: 12, crit: 8 }], ['w-thor', 'weapon', 4, 'Молот грома', 'thor-hammer', { atk: 17, crit: 6 }],
    ['w-ftrident', 'weapon', 4, 'Огненный трезубец', 'flaming-trident', { atk: 15, crit: 10 }], ['w-zeus', 'weapon', 5, 'Клинок Зевса', 'zeus-sword', { atk: 20, crit: 10 }],
    ['w-energy', 'weapon', 5, 'Световой меч', 'energy-sword', { atk: 22, crit: 8 }],
    ['w-wand0', 'weapon', 0, 'Палочка ученика', 'crystal-wand', { atk: 4, crit: 6 }], ['w-moonstaff', 'weapon', 3, 'Лунный посох', 'wizard-staff', { atk: 11, crit: 10 }],
    ['w-firestaff', 'weapon', 4, 'Огненный посох', 'wizard-staff', { atk: 15, crit: 11 }], ['w-starstaff', 'weapon', 5, 'Звёздный посох', 'wizard-staff', { atk: 20, crit: 12 }],
    ['w-bow0', 'weapon', 0, 'Самодельный лук', 'pocket-bow', { atk: 4, crit: 3, acc: 2 }], ['w-crossbow', 'weapon', 2, 'Арбалет', 'bow-arrow', { atk: 10, crit: 4, acc: 3 }],
    ['w-heavycb', 'weapon', 3, 'Тяжёлый арбалет', 'bow-arrow', { atk: 13, crit: 5, acc: 4 }], ['w-elfbow', 'weapon', 4, 'Эльфийский лук', 'bow-arrow', { atk: 15, crit: 9, acc: 5 }],
    ['w-sunbow', 'weapon', 5, 'Солнечный лук', 'bow-arrow', { atk: 20, crit: 10, acc: 6 }],
    ['h-light', 'helm', 0, 'Кожаный шлем', 'light-helm', { hp: 10, def: 1 }], ['h-wood', 'helm', 0, 'Деревянный шлем', 'wooden-helmet', { hp: 8, def: 2 }],
    ['h-visor', 'helm', 1, 'Шлем с забралом', 'visored-helm', { hp: 16, def: 2 }], ['h-viking', 'helm', 1, 'Шлем викинга', 'viking-helmet', { hp: 14, def: 3 }],
    ['h-spartan', 'helm', 2, 'Шлем спартанца', 'spartan-helmet', { hp: 20, def: 4 }], ['h-horned', 'helm', 2, 'Рогатый шлем', 'horned-helm', { hp: 22, def: 3 }],
    ['h-samurai', 'helm', 3, 'Шлем самурая', 'samurai-helmet', { hp: 26, def: 5 }], ['h-knight', 'helm', 3, 'Шлем чёрного рыцаря', 'black-knight-helm', { hp: 28, def: 5 }],
    ['h-overlord', 'helm', 4, 'Шлем повелителя', 'overlord-helm', { hp: 34, def: 6 }], ['h-warlord', 'helm', 5, 'Шлем полководца', 'warlord-helmet', { hp: 40, def: 8 }],
    ['a-vest', 'armor', 0, 'Кожаная куртка', 'leather-vest', { def: 4, hp: 8 }], ['a-robe', 'armor', 0, 'Мантия', 'robe', { def: 3, hp: 12 }],
    ['a-leather', 'armor', 1, 'Кожаный доспех', 'leather-armor', { def: 6, hp: 12 }], ['a-chain', 'armor', 1, 'Кольчуга', 'layered-armor', { def: 8, hp: 8 }],
    ['a-breast', 'armor', 2, 'Кираса', 'breastplate', { def: 10, hp: 14 }], ['a-chest', 'armor', 2, 'Латы', 'chest-armor', { def: 11, hp: 12 }],
    ['a-ninja', 'armor', 3, 'Доспех ниндзя', 'ninja-armor', { def: 12, hp: 20 }], ['a-spiked', 'armor', 3, 'Шипастый доспех', 'spiked-armor', { def: 15, hp: 14 }],
    ['a-heart', 'armor', 4, 'Доспех храброго сердца', 'heart-armor', { def: 17, hp: 24 }], ['a-cape', 'armor', 5, 'Доспех героя', 'cape-armor', { def: 22, hp: 28 }],
    ['m-fang', 'amulet', 0, 'Ожерелье из клыков', 'primitive-necklace', { gold: 5 }], ['m-feather', 'amulet', 0, 'Ожерелье из перьев', 'feather-necklace', { xp: 5 }],
    ['m-pendant', 'amulet', 1, 'Самоцвет', 'gem-pendant', { crit: 4 }], ['m-tribal', 'amulet', 1, 'Амулет племени', 'tribal-pendant', { energy: 1 }],
    ['m-power', 'amulet', 2, 'Кольцо силы', 'power-ring', { atk: 4 }], ['m-emerald', 'amulet', 2, 'Изумрудное ожерелье', 'emerald-necklace', { xp: 10 }],
    ['m-gems', 'amulet', 3, 'Ожерелье мудрости', 'gem-necklace', { xp: 14 }], ['m-skull', 'amulet', 3, 'Кольцо черепа', 'skull-ring', { crit: 8 }],
    ['m-fire', 'amulet', 4, 'Огненное кольцо', 'fire-ring', { atk: 8 }], ['m-eye', 'amulet', 5, 'Всевидящее око', 'all-seeing-eye', { energy: 2, acc: 4 }]
  ].map(function (b) { return { id: b[0], slot: b[1], tier: b[2], name: b[3], icon: b[4], st: b[5], cls: b[1] === 'weapon' ? WEAPON_CLS[b[0]] || 'warrior' : null }; });
  function base(id) { return BASES.find(function (b) { return b.id === id; }) || BASES[0]; }
  // у каждого класса своё оружие: воин — мечи, топоры, молоты; маг — палочки и посохи; лучник — луки и арбалеты
  function forClass(it, cls) { var b = base(it.base); return !b.cls || b.cls === cls; }
  var STARTER = { warrior: 'w-rusty', mage: 'w-wand0', archer: 'w-bow0' };
  function tierOf(g) { return Math.min(5, Math.floor(g / 3)); }
  // рост характеристики с землёй: сила/здоровье/защита растут быстрее процентов; энергия не растёт
  function scale(stat, v, ilvl, mult) {
    if (stat === 'energy') return Math.max(1, Math.round(v));
    var f = stat === 'atk' || stat === 'hp' || stat === 'def' ? 1 + 0.12 * ilvl : 1 + 0.05 * ilvl;
    return Math.max(1, Math.round(v * f * mult));
  }
  var EXTRA = { atk: 2, crit: 2, hp: 6, def: 2, xp: 3, gold: 3, acc: 2 };
  function makeItem(st, baseId, ilvl, r) {
    var b = base(baseId), R = RARITY[r], s = {};
    for (var k in b.st) s[k] = scale(k, b.st[k] * (0.9 + Math.random() * 0.2), ilvl, R.mult);
    U.sample(Object.keys(EXTRA).filter(function (k) { return !b.st[k]; }), R.extra).forEach(function (k) { s[k] = scale(k, EXTRA[k], ilvl, R.mult); });
    var max = Math.round(SLOT[b.slot].dur * (1 + 0.35 * r));
    return { uid: ++st.itemSeq, base: b.id, slot: b.slot, r: r, ilvl: ilvl, up: 0, st: s, dur: max, max: max };
  }
  function itemStats(it) {
    var out = {};
    if (!it || it.dur <= 0) return out;
    // улучшение: +12% за уровень, но не меньше +1 — иначе у слабых вещей «+1» ничего не менял бы
    for (var k in it.st) out[k] = k === 'energy' ? Math.max(1, Math.round(it.st[k])) : Math.max(it.st[k] + it.up, Math.round(it.st[k] * (1 + 0.12 * it.up)));
    return out;
  }
  // одно число «насколько вещь хороша» — для сравнения и выбора, что разобрать
  var WEIGHT = { atk: 3, crit: 1.5, hp: 0.6, def: 2, xp: 1, gold: 1, energy: 8, acc: 1.5 };
  function power(it) { var s = itemStats(Object.assign({}, it, { dur: 1 })), p = 0; for (var k in s) p += s[k] * WEIGHT[k]; return Math.round(p); }
  function itemName(it) { return base(it.base).name + (it.up ? ' +' + it.up : ''); }
  function equipped(st) { return SLOTS.map(function (sl) { return st.inv.find(function (x) { return x.uid === st.eq[sl]; }); }).filter(Boolean); }
  function repairCost(it) { return Math.ceil((it.max - it.dur) * (1 + base(it.base).tier) * 0.4); }
  function upgradeCost(it) { return { gold: 25 * (it.up + 1) * (1 + base(it.base).tier), crystals: (it.up + 1) * 2 }; }
  function scrapValue(it) { return 1 + it.r * 2 + it.up; }
  function starterItems(st) {
    var w = makeItem(st, STARTER[st.hero.cls] || 'w-rusty', 0, 0), a = makeItem(st, 'a-vest', 0, 0);
    st.inv.push(w, a); st.eq.weapon = w.uid; st.eq.armor = a.uid;
  }
  // оружие чужого класса в руках героя превращается в оружие его класса той же ступени, редкости и улучшения
  function convertWeapon(st, it, cls) {
    var b = base(it.base), list = BASES.filter(function (x) { return x.cls === cls; });
    var same = list.filter(function (x) { return x.tier === b.tier; });
    if (!same.length) same = [list.slice().sort(function (x, y) { return Math.abs(x.tier - b.tier) - Math.abs(y.tier - b.tier); })[0]];
    var n = makeItem(st, U.pick(same).id, it.ilvl, it.r);
    st.itemSeq--; // uid остаётся прежним
    it.base = n.base; it.st = n.st; it.dur = Math.min(it.dur, n.max); it.max = n.max;
  }
  function fixWeapons(st) {
    var n = 0;
    function fix(eq, cls) { var it = cls && st.inv.find(function (x) { return x.uid === eq.weapon; }); if (it && !forClass(it, cls)) { convertWeapon(st, it, cls); n++; } }
    fix(st.eq, st.hero.cls);
    for (var k in st.heroes) fix(st.heroes[k].eq, k);
    return n;
  }

  // начать героя заново: уровень 1 и стартовые вещи; прежние вещи остаются в рюкзаке
  function resetHero(st) {
    st.hero.lvl = 1; st.hero.xp = 0;
    st.eq = { weapon: 0, helm: 0, armor: 0, amulet: 0 };
    starterItems(st);
  }
  function rollRarity(odds) { var x = Math.random() * 100, acc = 0; for (var r = 0; r < 4; r++) { acc += odds[r]; if (x < acc) return r; } return 0; }
  function randomBase(slot, tier, cls) {
    slot = slot || U.pick(SLOTS);
    var ok = function (b) { return b.slot === slot && (!cls || !b.cls || b.cls === cls); };
    var t = Math.max(0, tier - (U.chance(0.35) ? 1 : 0)), list = BASES.filter(function (b) { return ok(b) && b.tier === t; });
    if (!list.length) list = BASES.filter(function (b) { return ok(b) && b.tier <= tier; });
    return U.pick(list.length ? list : BASES.filter(ok)).id;
  }
  // добыча чаще для героя, которым играешь; иногда — для других героев
  function lootCls(st) { return U.chance(0.75) ? st.hero.cls : U.pick(Object.keys(CLASSES)); }
  // добыча за победу: шанс и редкость зависят от вида боя
  var DROP = {
    // обычные монстры: вещь — редкость (1 из 10), в основном падают ресурсы для мастерской (dropRes)
    duel: { chance: 0.1, odds: [55, 33, 11, 1] }, horde: { chance: 0.12, odds: [55, 33, 11, 1] }, errors: { chance: 0.15, odds: [50, 35, 13, 2] },
    boss: { chance: 1, odds: [0, 62, 30, 8] }, final: { chance: 1, odds: [0, 0, 70, 30] }
  };
  function loot(st, g, kind) {
    var d = DROP[kind] || DROP.duel;
    if (!U.chance(d.chance)) return null;
    return makeItem(st, randomBase(null, tierOf(g), lootCls(st)), g, rollRarity(d.odds));
  }
  // товары дня в лавке: по вещи на слот, обычные или редкие, ступень по текущей земле
  function shopItems(st, g) {
    var today = U.today();
    if (!st.shop || st.shop.date !== today || st.shop.tier !== tierOf(g) || st.shop.cls !== st.hero.cls) {
      st.shop = { date: today, tier: tierOf(g), cls: st.hero.cls, items: SLOTS.map(function (sl) { return makeItem(st, randomBase(sl, tierOf(g), st.hero.cls), g, U.chance(0.25) ? 1 : 0); }) };
    }
    return st.shop.items;
  }
  function price(it) { return Math.round((40 + 30 * base(it.base).tier) * (1 + it.r * 1.5) * (1 + it.ilvl * 0.05)); }

  /* ---------- герой ---------- */
  function need(lvl) { return 60 * lvl + 20 * lvl * lvl; }
  function title(lvl) { var t = TITLES[0][1]; TITLES.forEach(function (x) { if (lvl >= x[0]) t = x[1]; }); return t; }
  function find(list, id) { return list.find(function (x) { return x.id === id; }) || list[0]; }
  function stats(st) {
    var h = st.hero, c = CLASSES[h.cls] || CLASSES.warrior, p = find(PETS, h.pet);
    var s = { atk: 10 + 2 * (h.lvl - 1), hp: 100 + 8 * (h.lvl - 1), def: 0, crit: 5 + c.crit, xp: 0, gold: p.gold + c.gold, energy: c.energy, acc: c.acc || 0 };
    equipped(st).forEach(function (it) { var x = itemStats(it); for (var k in x) s[k] += x[k]; });
    s.atk = Math.round(s.atk * c.dmg); s.hp = Math.round(s.hp * c.hp);
    s.cls = c; s.pet = p; s.title = title(h.lvl);
    s.weapon = st.inv.find(function (x) { return x.uid === st.eq.weapon; }) || null;
    return s;
  }
  /* ---------- несколько героев у игрока ----------
     Уровень, опыт, надетое, облик и питомец — у каждого героя свои; рюкзак, золото и дорога — общие.
     Новый герой начинает на 3 уровня ниже лучшего и получает двойной опыт, пока отстаёт на 2+ уровня. */
  function topOther(st) { var m = 0; for (var k in st.heroes) m = Math.max(m, st.heroes[k].lvl); return m; }
  function catchUp(st) { return topOther(st) - st.hero.lvl >= 2; }
  function wornBy(st, uid) {
    for (var k in st.heroes) { var e = st.heroes[k].eq; for (var sl in e) if (e[sl] === uid) return k; }
    return null;
  }
  function heroCard(st, cls) {
    if (st.hero.cls === cls) return { lvl: st.hero.lvl, avatar: st.avatar, active: true };
    var h = st.heroes[cls];
    return h ? { lvl: h.lvl, avatar: h.avatar } : { lvl: Math.max(1, Math.max(st.hero.lvl, topOther(st)) - 3), avatar: CLASSES[cls].skin, fresh: true };
  }
  function switchHero(st, cls) {
    var h = st.hero;
    if (h.cls === cls || !CLASSES[cls]) return;
    var start = Math.max(1, Math.max(h.lvl, topOther(st)) - 3);
    st.heroes[h.cls] = { lvl: h.lvl, xp: h.xp, eq: st.eq, avatar: st.avatar, pet: h.pet };
    var n = st.heroes[cls];
    if (!n) {
      n = { lvl: start, xp: 0, eq: { weapon: 0, helm: 0, armor: 0, amulet: 0 }, avatar: CLASSES[cls].skin, pet: h.pet };
      // новичку — лучшее из того, что в рюкзаке никто не носит
      SLOTS.forEach(function (sl) {
        var free = st.inv.filter(function (x) { return x.slot === sl && x.dur > 0 && !wornBy(st, x.uid) && forClass(x, cls); }).sort(function (a, b) { return power(b) - power(a); })[0];
        if (free) n.eq[sl] = free.uid;
      });
      if (!n.eq.weapon) { var w = makeItem(st, STARTER[cls], 0, 0); st.inv.push(w); n.eq.weapon = w.uid; }
    }
    delete st.heroes[cls];
    h.cls = cls; h.lvl = n.lvl; h.xp = n.xp; h.pet = n.pet; st.eq = n.eq; st.avatar = n.avatar;
    if (st.owned.indexOf(st.avatar) < 0) st.owned.push(st.avatar);
  }
  // надеть вещь: если её носит другой герой — снимаем с него
  function takeFromOthers(st, uid) {
    for (var k in st.heroes) { var e = st.heroes[k].eq; for (var sl in e) if (e[sl] === uid) e[sl] = 0; }
  }

  function gainXP(st, n) {
    var h = st.hero, ups = [];
    h.xp += catchUp(st) ? n * 2 : n;
    while (h.xp >= need(h.lvl)) { h.xp -= need(h.lvl); h.lvl++; ups.push(h.lvl); }
    return ups;
  }

  /* ---------- монстры ---------- */
  var ROMAN = ['', '', ' II', ' III', ' IV', ' V', ' VI', ' VII', ' VIII', ' IX', ' X'];
  // кто ждёт на уровне дороги; в кругах повторения монстры сильнее и с номером круга: «Серый волк II»
  function monster(info) {
    var land = info.land, c = info.circle || 0, lvl = c * 30 + info.rr * 2 + Math.min(info.slot, 3) + 1, suf = c ? (ROMAN[c + 1] || ' ' + (c + 1)) : '';
    if (info.final) return { icon: FINAL_BOSS[0], name: FINAL_BOSS[1] + suf, base: FINAL_BOSS[1], lvl: lvl + 5, boss: true, final: true, abil: ['regen', 'fury'] };
    if (info.kind === 'boss') return { icon: land.boss[0], name: land.boss[1] + suf, base: land.boss[1], lvl: lvl + 2, boss: true, abil: [BOSS_ORDER[info.region % BOSS_ORDER.length]] };
    if (info.kind === 'mult') return { icon: land.horde[0], name: land.horde[1] + suf, base: land.horde[1], lvl: lvl, horde: true };
    var m = land.mobs[[0, 1, 0, 2, 3][info.slot] || 0];
    return { icon: m[0], name: m[1] + suf, base: m[1], lvl: lvl };
  }
  // «нормальный» герой на земле g — под него считаются монстры: ожидаемый уровень + обычные вещи этой земли
  function expLvl(g) { return 1 + Math.round(3.5 * Math.sqrt(g)); }
  function parItem(slot, g) {
    var b = BASES.filter(function (x) { return x.slot === slot && x.tier === tierOf(g); })[0], s = {};
    for (var k in b.st) s[k] = scale(k, b.st[k], g, 1);
    return s;
  }
  function par(g) {
    var L = expLvl(g), w = parItem('weapon', g), h = parItem('helm', g), a = parItem('armor', g);
    return { atk: 10 + 2 * (L - 1) + (w.atk || 0), hp: 100 + 8 * (L - 1) + (h.hp || 0) + (a.hp || 0), def: (h.def || 0) + (a.def || 0) };
  }
  // здоровье и сила монстра: ~hits верных ответов, чтобы убить; ~«ошибок можно»+1 ударов, чтобы убить героя
  // способности боссов — у каждого босса земли одна, у Повелителя Дороги две
  var BOSS_SKILLS = {
    regen: { name: 'Регенерация', icon: '💚', text: 'после каждой твоей ошибки лечится на 8% здоровья' },
    armor: { name: 'Каменная кожа', icon: '🪨', text: 'первые 3 удара по нему проходят вполсилы' },
    dodge: { name: 'Ловкач', icon: '💨', text: 'уворачивается заметно чаще' },
    fury: { name: 'Ярость', icon: '😡', text: 'на половине здоровья бьёт на 30% сильнее' }
  };
  var BOSS_ORDER = ['regen', 'armor', 'dodge', 'fury'];
  // уворот: редко и не дважды подряд (следит бой); меткость героя снижает шанс
  function dodgeChance(mob, H) {
    var base = mob.boss ? (mob.abil && mob.abil.indexOf('dodge') >= 0 ? 14 : 6) : mob.horde ? 3 : 5;
    return Math.max(0, base - (H.acc || 0));
  }
  // k — монстр поляны на уровень-два сильнее обычного (1 + 0,08 за уровень)
  function foe(g, sp, settings, isBoss, k) {
    var p = par(g), b = (isBoss ? 1.1 : 1) * (k || 1), toDie = (settings.allowErr || 2) + 1;
    return {
      hp: Math.round((sp.hits || 9) * p.atk * 1.15 * (0.85 + Math.random() * 0.35) * b), // 1,15 — средняя прибавка от критов и серий
      atk: Math.round(p.hp / toDie * (100 + p.def) / 100 * (0.85 + Math.random() * 0.35) * b),
      toDie: toDie
    };
  }
  // урон по герою: защита снижает, но не меньше «умрёт за toDie+2» и не больше половины здоровья — с одного удара не убить
  function hurt(f, H) {
    var d = f.atk * 100 / (100 + H.def);
    return Math.round(Math.min(Math.max(d, H.hp / (f.toDie + 2)), H.hp * 0.55));
  }
  function allMonsters() {
    var out = [];
    LANDS.forEach(function (l, i) {
      l.mobs.concat([l.horde, l.boss]).forEach(function (m) { out.push({ land: i, icon: m[0], name: m[1] }); });
    });
    out.push({ land: -1, icon: FINAL_BOSS[0], name: FINAL_BOSS[1] });
    return out;
  }

  /* ---------- ресурсы, мастерская, продажа, торговец ---------- */
  var RES = {
    wood: { name: 'Древесина', icon: '🪵', sell: 4, buy: 15 }, ore: { name: 'Железная руда', icon: '⛏️', sell: 6, buy: 20 },
    leather: { name: 'Кожа', icon: '🟫', sell: 5, buy: 18 }, essence: { name: 'Магическая эссенция', icon: '✨', sell: 25, buy: 80 }
  };
  // что чаще падает в землях (по порядку LANDS): лес — дерево, горы и вулкан — руда, пустыня и море — кожа, замок и космос — эссенция
  var LAND_RES = ['wood', 'wood', 'leather', 'ore', 'leather', 'ore', 'ore', 'leather', 'essence', 'essence'];
  function dropRes(g, kind) {
    var n = U.rnd(2, 3) + (kind === 'boss' ? 2 : kind === 'final' ? 4 : 0), out = {};
    var essChance = kind === 'boss' || kind === 'final' ? 0.35 : 0.08, fav = LAND_RES[g % LAND_RES.length];
    for (var i = 0; i < n; i++) {
      var r = Math.random() < essChance ? 'essence' : Math.random() < 0.6 ? fav : U.pick(['wood', 'ore', 'leather']);
      out[r] = (out[r] || 0) + 1;
    }
    return out;
  }
  // рецепты мастерской: из чего собрать вещь слота; с эссенцией выше шанс редкой
  var RECIPES = {
    weapon: { ore: 4, wood: 2 }, helm: { ore: 3, leather: 1 }, armor: { leather: 4, ore: 2 }, amulet: { essence: 1, wood: 2 }
  };
  function craftGold(g) { return 20 + 10 * tierOf(g); }
  function craft(st, slot, g, boost) {
    var odds = boost ? [0, 55, 35, 10] : [35, 48, 15, 2];
    return makeItem(st, randomBase(slot, tierOf(g), st.hero.cls), g, rollRarity(odds));
  }
  function sellPrice(it) { return Math.max(5, Math.round(price(it) * 0.3 * (1 + 0.15 * it.up))); }
  // усиления на один бой (продаёт торговец)
  var BUFFS = {
    str: { name: 'Эликсир силы', icon: '🧪', text: 'сила удара +25% на один бой', price: 70 },
    acc: { name: 'Свиток меткости', icon: '📜', text: 'монстр не увернётся весь бой', price: 50 }
  };
  // странствующий торговец земли: 2 вещи ступенью сильнее (эпические, иногда легендарные), меняются раз в день
  function merchantStock(st, region) {
    st.merchants = st.merchants || {};
    var key = U.today(), m = st.merchants[region];
    if (!m || m.date !== key) {
      var t = Math.min(5, tierOf(region) + 1), slots = U.sample(SLOTS, 2);
      m = st.merchants[region] = { date: key, items: slots.map(function (sl) {
        return makeItem(st, randomBase(sl, t, st.hero.cls), region + 2, U.chance(0.2) ? 3 : 2);
      }) };
    }
    return m.items;
  }

  /* ---------- квесты дня ---------- */
  var QUESTS = [
    { id: 'wins', text: 'Победи 3 монстров', key: 'wins', goal: 3, gold: 40 },
    { id: 'ok', text: 'Дай 30 верных ответов', key: 'ok', goal: 30, gold: 40 },
    { id: 'combo', text: 'Сделай серию из 10 верных ответов', key: 'combo', goal: 10, gold: 50 },
    { id: 'perfect', text: 'Победи, не получив ни одного удара', key: 'perfect', goal: 1, gold: 50 },
    { id: 'fixed', text: 'Победи 3 призраков ошибок', key: 'fixed', goal: 3, gold: 50 },
    { id: 'mult', text: 'Реши 20 примеров на умножение', key: 'mult', goal: 20, gold: 40 },
    { id: 'min', text: 'Позанимайся 15 минут', key: 'min', goal: 15, gold: 40 },
    { id: 'crit', text: 'Нанеси 5 критических ударов', key: 'crit', goal: 5, gold: 40 },
    { id: 'skill', text: 'Примени умения 4 раза', key: 'skill', goal: 4, gold: 40 },
    { id: 'loot', text: 'Добудь 2 предмета', key: 'loot', goal: 2, gold: 50 }
  ];
  function quests(st) {
    var today = U.today();
    if (!st.quests || st.quests.date !== today) {
      var seed = Number(today.replace(/-/g, '')) % 233280, ids = [];
      while (ids.length < 3) {
        seed = (seed * 9301 + 49297) % 233280;
        var id = QUESTS[Math.floor(seed / 233280 * QUESTS.length)].id;
        if (ids.indexOf(id) < 0) ids.push(id);
      }
      st.quests = { date: today, ids: ids, claimed: {} };
    }
    var d = st.days[today] || {};
    return st.quests.ids.map(function (id) {
      var q = QUESTS.find(function (x) { return x.id === id; });
      var have = q.key === 'min' ? Math.floor((d.sec || 0) / 60) : (d[q.key] || 0);
      return { id: id, text: q.text, goal: q.goal, gold: q.gold, have: Math.min(have, q.goal), done: have >= q.goal, claimed: !!st.quests.claimed[id] };
    });
  }

  return {
    RES: RES, RECIPES: RECIPES, BUFFS: BUFFS, BOSS_SKILLS: BOSS_SKILLS, dodgeChance: dodgeChance, dropRes: dropRes, craft: craft, craftGold: craftGold,
    sellPrice: sellPrice, merchantStock: merchantStock, resetHero: resetHero, forClass: forClass, fixWeapons: fixWeapons,
    CLASSES: CLASSES, PETS: PETS, SKINS: SKINS, POTION_PRICE: POTION_PRICE, RARITY: RARITY, SLOT: SLOT, SLOTS: SLOTS, STAT: STAT, BASES: BASES,
    base: base, tierOf: tierOf, makeItem: makeItem, itemStats: itemStats, power: power, itemName: itemName, equipped: equipped,
    repairCost: repairCost, upgradeCost: upgradeCost, scrapValue: scrapValue, starterItems: starterItems, loot: loot, shopItems: shopItems, price: price,
    need: need, title: title, stats: stats, gainXP: gainXP, switchHero: switchHero, heroCard: heroCard, wornBy: wornBy, catchUp: catchUp, takeFromOthers: takeFromOthers, monster: monster, foe: foe, hurt: hurt, par: par, allMonsters: allMonsters, quests: quests, find: find
  };
})();
