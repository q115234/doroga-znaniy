/* Бой: старт, экран задания, ввод ответа, удары, умения, износ вещей, таймер активного времени. Итоги и добыча — result.js.
   Текущий бой — A.run. Бой идёт, пока жив монстр (mhp; у орды — kills из mobs) и герой (hp).
   Сколько ударов нужно — решает только сила героя против здоровья монстра: здоровье честное, кончилось — монстр повержен. */
(function () {
  var PRAISE = ['Точно!', 'Мощный удар!', 'Верно!', 'Бац!', 'Так держать!', 'Есть пробитие!', 'Отлично!'];
  var st = A.st, hs = A.hs, esc = A.esc;
  var ENERGY_MAX = 10;

  /* ---------- старт ---------- */
  function startLevel(i) {
    var s = st(), info = ROAD.info(i, s), sp = LEVEL.spec(info);
    var lv = LEVEL.build(info, s, S.due(sp.subj, sp.due));
    var foe = A.pendingFoe && A.pendingFoe.i === i ? A.pendingFoe.foe : null;
    begin({ idx: i, info: info, g: info.region, kind: info.kind, tasks: lv.tasks, spec: lv.spec, mob: RPG.monster(info), foe: foe,
      buff: foe ? A.pendingFoe.buff : null });
  }
  // бой с монстром поляны: задания вперемешку по темам его земли
  function startField(id) {
    var s = st(), f = A.fieldFight(id); if (!f) return;
    var sp = LEVEL.spec(f.info), lv = LEVEL.build(f.info, s, S.due(sp.subj, sp.due));
    var pf = A.pendingFoe && A.pendingFoe.f === +id ? A.pendingFoe : null;
    begin({ idx: -2, fieldId: +id, fieldR: f.r, info: f.info, g: f.r, kind: f.info.kind, tasks: lv.tasks, spec: lv.spec, mob: f.mob,
      foe: pf ? pf.foe : null, buff: pf ? pf.buff : null });
  }
  function startErrors() {
    var items = S.errorsForTraining();
    if (!items.length) { A.toast('Призраков нет — подземелье пусто! 🎉'); return; }
    var lv = LEVEL.buildErrors(items, st().settings), here = ROAD.info(st().pos, st());
    begin({ idx: -1, g: here.region, kind: 'errors', tasks: lv.tasks, spec: lv.spec, mob: { icon: '👻', name: 'Призраки ошибок', base: 'Призраки ошибок', lvl: 0, horde: true } });
  }
  function begin(o) {
    var H = hs(), s = st();
    o.foe = o.foe || RPG.foe(o.g, o.spec, s.settings, o.mob.boss, o.mob.k);
    o.horde = !!o.spec.mobs; o.mobs = o.spec.mobs || 0; o.kills = 0;
    o.mhpMax = o.horde ? o.mobs : o.foe.hp; o.mhp = o.mhpMax;
    o.hpMax = H.hp; o.hp = H.hp; o.def = H.def;
    o.energy = Math.min(ENERGY_MAX, H.energy); o.fx = {}; o.used = {};
    o.buff = o.buff || {}; o.armorHits = 0; o.lastDodge = false;
    for (var b in o.buff) if (o.buff[b]) s.buffs[b] = Math.max(0, (s.buffs[b] || 0) - 1);
    o.i = 0; o.correct = 0; o.errors = 0; o.taken = 0; o.combo = 0; o.maxCombo = 0; o.coins = 0; o.xp = 0; o.crits = 0;
    o.act = 0; o.expectSum = 0; o.wrong = []; o.fixed = 0; o.potionUsed = false; o.rage = false;
    A.run = o; A.pendingFoe = null;
    var worn = RPG.equipped(s).filter(function (it) { return it.dur > 0 && it.dur / it.max < 0.15; });
    if (worn.length) A.toast('🔨 ' + RPG.itemName(worn[0]) + ' почти сломан — почини в снаряжении', 3000);
    A.closeModal(); A.scr = 'task'; showTask();
  }
  function showTask() {
    flushFeedbackTime();
    var run = A.run, t = run.tasks[run.i];
    run.t = t; run.inp = ''; run.sel = null; run.state = 'ask'; run.taskAct = 0; run.hint = false; run.scouted = null; run.scoutText = null;
    run.inpF = t.type === 'fields' ? t.fields.map(function () { return ''; }) : t.type === 'frac' ? ['', '', ''] : null;
    run.fi = t.type === 'frac' ? (t.form === 'mixed' ? 0 : 1) : 0;
    run.shownAt = run.lastInput = Date.now();
    A.render();
  }

  /* ---------- экран боя ---------- */
  function canPotion() { var run = A.run; return run && run.mob.boss && !run.potionUsed && st().potions > 0 && run.hp < run.hpMax; }
  function foeState() {
    var run = A.run;
    return run.horde ? { pct: (run.mobs - run.kills) / run.mobs * 100, text: 'осталось ' + (run.mobs - run.kills) } : { pct: run.mhp / run.mhpMax * 100, text: run.mhp + ' / ' + run.mhpMax };
  }
  function hpBar(id, pct, text, cls) { return '<div class="hpbar ' + (cls || '') + '"><i id="' + id + 'f" style="width:' + pct + '%"></i><span id="' + id + 't">' + text + '</span></div>'; }
  function abilBadges(mob) {
    return (mob.abil || []).map(function (a) { var b = RPG.BOSS_SKILLS[a]; return ' <span class="abil" title="' + b.name + ': ' + b.text + '">' + b.icon + '</span>'; }).join('');
  }
  function buffBadges(run) {
    return Object.keys(run.buff).filter(function (b) { return run.buff[b]; })
      .map(function (b) { return ' <span class="abil" title="' + RPG.BUFFS[b].name + '">' + A.art('buff-' + b, RPG.BUFFS[b].icon) + '</span>'; }).join('');
  }
  function arenaHTML() {
    var H = hs(), run = A.run, mob, f = foeState();
    if (run.horde) {
      mob = '<div class="horde" id="horde">';
      for (var k = 0; k < run.mobs; k++) mob += '<span class="' + (k < run.kills ? 'gone' : '') + '">' + A.art(run.mob.base, run.mob.icon) + '</span>';
      mob += '</div>';
    } else mob = '<div class="f-ava big" id="mobAva">' + A.art(run.mob.base, run.mob.icon) + '</div>';
    var wpn = H.weapon ? A.itemIcon(H.weapon, 'f-wpn') : '<span class="f-wpn">👊</span>';
    return '<div class="arena k-' + run.kind + (run.rage ? ' rage' : '') + '" id="arena">' +
      '<div class="fighter hero" id="heroF"><div class="f-ava" id="heroAva">' + A.art(st().avatar) + wpn +
      (H.pet.id !== 'none' ? '<span class="f-pet">' + A.art('pet-' + H.pet.id, H.pet.icon) + '</span>' : '') + '</div>' +
      '<div class="f-name">' + esc(A.heroName()) + ' <small>ур. ' + st().hero.lvl + '</small>' + buffBadges(run) + '</div>' +
      hpBar('hhp', run.hp / run.hpMax * 100, run.hp + ' / ' + run.hpMax, 'hero') + '</div>' +
      '<div class="vs">VS</div>' +
      '<div class="fighter mob" id="mobF">' + mob + '<div class="f-name">' + run.mob.name + (run.mob.lvl ? ' <small>ур. ' + run.mob.lvl + '</small>' : '') + abilBadges(run.mob) + '</div>' +
      hpBar('mhp', f.pct, f.text) + '</div></div>';
  }
  // умения: доступно ли сейчас и почему нет
  function skillState(sk) {
    var run = A.run, t = run.t;
    if (st().hero.lvl < sk.lvl) return { off: true, why: 'откроется на ' + sk.lvl + ' уровне героя', locked: true };
    if (sk.once && run.used[sk.id]) return { off: true, why: 'уже применено в этом бою' };
    if (run.energy < sk.cost) return { off: true, why: 'нужно ' + sk.cost + ' ⚡' };
    if (run.state !== 'ask') return { off: true, why: 'сначала ответь' };
    if (sk.id === 'wisdom' && run.hint) return { off: true, why: 'правило уже открыто' };
    if (sk.id === 'scout' && (run.scouted || !(t.type === 'num' || (t.type === 'choice' && t.options.length >= 3)))) return { off: true, why: 'здесь разведка не поможет' };
    if (sk.id === 'heal' && run.hp >= run.hpMax) return { off: true, why: 'здоровье и так полное' };
    return { off: false };
  }
  function skillsHTML() {
    var run = A.run, sks = hs().cls.skills;
    return '<div class="skills"><div class="energy" title="Энергия: +1 за каждый верный ответ">⚡<b id="en">' + run.energy + '</b><small>/' + ENERGY_MAX + '</small></div>' +
      sks.map(function (sk) {
        var s = skillState(sk), on = run.fx[sk.id] ? ' active' : '';
        return '<button class="skill' + (s.off ? ' off' : '') + (s.locked ? ' locked' : '') + on + '" data-act="skill" data-id="' + sk.id + '" title="' + sk.name + ': ' + sk.text + '">' +
          A.art('sk-' + sk.id, A.icon(sk.icon)) + '<small>' + (s.locked ? '🔒' + sk.lvl : sk.cost + '⚡') + '</small></button>';
      }).join('') + '</div>';
  }
  function refreshSkills() { var el = A.root.querySelector('.skills'); if (el) el.outerHTML = skillsHTML(); }
  A.SCREENS.task = function () {
    var run = A.run, t = run.t, s = st();
    var topic = run.kind === 'mult' ? 'Таблица умножения' : TOPICS[t.topic] ? TOPICS[t.topic].title : '';
    var answer = '';
    if (t.type === 'choice') {
      answer = '<div class="opts' + (t.wide ? ' wide' : '') + ' n' + t.options.length + '">' + t.options.map(function (o, k) {
        return '<button class="opt locked' + (run.scouted === k ? ' scouted' : '') + '" data-act="opt" data-o="' + k + '">' + (o === '-' ? 'без буквы' : esc(o)) + '</button>';
      }).join('') + '</div>';
    } else answer = '<div class="ans-wrap" id="ans"></div>';
    var prog = run.horde ? run.kills / run.mobs : 1 - run.mhp / run.mhpMax;
    return '<div class="task k-' + run.kind + '">' +
      '<div class="tbar"><button class="x" data-act="quit" title="Сбежать из боя">✕</button>' +
      '<div class="prog"><i style="width:' + (prog * 100) + '%"></i></div>' +
      (canPotion() ? '<button class="potion" data-act="potion" title="Выпить зелье: +50% здоровья">🧪' + s.potions + '</button>' : '') +
      '<span class="cnt">удар ' + (run.correct + 1) + '</span></div>' +
      arenaHTML() + skillsHTML() +
      '<div class="tinfo"><span id="tm" class="tm">⏱ ' + U.mmss(run.act) + '</span>' +
      '<span class="combo' + (run.combo >= 3 ? ' hot' : '') + '" id="combo">🔥 ×' + run.combo + '</span><span id="loot">🪙 +' + run.coins + ' ✨ +' + run.xp + '</span></div>' +
      (s.settings.test ? '<div class="testbar">🧪 Тест: ответ <b>' + t.show + '</b><button data-act="testOk">✅ Верно</button><button data-act="testBad">❌ Ошибка</button></div>' : '') +
      '<div class="card' + (t.text ? ' text' : '') + '">' +
      '<div class="topic">' + (t.fromErr ? '👻 призрак ошибки · ' : '') + topic + '</div>' +
      (t.q ? '<div class="q">' + t.q + '</div>' : '') + (t.big ? '<div class="big">' + t.big + '</div>' : '') + (t.visual || '') +
      (run.hint ? '<div class="hint-rule">📜 ' + t.rule + '</div>' : '') + (run.scoutText ? '<div class="hint-rule">👁 ' + run.scoutText + '</div>' : '') +
      answer + '</div>' + (t.type === 'choice' ? '' : padHTML(t)) +
      (t.type === 'choice' ? '' : '<button class="btn big check" id="checkBtn" data-act="check">⚔️ Удар!</button>') +
      '</div><div id="fbwrap"></div>';
  };
  A.AFTER.task = function () {
    drawAnswer();
    // первые полсекунды варианты не нажимаются — чтобы не тыкать не читая
    setTimeout(function () {
      A.root.querySelectorAll('.opt.locked:not(.scouted)').forEach(function (b) { if (A.run && A.run.state === 'ask') b.classList.remove('locked'); });
    }, 600);
  };
  function padHTML(t) {
    var aux = t.type === 'num' && t.decimal ? [',', 'comma'] : (t.type === 'fields' || t.type === 'frac') ? ['→', 'next'] : null;
    // 4 столбца, 3 ряда — чтобы задание, клавиатура и «Удар» помещались на экран телефона без прокрутки
    var key = function (k, label, cls) { return '<button class="k' + (cls ? ' ' + cls : '') + '" data-act="key" data-k="' + k + '">' + (label || k) + '</button>'; };
    var keys = key('1') + key('2') + key('3') + key('back', '⌫', 'aux') +
      key('4') + key('5') + key('6') + (aux ? key(aux[1], aux[0], 'aux') : '<span></span>') +
      key('7') + key('8') + key('9') + key('0');
    return '<div class="pad">' + keys + '</div>';
  }

  /* ---------- ввод и проверка ---------- */
  function drawAnswer() {
    var run = A.run, box = document.getElementById('ans'), t = run.t;
    if (!box) return;
    var html = '', ready = false;
    if (t.type === 'num') {
      var v = run.inp;
      html = '<div class="ans' + (v ? '' : ' empty') + '">' + (v ? (t.decimal ? v : U.num(v)) : '?') + '</div>';
      ready = !!v;
    } else if (t.type === 'fields') {
      html = '<div class="flds">' + t.fields.map(function (f, k) {
        return '<div class="fld' + (k === run.fi ? ' on' : '') + '" data-act="field" data-f="' + k + '"><small>' + f.label + '</small><b>' + (run.inpF[k] || '&nbsp;') + '</b></div>';
      }).join('') + '</div>';
      ready = run.inpF.every(function (x) { return x !== ''; });
    } else if (t.type === 'frac') {
      var F = run.inpF, cell = function (k, cls) { return '<div class="fld ' + cls + (k === run.fi ? ' on' : '') + '" data-act="field" data-f="' + k + '"><b>' + (F[k] || '&nbsp;') + '</b></div>'; };
      html = '<div class="fracin">' + cell(0, 'w') + '<div class="fstack">' + cell(1, 'n') + '<i></i>' + cell(2, 'd') + '</div></div>' +
        '<div class="hint">слева — целая часть (если есть), справа — дробь. Кнопка → переключает клетку</div>';
      ready = F[0] !== '' || F[1] !== '';
    }
    box.innerHTML = html;
    var cb = document.getElementById('checkBtn');
    if (cb) cb.disabled = !ready;
  }
  function key(k) {
    var run = A.run;
    if (!run || run.state !== 'ask') return;
    var t = run.t;
    if (t.type === 'choice') return;
    if (t.type === 'num') {
      if (k === 'back') run.inp = run.inp.slice(0, -1);
      else if (k === 'comma') { if (t.decimal && run.inp.indexOf(',') < 0) run.inp = (run.inp || '0') + ','; }
      else if (/^\d$/.test(k) && run.inp.replace(',', '').length < 10) run.inp += k;
    } else {
      var F = run.inpF, max = t.type === 'frac' ? 4 : 6;
      if (k === 'back') { if (F[run.fi] === '' && run.fi > 0) run.fi--; else F[run.fi] = F[run.fi].slice(0, -1); }
      else if (k === 'next') run.fi = (run.fi + 1) % F.length;
      else if (k === 'slash' && t.type === 'frac') run.fi = 2;
      else if (/^\d$/.test(k) && F[run.fi].length < max) F[run.fi] += k;
    }
    drawAnswer();
  }
  function evaluate(t) {
    var run = A.run;
    if (t.type === 'choice') return run.sel == null ? null : { ok: run.sel === t.answer };
    if (t.type === 'num') return run.inp ? { ok: U.same(U.parseNum(run.inp), t.answer) } : null;
    if (t.type === 'fields') {
      if (run.inpF.some(function (x) { return x === ''; })) return null;
      return { ok: t.fields.every(function (f, k) { return Number(run.inpF[k]) === f.ans; }) };
    }
    var F = run.inpF;
    if (F[0] === '' && F[1] === '') return null;
    var w = F[0] === '' ? 0 : +F[0], n = F[1] === '' ? 0 : +F[1], d = F[2] === '' ? (F[1] === '' ? 1 : 0) : +F[2];
    if (!d) { A.toast('Заполни знаменатель — нижнюю клетку'); run.fi = 2; drawAnswer(); return null; }
    var ok = Math.abs(w + n / d - t.answer.n / t.answer.d) < 1e-9, note = '';
    var red = n === 0 || U.gcd(n, d) === 1, proper = n < d;
    if (ok && t.form === 'reduced' && (!red || (w > 0 && !proper))) { ok = false; note = 'Число верное, но дробь нужно сократить до конца.'; }
    if (ok && t.form === 'mixed' && (w === 0 || !proper || !red)) { ok = false; note = 'Число верное, но нужно выделить целую часть: целое число и правильная несократимая дробь.'; }
    if (ok && t.form === 'improper' && (w > 0 || !red)) { ok = false; note = 'Число верное, но нужна неправильная дробь без целой части' + (red ? '.' : ', и её надо сократить.'); }
    if (ok && t.form === 'any') {
      if (!red) note = 'Верно! Но дробь можно сократить: ' + t.show;
      else if (w === 0 && n > d && d > 1) note = 'Верно! Можно ещё выделить целую часть: ' + t.show;
    }
    return { ok: ok, note: note };
  }
  function check() {
    var run = A.run;
    if (!run || run.state !== 'ask') return;
    var res = evaluate(run.t);
    if (res) answer(res.ok, res.note);
  }

  /* ---------- анимации ---------- */
  function replay(el, cls) { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
  function floatText(targetId, text, cls) {
    var tg = document.getElementById(targetId), ar = document.getElementById('arena');
    if (!tg || !ar) return;
    var a = ar.getBoundingClientRect(), b = tg.getBoundingClientRect(), f = document.createElement('span');
    f.className = 'float ' + (cls || ''); f.innerHTML = text;
    // цифра урона — над серединой бойца, внутри арены (иначе на телефоне улетает за край)
    f.style.left = (b.left - a.left + b.width / 2) + 'px'; f.style.top = Math.max(18, b.top - a.top + 24) + 'px';
    ar.appendChild(f);
    setTimeout(function () { f.remove(); }, 1100);
  }
  function shoot(icon) {
    var ar = document.getElementById('arena');
    if (!ar || !icon) return;
    var p = document.createElement('span');
    p.className = 'shot'; p.textContent = icon;
    ar.appendChild(p);
    setTimeout(function () { p.remove(); }, 450);
  }
  function updateBars() {
    var run = A.run, f = foeState(), set = function (id, pct, text) {
      var a = document.getElementById(id + 'f'), b = document.getElementById(id + 't');
      if (a) a.style.width = pct + '%'; if (b) b.textContent = text;
    };
    set('mhp', f.pct, f.text);
    set('hhp', run.hp / run.hpMax * 100, run.hp + ' / ' + run.hpMax);
    var en = document.getElementById('en'); if (en) en.textContent = run.energy;
    var pr = A.root.querySelector('.prog i'); if (pr) pr.style.width = ((run.horde ? run.kills / run.mobs : 1 - run.mhp / run.mhpMax) * 100) + '%';
  }

  /* ---------- удар героя и удар монстра ---------- */
  // износ: оружие — от каждого удара, шлем и броня — от каждого пропущенного удара, амулет — за бой
  function wear(slot, n) {
    var s = st(), it = s.inv.find(function (x) { return x.uid === s.eq[slot]; });
    if (!it || it.dur <= 0) return;
    it.dur = Math.max(0, it.dur - n);
    if (it.dur === 0) A.toast('🔨 ' + RPG.itemName(it) + ' сломался! Почини его в снаряжении.', 3200);
  }
  A.wear = wear;
  // сколько урона, золота и опыта приносит верный ответ (с учётом серии и умений)
  function strike(run, t) {
    var H = hs(), fast = Date.now() - run.shownAt < (t.expect || 20) * 600;
    var mult = run.combo >= 10 ? 3 : run.combo >= 5 ? 2 : run.combo >= 3 ? 1.5 : 1;
    var crit = run.fx.aim || Math.random() * 100 < H.crit, boost = (run.fx.power ? 2.5 : 1) * (run.fx.shout ? 1.5 : 1);
    var s = {
      mult: mult, crit: crit, boost: boost, skill: run.fx.power ? 'power' : run.fx.aim ? 'aim' : run.fx.shout ? 'shout' : null,
      dmg: Math.round(H.atk * (run.buff.str ? 1.25 : 1) * mult * boost * (crit ? 2 : 1) * (0.85 + Math.random() * 0.3)),
      coins: 1 + (run.combo >= 5 ? 1 : 0) + (run.combo >= 10 ? 1 : 0) + (t.fromErr ? 1 : 0) + (crit ? 1 : 0) + (run.kind === 'mult' && fast ? 1 : 0) + (run.fx.shout ? 1 : 0),
      xp: Math.round(10 * (run.rage ? 2 : 1) * (1 + H.xp / 100))
    };
    delete run.fx.aim; delete run.fx.power;
    if (run.fx.shout) run.fx.shout--;
    if (!run.fx.shout) delete run.fx.shout;
    return s;
  }
  // нанести урон монстру; в подземелье призраков каждый верный ответ изгоняет ровно одного (каждую ошибку надо решить)
  function hasAbil(run, a) { return !!(run.mob.abil && run.mob.abil.indexOf(a) >= 0); }
  function damageFoe(run, dmg, crit) {
    if (run.horde) run.kills = Math.min(run.mobs, run.kills + (crit && run.kind !== 'errors' ? 2 : 1));
    else run.mhp = Math.max(0, run.mhp - dmg);
    run.won = run.horde ? run.kills >= run.mobs : run.mhp <= 0;
    if (run.mob.boss && !run.rage && !run.won && run.mhp < run.mhpMax / 2) {
      run.rage = true;
      setTimeout(function () { var ar = document.getElementById('arena'); if (ar) ar.classList.add('rage'); }, 200);
      A.toast('😡 ' + run.mob.name + ' в ярости! Опыт за удары ×2', 2400);
    }
  }
  /* эффекты поверх арены: у обычного удара, крита и каждого умения — свой вид */
  function fx(kind, targetId, opts) {
    var ar = document.getElementById('arena'), tg = targetId && document.getElementById(targetId);
    if (!ar) return;
    var e = document.createElement('div'), a = ar.getBoundingClientRect();
    e.className = 'fx fx-' + kind;
    if (tg) {
      var b = (tg.querySelector('img.art, .f-ava, .horde') || tg).getBoundingClientRect();
      e.style.left = (b.left - a.left + b.width / 2) + 'px'; e.style.top = (b.top - a.top + b.height / 2) + 'px';
    }
    if (opts && opts.color) e.style.setProperty('--c', opts.color);
    if (opts && opts.html) e.innerHTML = opts.html;
    ar.appendChild(e);
    setTimeout(function () { e.remove(); }, (opts && opts.ms) || 900);
  }
  function shake() { replay(document.getElementById('arena'), 'shake'); }
  function hitAnimation(run, s, killsBefore) {
    replay(document.getElementById('heroF'), 'atk');
    if (s.skill === 'aim') fx('cross', 'mobF', { ms: 500 });
    if (s.skill === 'shout') fx('ring', 'heroF', { color: '#ffd166' });
    shoot(hs().cls.shot);
    setTimeout(function () {
      if (A.run !== run || A.scr !== 'task') return; // бой уже закончился — анимация не нужна
      // название удара — маленькой строкой над крупной цифрой урона
      var name = s.skill === 'power' ? 'мощный удар' : s.skill === 'shout' ? 'боевой клич' : s.skill === 'aim' ? 'меткий выстрел' : s.crit ? 'крит!' : '';
      var label = name ? '<small>' + name + '</small>' : '';
      var cls = s.skill ? 'fskill' : s.crit ? 'crit' : 'dmg';
      if (s.skill === 'power') { fx('slash', 'mobF', { color: '#ff8a1c' }); fx('flash', null, { color: 'rgba(255, 140, 30, .45)' }); }
      if (s.skill === 'shout') { fx('ring', 'mobF', { color: '#ffd166' }); setTimeout(function () { fx('ring', 'mobF', { color: '#fff3c4' }); }, 120); }
      if (s.dodged) {
        replay(document.getElementById('mobF'), 'dodge');
        floatText('mobF', '<small>' + (run.horde ? 'стая' : 'монстр') + '</small>увернулся!', 'miss');
        return;
      }
      if (s.crit) { fx('flash', null, { color: 'rgba(255, 236, 150, .55)' }); fx('boom', 'mobF', { html: '✨' }); shake(); }
      if (s.armored) fx('shield', 'mobF', { ms: 600 });
      if (run.horde) {
        var alive = A.root.querySelectorAll('#horde span:not(.gone)');
        for (var k = 0; k < run.kills - killsBefore && k < alive.length; k++) alive[k].classList.add('gone', 'killed');
        floatText('mobF', label + (s.crit ? '💥💥' : '💥'), cls);
      } else {
        replay(document.getElementById('mobF'), s.crit || s.skill ? 'hit-big' : 'hit');
        floatText('mobF', label + '−' + s.dmg, cls);
        var ma = document.getElementById('mobAva');
        if (run.won && ma) ma.classList.add('dying');
      }
      updateBars();
    }, 180);
  }
  // промах ученика: монстр бьёт (или промахивается из-за ловушки / упирается в стойку)
  function foeAttack(run) {
    var res;
    if (run.fx.trap) { run.fx.trap--; if (!run.fx.trap) delete run.fx.trap; res = { text: 'Ловушка! Промах', cls: 'heal', fx: 'trap' }; }
    else if (run.fx.stance) { delete run.fx.stance; res = { text: 'Блок! 🛡️', cls: 'heal', fx: 'shield' }; }
    else {
      var dmg = RPG.hurt(run.foe, { def: hs().def, hp: run.hpMax });
      if (hasAbil(run, 'fury') && run.mhp < run.mhpMax / 2) dmg = Math.round(dmg * 1.3);
      run.hp = Math.max(0, run.hp - dmg); run.taken++;
      wear('armor', 1); wear('helm', 1);
      res = { text: '−' + dmg, cls: 'hurt', dmg: dmg };
    }
    run.dead = run.hp <= 0;
    return res;
  }
  function hurtAnimation(run, res) {
    replay(document.getElementById('mobF'), 'atk');
    if (res.fx === 'shield') fx('shield', 'heroF', { ms: 900 });
    if (res.fx === 'trap') fx('boom', 'mobF', { html: A.art('sk-trap', '🪤') });
    setTimeout(function () {
      if (A.run !== run || A.scr !== 'task') return;
      if (res.dmg) replay(document.getElementById('heroF'), 'hit');
      floatText('heroF', res.text, res.cls);
      if (res.regen) { floatText('mobF', '<small>регенерация</small>+' + res.regen, 'heal'); fx('ring', 'mobF', { color: '#7bff9e' }); }
      updateBars();
    }, 200);
  }

  function answer(ok, note) {
    var run = A.run, t = run.t, quick = Date.now() - run.shownAt < 1500, d = S.day(), s = null, res = null;
    run.state = 'fb';
    run.expectSum += t.expect || 20;
    creditTask();
    var fixed = S.result(t, ok, run.taskAct0);
    if (ok) {
      run.correct++; run.combo++; run.maxCombo = Math.max(run.maxCombo, run.combo);
      run.energy = Math.min(ENERGY_MAX, run.energy + 1);
      d.combo = Math.max(d.combo, run.combo);
      s = strike(run, t);
      if (s.crit) { run.crits++; d.crit++; }
      run.coins += s.coins; run.xp += s.xp;
      if (fixed) run.fixed++;
      var killsBefore = run.kills;
      // уворот — редко, не дважды подряд; ответ при этом засчитан полностью, мимо прошёл только удар
      s.dodged = run.kind !== 'errors' && !run.lastDodge && !run.buff.acc && Math.random() * 100 < RPG.dodgeChance(run.mob, hs());
      run.lastDodge = s.dodged;
      if (!s.dodged) {
        if (hasAbil(run, 'armor') && run.armorHits < 3) { run.armorHits++; s.dmg = Math.round(s.dmg / 2); s.armored = true; }
        wear('weapon', 1);
        damageFoe(run, s.dmg, s.crit);
      }
      U.sound.ok();
      hitAnimation(run, s, killsBefore);
    } else {
      run.combo = 0; run.errors++; run.wrong.push(t);
      res = foeAttack(run);
      if (hasAbil(run, 'regen') && run.mhp > 0) {
        res.regen = Math.min(run.mhpMax - run.mhp, Math.round(run.mhpMax * 0.08)); run.mhp += res.regen;
      }
      // в подземелье призрак, на котором ошибся, возвращается через пару заданий
      if (run.spec.requeue) { var again = JSON.parse(JSON.stringify(t)); run.tasks.splice(Math.min(run.tasks.length, run.i + U.rnd(2, 3)), 0, again); }
      U.sound.bad();
      hurtAnimation(run, res);
    }
    S.save();
    markAnswer(t, ok);
    document.getElementById('fbwrap').innerHTML = ok ? okHTML(s, note, fixed) : badHTML(t, note, quick, res);
    var cm = document.getElementById('combo'); if (cm) { cm.textContent = '🔥 ×' + run.combo; cm.className = 'combo' + (run.combo >= 3 ? ' hot' : ''); }
    var lt = document.getElementById('loot'); if (lt) lt.textContent = '🪙 +' + run.coins + ' ✨ +' + run.xp;
    refreshSkills();
    if (ok && !note && !fixed && !run.won) run.auto = setTimeout(next, 1000);
  }
  function markAnswer(t, ok) {
    if (t.type === 'choice') {
      A.root.querySelectorAll('.opt').forEach(function (b) {
        var v = t.options[+b.dataset.o];
        b.classList.add('locked');
        if (v === t.answer) b.classList.add('right');
        else if (v === A.run.sel) b.classList.add('wrong');
      });
    } else {
      var a = A.root.querySelector('#ans .ans, #ans .flds, #ans .fracin');
      if (a) a.classList.add(ok ? 'right' : 'wrong');
    }
  }
  function okHTML(s, note, fixed) {
    var run = A.run, msg = s.mult === 3 ? 'УЛЬТА ×3!' : s.mult === 2 ? 'Супер-удар ×2!' : s.mult > 1 ? 'Серия ×1,5' : '';
    if (s.dodged) note = (note ? note + '<br>' : '') + '💨 Ответ верный, но ' + run.mob.name + ' увернулся! Следующий удар точно попадёт.';
    if (s.armored) note = (note ? note + '<br>' : '') + '🪨 Каменная кожа: удар прошёл вполсилы (осталось ' + (3 - run.armorHits) + ').';
    if (s.boost > 1) msg += (msg ? ' ' : '') + 'Умение!';
    return '<div class="fb ok"><div class="fb-h">✅ ' + U.pick(PRAISE) + (msg ? ' <span class="fb-m">' + msg + '</span>' : '') +
      '<span class="fb-c">+' + s.coins + ' 🪙 +' + s.xp + ' ✨</span></div>' +
      (fixed ? '<div class="fb-n">👻 Призрак этой ошибки изгнан навсегда!</div>' : '') + (note ? '<div class="fb-n">' + note + '</div>' : '') +
      '<button class="btn" data-act="next">' + (run.won ? 'Добить! 💥' : 'Дальше') + '</button></div>';
  }
  function badHTML(t, note, quick, res) {
    var run = A.run, head = quick && t.type === 'choice' ? 'Слишком быстро! Не угадывай — подумай.'
      : res.dmg ? run.mob.name + ' бьёт: −' + res.dmg + ' ❤️' : res.text;
    return '<div class="fb bad"><div class="fb-h">💢 ' + head + '</div>' +
      (note ? '<div class="fb-n">' + note + '</div>' : '') +
      '<div class="fb-a">Правильно: <b>' + t.show + '</b></div><div class="fb-r">📌 ' + t.rule + '</div>' +
      '<div class="fb-n small">Ошибка стала призраком 👻 — он вернётся, пока ты его не победишь.</div>' +
      (run.dead && canPotion() ? '<button class="btn gold" data-act="potion">🧪 Выпить зелье и сражаться дальше</button>' : '') +
      '<button class="btn" data-act="next">' + (run.dead ? 'Понятно…' : 'Понятно, в бой!') + '</button></div>';
  }
  function usePotion() {
    var run = A.run;
    if (!run || !run.mob.boss || run.potionUsed || st().potions <= 0) return;
    st().potions--; run.potionUsed = true;
    run.hp = Math.min(run.hpMax, run.hp + Math.round(run.hpMax * 0.5)); run.dead = false;
    S.save(); U.sound.coin();
    floatText('heroF', '+❤️', 'heal'); updateBars();
    var pb = A.root.querySelector('.potion'); if (pb) pb.remove();
    var fb = A.root.querySelector('.fb [data-act=potion]'); if (fb) fb.remove();
    A.toast('🧪 Зелье выпито: +50% здоровья');
  }
  function next() {
    var run = A.run;
    if (!run) return;
    clearTimeout(run.auto);
    if (run.state !== 'fb') return;
    if (run.dead) return A.endLevel(false);
    if (run.won) return A.endLevel(true);
    run.i++;
    // запас заданий кончился (умения и зелья затянули бой) — добираем ещё
    if (run.i >= run.tasks.length) run.tasks = run.tasks.concat(run.info ? LEVEL.build(run.info, st(), []).tasks : run.tasks.slice(-3));
    showTask();
  }

  /* ---------- умения ---------- */
  function useSkill(id) {
    var run = A.run, sk = hs().cls.skills.find(function (x) { return x.id === id; });
    if (!run || !sk) return;
    var s = skillState(sk);
    if (s.off) { A.toast(sk.name + ': ' + s.why); return; }
    run.energy -= sk.cost; run.used[id] = true; S.day().skill++;
    var t = run.t, msg = sk.name + '!';
    if (id === 'power' || id === 'aim' || id === 'stance') run.fx[id] = true;
    else if (id === 'shout') run.fx.shout = 3;
    else if (id === 'trap') run.fx.trap = 2;
    else if (id === 'heal') {
      run.hp = Math.min(run.hpMax, run.hp + Math.round(run.hpMax * 0.4)); floatText('heroF', '+❤️', 'heal');
      fx('spark', 'heroF', { html: '<i>✚</i><i>✦</i><i>✚</i><i>✦</i><i>✚</i>', ms: 1100 }); fx('ring', 'heroF', { color: '#7bff9e' });
    }
    else if (id === 'fireball') {
      var dmg = hs().atk * 2;
      fx('fireball', null, { html: A.art('sk-fireball', '☄️'), ms: 500 }); damageFoe(run, dmg, false);
      setTimeout(function () {
        replay(document.getElementById('mobF'), 'hit-big'); fx('boom', 'mobF', { html: '🔥' }); fx('flash', null, { color: 'rgba(255, 80, 40, .45)' }); shake();
        floatText('mobF', '<small>огненный шар</small>−' + dmg, 'fskill'); updateBars();
        if (run.won && A.run === run) { var ma = document.getElementById('mobAva'); if (ma) ma.classList.add('dying'); setTimeout(function () { if (A.run === run) A.endLevel(true); }, 900); }
      }, 420);
    } else if (id === 'wisdom') { run.hint = true; }
    else if (id === 'scout') {
      if (t.type === 'choice') {
        var wrong = t.options.map(function (o, k) { return o === t.answer ? -1 : k; }).filter(function (k) { return k >= 0; });
        run.scouted = U.pick(wrong);
      } else {
        var digits = String(t.answer).replace('.', '').length, dec = String(t.answer).split('.')[1];
        run.scoutText = dec ? 'В ответе ' + dec.length + ' ' + U.plural(dec.length, 'цифра', 'цифры', 'цифр') + ' после запятой' : 'В ответе ' + digits + ' ' + U.plural(digits, 'цифра', 'цифры', 'цифр');
        run.scouted = -1;
      }
    }
    U.sound.coin(); A.toast('✨ ' + msg, 1400);
    if (id === 'wisdom' || id === 'scout') { var keep = { inp: run.inp, inpF: run.inpF, fi: run.fi }; A.render(); run.inp = keep.inp; run.inpF = keep.inpF; run.fi = keep.fi; drawAnswer(); }
    else { refreshSkills(); updateBars(); }
  }

  /* ---------- время ---------- */
  // засчитанное время: на одно задание — не больше, чем 2,5 нормы. Остальное видно родителям как «в игре»
  function creditTask() {
    var run = A.run, t = run.t, cap = Math.max(10, (t.expect || 20) * 2.5), cred = Math.min(run.taskAct, cap);
    run.taskAct0 = run.taskAct;
    if (S.addTime(run.taskAct, cred)) setTimeout(function () { A.toast('🎯 Цель дня выполнена! Так держать!', 3500); U.sound.win(); }, 300);
    run.taskAct = 0;
  }
  function flushFeedbackTime() {
    var run = A.run;
    if (run && run.taskAct > 0) { S.addTime(run.taskAct, Math.min(run.taskAct, 20)); run.taskAct = 0; }
  }
  A.flushTime = flushFeedbackTime;
  // окна «Пауза» нет (мешало, просьба Юрия 09.11.2026): бой не замораживается, а время просто не идёт,
  // пока ребёнок ничего не нажимает или игра свёрнута — в зачёт попадает только активное решение
  A.tick = function () {
    var run = A.run;
    if (!run || A.scr !== 'task' || document.hidden) return;
    if (Date.now() - run.lastInput > (run.t.idle || st().settings.idle) * 1000) return;
    run.act++; run.taskAct++;
    var tm = document.getElementById('tm');
    if (tm) tm.textContent = '⏱ ' + U.mmss(run.act);
  };

  /* ---------- клавиатура ---------- */
  A.battleKey = function (e) {
    var run = A.run;
    if (/^(TEXTAREA|SELECT|INPUT)$/.test(e.target.tagName)) return;
    if (document.getElementById('modal')) return;
    var k = e.key;
    if (run.state === 'fb') { if (k === 'Enter' || k === ' ') { e.preventDefault(); next(); } return; }
    if (run.t.type === 'choice') {
      var n = parseInt(k, 10);
      if (n >= 1 && n <= run.t.options.length) {
        var b = A.root.querySelector('.opt[data-o="' + (n - 1) + '"]');
        if (b) A.ACT.opt({ o: n - 1 }, b);
      }
      return;
    }
    if (/^\d$/.test(k)) key(k);
    else if (k === 'Backspace') { e.preventDefault(); key('back'); }
    else if (k === ',' || k === '.') key(run.t.type === 'num' ? 'comma' : 'next');
    else if (k === '/') key('slash');
    else if (k === 'Tab' || k === ' ' || k === 'ArrowRight') { e.preventDefault(); key('next'); }
    else if (k === 'Enter') { e.preventDefault(); check(); }
  };

  /* ---------- действия ---------- */
  var ACT = A.ACT;
  ACT.go = function (d) { startLevel(+d.i); };
  ACT.again = function () { if (A.run.fieldId) startField(A.run.fieldId); else startLevel(A.run.idx); };
  ACT.goField = function (d) { startField(+d.f); };
  ACT.trainErr = startErrors;
  ACT.quit = function () {
    A.modal('<h2>Сбежать из боя?</h2><p>Добычи не будет, прогресс этого боя пропадёт, а ошибки останутся призраками.</p>' +
      '<button class="btn big" data-act="close">Остаться и сражаться</button><button class="btn ghost" data-act="quitYes">Сбежать</button>');
  };
  ACT.quitYes = function () { flushFeedbackTime(); S.save(); A.run = null; A.go('map'); };
  ACT.key = function (d) { key(d.k); };
  ACT.field = function (d) { if (A.run.state === 'ask') { A.run.fi = +d.f; drawAnswer(); } };
  ACT.opt = function (d, b) {
    var run = A.run;
    if (!run || run.state !== 'ask' || b.classList.contains('locked')) return;
    run.sel = run.t.options[+d.o]; check();
  };
  ACT.check = check;
  ACT.next = next;
  ACT.potion = usePotion;
  ACT.skill = function (d) { useSkill(d.id); };
  // режим тестирования: ответить без решения
  ACT.testOk = function () { if (A.run && A.run.state === 'ask') answer(true, ''); };
  ACT.testBad = function () { if (A.run && A.run.state === 'ask') answer(false, ''); };
})();
