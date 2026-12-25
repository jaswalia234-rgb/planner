/* Spaced repetition and answer checking. Pure functions, used by the app and by test.js. */
var SRS = (function(){
  var DAY = 864e5;
  function key(d){ return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function add(k, n){ var p = k.split("-"), d = new Date(+p[0], p[1] - 1, +p[2]); d.setDate(d.getDate() + n); return key(d); }
  function gap(a, b){ return Math.round((Date.parse(b) - Date.parse(a)) / DAY); }
  /* s = days until recall falls to about 90%, e = ease. grade: 0 wrong, 1 right with help or slow, 2 right.
     Only the first answer of a day moves the interval, so cramming cannot inflate it. */
  function grade(c, g, today){
    c = c ? { s: c.s, e: c.e, due: c.due, last: c.last, n: c.n, l: c.l } : { s: 0, e: 2.3, due: today, last: "", n: 0, l: 0 };
    if (g === 0){ c.e = Math.max(1.3, c.e - 0.2); if (c.s >= 1) c.l++; c.s = 0; c.due = today; }
    else if (c.last !== today || c.s === 0){
      var late = c.last ? Math.max(0, gap(c.due, today)) : 0;
      c.s = c.s < 1 ? 1 : c.s < 2 ? 3 : Math.round((c.s + (g === 2 ? late / 2 : 0)) * (g === 2 ? c.e : 1.3));
      if (g === 2) c.e = Math.min(2.8, c.e + 0.05); else c.e = Math.max(1.3, c.e - 0.05);
      c.s = Math.min(365, c.s); c.due = add(today, c.s);
    }
    c.last = today; c.n++; return c;
  }
  /* Forgiving romanisation match: doubled letters, ee/i, oo/u, aa/a, v/w and nasal n are all accepted. */
  function norm(t){
    return String(t).toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z]/g, "")
      .replace(/ee/g, "i").replace(/oo/g, "u").replace(/w/g, "v").replace(/ph/g, "f").replace(/rh/g, "r").replace(/y(?=i)|(?<=i)y/g, "").replace(/(.)\1+/g, "$1").replace(/n(?=$)/, "");
  }
  function close(a, b){
    var x = norm(a), y = norm(b); if (!x) return false; if (x === y) return true;
    var w = function(t){ return t.toLowerCase().split(/\s+/).map(norm).join("|"); };
    if (w(a) === w(b)) return true;
    var ends = function(t){ return t.toLowerCase().split(/\s+/).map(function(v){ return norm(v).slice(-1); }).join(""); };
    if (ends(a) !== ends(b)) return false;
    return y.length > 5 && lev(x, y) <= Math.floor(y.length / 8) + (y.length > 9 ? 1 : 0);
  }
  function lev(a, b){
    var p = [], i, j; for (j = 0; j <= b.length; j++) p[j] = j;
    for (i = 1; i <= a.length; i++){ var d = p[0]; p[0] = i; for (j = 1; j <= b.length; j++){ var t = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, d + (a[i - 1] === b[j - 1] ? 0 : 1)); d = t; } }
    return p[b.length];
  }
  function streak(days, today){
    var has = {}, n = 0, d = today, rest = 1, i;
    days.forEach(function(k){ has[k] = 1; });
    if (!has[d]) d = add(d, -1);
    /* one missed day in every seven is forgiven */
    for (i = 0; i < 999; i++){ if (has[d]){ n++; if (n % 7 === 0) rest = 1; } else if (rest && has[add(d, -1)]) rest = 0; else break; d = add(d, -1); }
    return n;
  }
  /* Two devices: newest answer per card wins, days and lessons add up. A reset or restore (higher epoch) wins outright. */
  function merge(a, b){
    var ea = a.epoch || 0, eb = b.epoch || 0; if (ea !== eb) return ea > eb ? a : b;
    var newer = (b.mod || 0) > (a.mod || 0) ? b : a, o = { epoch: ea, mod: newer.mod, at: newer.at, set: newer.set, cards: {}, done: Object.assign({}, a.done, b.done), log: {}, days: a.days.concat(b.days.filter(function(d){ return a.days.indexOf(d) < 0; })).sort() };
    [a.cards, b.cards].forEach(function(cs){ Object.keys(cs).forEach(function(k){ var x = o.cards[k], y = cs[k]; if (!x || y.last > x.last || (y.last === x.last && y.n > x.n)) o.cards[k] = y; }); });
    [a.log || {}, b.log || {}].forEach(function(l){ Object.keys(l).forEach(function(k){ o.log[k] = Math.max(o.log[k] || 0, l[k]); }); });
    return o;
  }
  return { merge: merge, key: key, add: add, grade: grade, close: close, norm: norm, streak: streak };
})();
