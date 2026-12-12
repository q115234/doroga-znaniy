/* Общие помощники: случайности, числа, дроби, даты, звук */
var U = (function () {
  function rnd(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function sample(a, n) { return shuffle(a).slice(0, n); }
  function chance(p) { return Math.random() < p; }
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a; }
  function lcm(a, b) { return a / gcd(a, b) * b; }
  function pow10(k) { return Math.pow(10, k); }

  // 4572913 -> "4 572 913"; четырёхзначные не разбиваем, как в учебнике
  function num(n) {
    var s = String(n);
    if (s.length <= 4) return s;
    return s.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  }
  // десятичная дробь с запятой: 3.05 -> "3,05"
  function dec(x) {
    var s = (Math.round(x * 1e6) / 1e6).toFixed(6).replace(/0+$/, '').replace(/\.$/, '');
    var p = s.split('.');
    return num(p[0]) + (p[1] ? ',' + p[1] : '');
  }
  function parseNum(s) {
    s = String(s || '').replace(/\s/g, '').replace(',', '.');
    if (!s || s === '.') return NaN;
    return Number(s);
  }
  function same(a, b) { return Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(a)); }

  // дроби {n, d}
  function fr(n, d) { var g = gcd(n, d) || 1; return { n: n / g, d: d / g }; }
  function frHTML(n, d) { return '<span class="fr"><span>' + n + '</span><span>' + d + '</span></span>'; }
  // смешанная запись: 7/3 -> 2 1/3
  function mixedHTML(n, d) {
    var f = fr(n, d);
    if (f.d === 1) return String(f.n);
    if (f.n < f.d) return frHTML(f.n, f.d);
    var w = Math.floor(f.n / f.d), r = f.n % f.d;
    return w + frHTML(r, f.d);
  }

  function today(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function mmss(sec) {
    sec = Math.max(0, Math.round(sec));
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ':' + String(s).padStart(2, '0');
  }
  function minutes(sec) { return Math.round(sec / 60); }

  // русские окончания: plural(5, 'монета', 'монеты', 'монет')
  function plural(n, one, few, many) {
    var a = Math.abs(n) % 100, b = a % 10;
    if (a > 10 && a < 20) return many;
    if (b === 1) return one;
    if (b >= 2 && b <= 4) return few;
    return many;
  }

  // короткие звуки без файлов
  var ctx = null;
  function beep(freqs, dur, type) {
    if (!U.soundOn) return;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      var t = ctx.currentTime;
      freqs.forEach(function (f, i) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = type || 'sine';
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t + i * dur);
        g.gain.exponentialRampToValueAtTime(0.18, t + i * dur + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + (i + 1) * dur);
        o.connect(g); g.connect(ctx.destination);
        o.start(t + i * dur); o.stop(t + (i + 1) * dur + 0.02);
      });
    } catch (e) { /* звук не обязателен */ }
  }
  var sound = {
    ok: function () { beep([660, 990], 0.09); },
    bad: function () { beep([220, 160], 0.14, 'square'); },
    win: function () { beep([523, 659, 784, 1047], 0.12); },
    coin: function () { beep([1200], 0.05, 'triangle'); },
    fail: function () { beep([392, 330, 262], 0.18, 'triangle'); }
  };

  return {
    rnd: rnd, pick: pick, shuffle: shuffle, sample: sample, chance: chance,
    gcd: gcd, lcm: lcm, pow10: pow10, num: num, dec: dec, parseNum: parseNum, same: same,
    fr: fr, frHTML: frHTML, mixedHTML: mixedHTML, today: today, mmss: mmss, minutes: minutes,
    plural: plural, sound: sound, soundOn: true
  };
})();
