(function(){
"use strict";
var $ = function(id){ return document.getElementById(id); };
function esc(s){ return String(s).replace(/[&<>"']/g, function(c){ return "&#" + c.charCodeAt(0) + ";"; }); }
function shuffle(a){ a = a.slice(); for (var i = a.length - 1; i > 0; i--){ var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function today(){ return SRS.key(new Date()); }

/* ---------- items ---------- */
var ITEMS = [], BY = {}, UNIT = [];
function addItem(o){ if (BY[o.id]) return BY[o.id]; BY[o.id] = o; ITEMS.push(o); return o; }
UNITS.forEach(function(u, n){
  var list = [];
  u.letters.forEach(function(ch){ var l = LETTERS.filter(function(x){ return x[0] === ch; })[0]; list.push(addItem({ id: ch, kind: "letter", g: ch, r: l[1], en: l[2], u: n })); });
  u.words.forEach(function(w){ list.push(addItem({ id: w[0], kind: "word", g: w[0], r: w[1], en: w[2], note: w[3], u: n })); });
  u.phrases.forEach(function(w){ list.push(addItem({ id: w[0], kind: "phrase", g: w[0], r: w[1], en: w[2], note: w[3], u: n })); });
  /* lessons: words and phrases in blocks of about six, letters two or three to a lesson */
  var letters = list.filter(function(i){ return i.kind === "letter"; }), rest = list.filter(function(i){ return i.kind !== "letter"; });
  var count = Math.max(2, Math.ceil(rest.length / 5)), lessons = [];
  for (var k = 0; k < count; k++) lessons.push({ items: rest.slice(Math.round(k * rest.length / count), Math.round((k + 1) * rest.length / count)).concat(letters.slice(Math.round(k * letters.length / count), Math.round((k + 1) * letters.length / count))), vowels: k === 0 ? u.vowels : [] });
  UNIT.push({ t: u.t, tip: u.tip, items: list, lessons: lessons, talk: TALKS[n] });
});

/* ---------- state ---------- */
var STORE = "punjabi-v1";
function fresh(){ return { cards: {}, days: [], done: {}, log: {}, set: { roman: true, theme: "dark", speed: 1, mic: true } }; }
function valid(s){ return s && typeof s.cards === "object" && s.cards && Array.isArray(s.days) && typeof s.done === "object"; }
function read(){ try { var s = JSON.parse(localStorage.getItem(STORE)); if (valid(s)){ s.log = s.log || {}; s.set = Object.assign(fresh().set, s.set); return s; } } catch (e){} return fresh(); }
var S = read();
function save(){ S.mod = Date.now(); push(); try { localStorage.setItem(STORE, JSON.stringify(S)); } catch (e){ toast("Progress could not be saved on this device"); } }
function toast(t){ var el = $("toast"); el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function(){ el.hidden = true; }, 3500); }
function theme(){ var t = S.set.theme; if (t === "auto") t = matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"; document.documentElement.dataset.theme = t; }

/* ---------- same progress on phone and Mac (only when hosted as a Claude page; otherwise this device only) ---------- */
var CLOUD = null, busy = false, dirty = false;
function put(){ try { localStorage.setItem(STORE, JSON.stringify(S)); } catch (e){} }
async function syncNow(){
  if (!CLOUD || busy){ dirty = true; return; }
  busy = true; dirty = false;
  try {
    var snap = await CLOUD.get();
    if (!(snap.metadata && snap.metadata.fromCache)){
      var far = null; try { far = snap.exists ? JSON.parse(snap.data().state) : null; } catch (e){}
      var before = JSON.stringify(S.cards) + S.days + JSON.stringify(S.set);
      if (valid(far)) S = SRS.merge(S, far);
      put(); await CLOUD.set({ state: JSON.stringify(S) });
      if (!R && before !== JSON.stringify(S.cards) + S.days + JSON.stringify(S.set) && document.activeElement.tagName !== "INPUT" && document.activeElement.tagName !== "TEXTAREA") render();
    }
  } catch (e){}
  busy = false; if (dirty) push();
}
function push(){ if (!CLOUD) return; clearTimeout(push.t); push.t = setTimeout(syncNow, 1500); }
async function connect(){
  if (!window.claude || !window.claude.use) return;
  try { var got = await Promise.all([window.claude.use("db"), window.claude.use("user")]), id = got[1] && await got[1].id(); if (got[0] && id){ CLOUD = got[0].doc("data/users/" + id + "/progress"); syncNow(); } } catch (e){}
}
document.addEventListener("visibilitychange", function(){ clearTimeout(push.t); syncNow(); });

/* ---------- sound ---------- */
var player = new Audio();
/* A letter has no useful audio of its own, so its Gurmukhi name is spoken. */
var NAMES = { "ੳ":"ਊੜਾ","ਅ":"ਐੜਾ","ੲ":"ਈੜੀ","ਸ":"ਸੱਸਾ","ਹ":"ਹਾਹਾ","ਕ":"ਕੱਕਾ","ਖ":"ਖੱਖਾ","ਗ":"ਗੱਗਾ","ਘ":"ਘੱਗਾ","ਙ":"ਙੰਙਾ","ਚ":"ਚੱਚਾ","ਛ":"ਛੱਛਾ","ਜ":"ਜੱਜਾ","ਝ":"ਝੱਜਾ","ਞ":"ਞੰਞਾ","ਟ":"ਟੈਂਕਾ","ਠ":"ਠੱਠਾ","ਡ":"ਡੱਡਾ","ਢ":"ਢੱਡਾ","ਣ":"ਣਾਣਾ","ਤ":"ਤੱਤਾ","ਥ":"ਥੱਥਾ","ਦ":"ਦੱਦਾ","ਧ":"ਧੱਦਾ","ਨ":"ਨੱਨਾ","ਪ":"ਪੱਪਾ","ਫ":"ਫੱਫਾ","ਬ":"ਬੱਬਾ","ਭ":"ਭੱਬਾ","ਮ":"ਮੱਮਾ","ਯ":"ਯੱਯਾ","ਰ":"ਰਾਰਾ","ਲ":"ਲੱਲਾ","ਵ":"ਵਾਵਾ","ੜ":"ੜਾੜਾ" };
function say(text, slow){
  var t = NAMES[text] || text, src = window.AUDIO && window.AUDIO[t];
  if (!src){ toast("No sound for this one"); return; }
  player.pause(); player.src = "data:audio/mpeg;base64," + src;
  player.playbackRate = slow ? 0.65 : S.set.speed; player.preservesPitch = true;
  var p = player.play(); if (p) p.catch(function(){});
}
function sound(g){ return '<div class="row snd"><button class="round" data-say="' + esc(g) + '" aria-label="Play">' + ICON.play + '</button><button class="round small" data-slow="' + esc(g) + '" aria-label="Play slowly">' + ICON.slow + '</button></div>'; }
var ICON = {
  play: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/></svg>',
  slow: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M17 10a3 3 0 010 4"/></svg>',
  close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  mic: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/></svg>'
};
function rom(r){ return S.set.roman ? '<div class="rom">' + esc(r) + '</div>' : ""; }

/* ---------- building a session ---------- */
function learnedPool(){ return ITEMS.filter(function(i){ return S.cards[i.id]; }); }
function due(){ var t = today(); return learnedPool().filter(function(i){ return S.cards[i.id].due <= t; }).sort(function(a, b){ return S.cards[a.id].due < S.cards[b.id].due ? -1 : 1; }); }
function others(it, field, extra){
  var pool = shuffle((extra || []).concat(learnedPool(), UNIT[it.u].items)).concat(shuffle(ITEMS));
  var out = [], seen = {}; seen[it[field]] = 1;
  pool.forEach(function(x){ if (out.length < 3 && x.kind === it.kind && !seen[x[field]] && x.en !== it.en && x.g !== it.g){ seen[x[field]] = 1; out.push(x); } });
  return out;
}
/* Harder exercise types as an item gets stronger: recognise, then recall, then produce. */
function exercise(it, level){
  var words = it.g.split(" ").length;
  if (it.kind === "letter") return { type: ["hearPick", "seeName", "trace", "namePick"][level === 0 ? (Math.random() < .5 ? 0 : 1) : level === 1 ? 2 : (Math.random() < .5 ? 3 : 0)], it: it };
  if (level === 0) return { type: Math.random() < .5 ? "meanPick" : "hearPick", it: it };
  if (level === 1) return { type: words > 1 ? "build" : "gurPick", it: it };
  var t = words > 1 ? ["build", "type", "speak", "dictate"] : ["type", "gurPick", "speak", "dictate"];
  var type = t[Math.floor(Math.random() * t.length)];
  if (type === "speak" && !S.set.mic) type = "type";
  if (type === "dictate" && words > 4) type = "build";
  return { type: type, it: it };
}
function levelOf(id){ var c = S.cards[id]; return !c || c.s < 2 ? 0 : c.s < 8 ? 1 : 2; }

function lessonSteps(u, k){
  var les = UNIT[u].lessons[k], steps = [];
  les.vowels.forEach(function(v){ steps.push({ type: "vowel", v: VOWELS[v] }); });
  var warm = shuffle(due().filter(function(i){ return les.items.indexOf(i) < 0; })).slice(0, 3);
  warm.forEach(function(i){ steps.push(exercise(i, levelOf(i.id))); });
  /* teach two, test them, so recall happens while the memory is still forming */
  for (var i = 0; i < les.items.length; i += 2){
    var pair = les.items.slice(i, i + 2);
    pair.forEach(function(it){ steps.push({ type: "teach", it: it }); });
    shuffle(pair).forEach(function(it){ steps.push(exercise(it, 0)); });
  }
  var w = les.items.filter(function(i){ return i.kind !== "letter"; });
  if (w.length >= 3) steps.push({ type: "match", items: shuffle(w).slice(0, 4), it: w[0] });
  shuffle(les.items).forEach(function(it){ steps.push(exercise(it, 1)); });
  if (k === UNIT[u].lessons.length - 1) steps.push({ type: "talk", talk: UNIT[u].talk });
  return steps;
}

/* ---------- session ---------- */
var R = null;
function start(kind, u, k){
  var steps;
  if (kind === "lesson") steps = lessonSteps(u, k);
  else if (kind === "review") steps = shuffle(due().slice(0, 20)).map(function(i){ return exercise(i, levelOf(i.id)); });
  else if (kind === "weak"){ steps = weak().slice(0, 12).map(function(i){ return exercise(i, Math.min(1, levelOf(i.id))); }); }
  else steps = shuffle(learnedPool()).slice(0, 12).map(function(i){ return { type: Math.random() < .5 ? "hearPick" : "dictate", it: i }; });
  if (!steps.length) return;
  R = { kind: kind, u: u, k: k, steps: steps, i: 0, right: 0, asked: 0, missed: {}, graded: {}, t0: Date.now() };
  $("session").hidden = false; $("main").hidden = true; $("nav").hidden = true; keep(); show();
}
/* A lesson survives the page reloading (allowing the microphone does that) or the phone closing the app. */
function keep(){
  try {
    if (!R) return localStorage.removeItem(STORE + "-run");
    localStorage.setItem(STORE + "-run", JSON.stringify({ day: today(), kind: R.kind, u: R.u, k: R.k, i: R.i, right: R.right, asked: R.asked, missed: R.missed, graded: R.graded, t0: R.t0,
      steps: R.steps.map(function(s){ return { type: s.type, it: s.it && s.it.id, again: s.again, items: s.items && s.items.map(function(x){ return x.id; }), v: s.v && s.v[0], talk: s.talk ? TALKS.indexOf(s.talk) : undefined }; }) }));
  } catch (e){}
}
function resume(){
  try {
    var r = JSON.parse(localStorage.getItem(STORE + "-run")); if (!r || r.day !== today() || r.i >= r.steps.length) return keep();
    r.steps = r.steps.map(function(s){
      s.it = s.it && BY[s.it]; s.items = s.items && s.items.map(function(x){ return BY[x]; });
      s.v = s.v && Object.keys(VOWELS).map(function(k){ return VOWELS[k]; }).filter(function(v){ return v[0] === s.v; })[0];
      if (s.talk !== undefined) s.talk = TALKS[s.talk]; return s;
    });
    R = r; $("session").hidden = false; $("main").hidden = true; $("nav").hidden = true; show();
  } catch (e){ R = null; keep(); $("session").hidden = true; $("main").hidden = false; $("nav").hidden = false; }
}
function weak(){ return learnedPool().filter(function(i){ var c = S.cards[i.id]; return c.l > 0 || c.e < 2.2; }).sort(function(a, b){ return S.cards[a.id].e - S.cards[b.id].e; }); }
function quit(){ stopRec(); player.pause(); R = null; keep(); $("session").hidden = true; $("main").hidden = false; $("nav").hidden = false; render(); }

function mark(it, g){
  if (!it) return;
  if (g === 0){ R.missed[it.id] = 1; S.cards[it.id] = SRS.grade(S.cards[it.id], 0, today()); delete R.graded[it.id]; }
  else { var v = R.missed[it.id] ? 1 : g; if (!R.graded[it.id] || S.cards[it.id].s === 0){ S.cards[it.id] = SRS.grade(S.cards[it.id], v, today()); R.graded[it.id] = 1; } }
  save();
}
function result(ok, st, soft){
  if (R.answered) return; R.answered = true; R.asked++;
  if (ok){ R.right++; mark(st.it, soft ? 1 : 2); }
  else {
    mark(st.it, 0);
    /* a missed item comes back a few steps later, at most twice */
    if (st.it && (st.again || 0) < 2) R.steps.splice(Math.min(R.steps.length, R.i + 4), 0, { type: st.type, it: st.it, again: (st.again || 0) + 1, items: st.items });
  }
  S.log[today()] = (S.log[today()] || 0) + 1; save();
  var it = st.it, f = $("feedback");
  f.className = ok ? "ok" : "no";
  f.innerHTML = '<div><b>' + (ok ? "Correct" : "Answer") + '</b>' + (it ? '<div class="gur mid">' + esc(it.g) + '</div><div>' + esc(it.r) + '</div><div class="mu">' + esc(it.en) + '</div>' + (it.note ? '<div class="mu note">' + esc(it.note) + '</div>' : "") : "") + '</div><button class="go" id="next">Continue</button>';
  f.hidden = false; $("next").onclick = next;
  if (it && !ok) say(it.g);
}
function next(){ stopRec(); R.i++; keep(); if (R.i >= R.steps.length) finish(); else show(); }
function finish(){
  var t = today(), first = R.kind === "lesson" && !S.done[R.u + "." + R.k];
  if (R.kind === "lesson"){ S.done[R.u + "." + R.k] = t; S.at = [R.u, R.k]; }
  if (S.days.indexOf(t) < 0) S.days.push(t);
  save();
  var mins = Math.max(1, Math.round((Date.now() - R.t0) / 60000)), missed = Object.keys(R.missed).map(function(id){ return BY[id]; });
  $("feedback").hidden = true; $("bar").style.width = "100%";
  $("stage").innerHTML = '<h1>' + (first ? "Lesson complete" : "Done") + '</h1><div class="stats"><div><b>' + (R.asked ? Math.round(100 * R.right / R.asked) : 100) + '%</b><span>right</span></div><div><b>' + mins + '</b><span>min</span></div><div><b>' + SRS.streak(S.days, t) + '</b><span>day streak</span></div></div>' + (missed.length ? '<h2>To practise</h2>' + missed.map(row).join("") : "") + '<button class="go wide" id="home">Continue</button>';
  $("home").onclick = quit; wire($("stage"));
}
function row(i){ return '<button class="item" data-say="' + esc(i.g) + '"><span class="gur">' + esc(i.g) + '</span><span class="f1"><b>' + esc(i.r) + '</b><span class="mu">' + esc(i.en) + '</span></span>' + ICON.play + '</button>'; }
function wire(root){
  root.querySelectorAll("[data-say]").forEach(function(b){ b.onclick = function(){ say(b.dataset.say); }; });
  root.querySelectorAll("[data-slow]").forEach(function(b){ b.onclick = function(){ say(b.dataset.slow, true); }; });
}

/* ---------- exercise screens ---------- */
function show(){
  var st = R.steps[R.i], it = st.it, box = $("stage"); R.answered = false; player.pause();
  $("feedback").hidden = true; $("bar").style.width = (100 * R.i / R.steps.length) + "%";
  window.scrollTo(0, 0);
  SCREENS[st.type](st, it, box); wire(box); box.dataset.type = st.type;
}
function choices(box, st, list, label, right, cls){
  var wrap = document.createElement("div"); wrap.className = "choices " + (cls || "");
  shuffle(list.concat(right)).forEach(function(x){
    var b = document.createElement("button"); b.className = "choice"; b.innerHTML = label(x); b.dataset.right = x === right ? "1" : "0";
    b.onclick = function(){ if (R.answered) return; var ok = x === right; b.classList.add(ok ? "ok" : "no"); wrap.querySelector('[data-right="1"]').classList.add("ok"); result(ok, st); };
    wrap.appendChild(b);
  });
  box.appendChild(wrap);
}
var SCREENS = {
  teach: function(st, it, box){
    var isL = it.kind === "letter";
    box.innerHTML = '<h2>' + (isL ? "New letter" : it.kind === "word" ? "New word" : "New phrase") + '</h2><div class="card hero"><div class="gur ' + (isL ? "huge" : "big") + '">' + esc(it.g) + '</div><div class="rom strong">' + esc(it.r) + '</div><div class="mu">' + esc(it.en) + '</div>' + (it.note ? '<div class="mu note">' + esc(it.note) + '</div>' : "") + sound(it.g) + '</div><button class="go wide" id="ok">Got it</button>';
    $("ok").onclick = function(){ if (!S.cards[it.id]){ S.cards[it.id] = { s: 0, e: 2.3, due: today(), last: "", n: 0, l: 0 }; save(); } next(); };
    say(it.g);
  },
  vowel: function(st, it, box){
    var v = st.v;
    box.innerHTML = '<h2>New vowel sign</h2><div class="card hero"><div class="gur huge">◌' + v[0] + '</div><div class="rom strong">' + v[1] + '</div><div class="mu">' + esc(v[2]) + '</div><div class="gur big">' + v[3] + '</div><div class="rom">' + v[4] + '</div>' + sound(v[3]) + '</div><button class="go wide" id="ok">Got it</button>';
    $("ok").onclick = next; say(v[3]);
  },
  meanPick: function(st, it, box){
    box.innerHTML = '<h2>What does this mean?</h2><div class="card hero"><div class="gur big">' + esc(it.g) + '</div>' + rom(it.r) + sound(it.g) + '</div>';
    choices(box, st, others(it, "en"), function(x){ return esc(x.en); }, it); say(it.g);
  },
  hearPick: function(st, it, box){
    box.innerHTML = '<h2>What did you hear?</h2><div class="card hero">' + sound(it.g) + '</div>';
    choices(box, st, others(it, "g"), function(x){ return '<span class="gur">' + esc(x.g) + '</span>' + (levelOf(it.id) ? "" : rom(x.r)); }, it, it.kind === "phrase" ? "" : "two"); say(it.g);
  },
  gurPick: function(st, it, box){
    box.innerHTML = '<h2>How do you say this?</h2><div class="card hero"><div class="big-en">' + esc(it.en) + '</div></div>';
    choices(box, st, others(it, "g"), function(x){ return '<span class="gur">' + esc(x.g) + '</span>' + rom(x.r); }, it, it.kind === "phrase" ? "" : "two");
  },
  seeName: function(st, it, box){
    box.innerHTML = '<h2>Which sound is this?</h2><div class="card hero"><div class="gur huge">' + it.g + '</div></div>';
    choices(box, st, others(it, "r"), function(x){ return '<b>' + esc(x.r) + '</b><span class="mu">' + esc(x.en) + '</span>'; }, it);
  },
  namePick: function(st, it, box){
    box.innerHTML = '<h2>Which letter is this?</h2><div class="card hero"><div class="big-en">' + esc(it.r) + '</div><div class="mu">' + esc(it.en) + '</div></div>';
    choices(box, st, others(it, "g"), function(x){ return '<span class="gur big">' + x.g + '</span>'; }, it, "two");
  },
  build: function(st, it, box){
    var words = it.g.split(" "), extra = [], reading = {};
    ITEMS.forEach(function(o){ var g = o.g.split(" "), r = o.r.replace(/\(.*?\)$/, "").trim().split(" "); if (g.length === r.length) g.forEach(function(w, j){ reading[w.replace(/[?।,]/g, "")] = r[j].replace(/[?.,]/g, ""); }); });
    others(it, "g").forEach(function(o){ o.g.split(" ").forEach(function(w){ if (words.indexOf(w) < 0 && extra.indexOf(w) < 0) extra.push(w); }); });
    var bank = shuffle(words.concat(shuffle(extra).slice(0, 2)));
    box.innerHTML = '<h2>Build it in Punjabi</h2><div class="card hero"><div class="big-en">' + esc(it.en) + '</div></div><div class="answer" id="ans"></div><div class="bank" id="bank"></div><button class="go wide" id="check" disabled>Check</button>';
    var ans = $("ans"), bk = $("bank");
    bank.forEach(function(w){
      var b = document.createElement("button"); b.className = "tile"; b.dataset.w = w; var h = reading[w.replace(/[?।,]/g, "")]; b.innerHTML = '<span class="gur">' + esc(w) + '</span>' + (h ? rom(h) : "");
      b.onclick = function(){ if (R.answered) return; (b.parentNode === bk ? ans : bk).appendChild(b); $("check").disabled = !ans.children.length; };
      bk.appendChild(b);
    });
    $("check").onclick = function(){ var got = [].map.call(ans.children, function(b){ return b.dataset.w; }).join(" "); $("check").disabled = true; result(got === it.g, st); if (got === it.g) say(it.g); };
  },
  type: function(st, it, box){ typed(st, it, box, "Write it in English letters", '<div class="big-en">' + esc(it.en) + '</div>', "as you would say it"); },
  dictate: function(st, it, box){ typed(st, it, box, "Listen, then write what you hear", sound(it.g), "in English letters"); say(it.g); },
  speak: function(st, it, box){
    box.innerHTML = '<h2>Say it out loud</h2><div class="card hero"><div class="big-en">' + esc(it.en) + '</div><div id="reveal" hidden><div class="gur big">' + esc(it.g) + '</div><div class="rom strong">' + esc(it.r) + '</div>' + sound(it.g) + '</div><div class="row snd"><button class="round mic" id="mic" aria-label="Record">' + ICON.mic + '</button></div><div class="mu" id="micnote">Tap, speak, tap again</div></div><button class="go wide" id="show">Show answer</button><div class="row grade" id="grade" hidden><button class="choice no" id="bad">Not yet</button><button class="choice ok" id="good">I had it</button></div>';
    function reveal(){ $("reveal").hidden = false; $("show").hidden = true; $("grade").hidden = false; }
    $("show").onclick = function(){ reveal(); say(it.g); };
    $("mic").onclick = function(){ record(reveal, it.g); };
    $("bad").onclick = function(){ result(false, st); };
    $("good").onclick = function(){ result(true, st); };
  },
  match: function(st, it, box){
    var items = st.items, sel = null, done = 0, slips = 0;
    box.innerHTML = '<h2>Match the pairs</h2><div class="pairs"><div id="pa"></div><div id="pb"></div></div>';
    function mk(x, side, html){
      var b = document.createElement("button"); b.className = "choice"; b.innerHTML = html; b.dataset.k = x.g; b.dataset.side = side;
      b.onclick = function(){
        if (b.classList.contains("ok")) return;
        if (!sel || sel.dataset.side === side){ if (sel) sel.classList.remove("sel"); sel = b; b.classList.add("sel"); if (side === "a") say(x.g); return; }
        if (sel.dataset.k === b.dataset.k){ [sel, b].forEach(function(e){ e.classList.remove("sel"); e.classList.add("ok"); }); sel = null; if (++done === items.length){ R.answered = true; R.asked++; if (!slips) R.right++; setTimeout(next, 500); } }
        else { slips++; var a = sel; sel = null; a.classList.remove("sel"); [a, b].forEach(function(e){ e.classList.add("no"); setTimeout(function(){ e.classList.remove("no"); }, 450); }); }
      };
      return b;
    }
    shuffle(items).forEach(function(x){ $("pa").appendChild(mk(x, "a", '<span class="gur">' + esc(x.g) + '</span>')); });
    shuffle(items).forEach(function(x){ $("pb").appendChild(mk(x, "b", esc(x.en))); });
  },
  trace: function(st, it, box){
    box.innerHTML = '<h2>Trace ' + esc(it.r) + '</h2><canvas id="pad" aria-label="Trace the letter"></canvas><div class="row"><button class="choice" id="clear">Clear</button><button class="choice" id="hear">Hear it</button></div><button class="go wide" id="ok" disabled>Check</button>';
    var c = $("pad"), r = c.getBoundingClientRect(), d = window.devicePixelRatio || 1, x = c.getContext("2d"), down = false, pts = [];
    c.width = r.width * d; c.height = r.height * d;
    var guide = document.createElement("canvas"); guide.width = c.width; guide.height = c.height;
    var gx = guide.getContext("2d"), ink = getComputedStyle(document.documentElement);
    gx.font = Math.round(c.height * .72) + "px 'Noto Sans Gurmukhi','Gurmukhi MN',sans-serif"; gx.textAlign = "center"; gx.textBaseline = "middle"; gx.fillStyle = ink.getPropertyValue("--mu"); gx.fillText(it.g, c.width / 2, c.height / 2);
    function base(){ x.clearRect(0, 0, c.width, c.height); x.globalAlpha = .28; x.drawImage(guide, 0, 0); x.globalAlpha = 1; pts = []; $("ok").disabled = true; }
    base();
    function pos(e){ var b = c.getBoundingClientRect(); return [(e.clientX - b.left) * d, (e.clientY - b.top) * d]; }
    c.onpointerdown = function(e){ down = true; c.setPointerCapture(e.pointerId); var p = pos(e); x.beginPath(); x.moveTo(p[0], p[1]); };
    c.onpointermove = function(e){ if (!down) return; var p = pos(e); x.strokeStyle = ink.getPropertyValue("--accent"); x.lineWidth = 9 * d; x.lineCap = x.lineJoin = "round"; x.lineTo(p[0], p[1]); x.stroke(); pts.push(p); if (pts.length > 8) $("ok").disabled = false; };
    c.onpointerup = c.onpointercancel = function(){ down = false; };
    $("clear").onclick = base; $("hear").onclick = function(){ say(it.g); };
    $("ok").onclick = function(){
      /* most of what she drew should sit on the letter, and cover a good part of it */
      var data = gx.getImageData(0, 0, guide.width, guide.height).data, W = guide.width, near = 14 * d;
      function on(px, py){ px = Math.round(px); py = Math.round(py); return px >= 0 && py >= 0 && px < W && py < guide.height && data[(py * W + px) * 4 + 3] > 40; }
      var hit = pts.filter(function(p){ for (var a = -near; a <= near; a += near) for (var b = -near; b <= near; b += near) if (on(p[0] + a, p[1] + b)) return true; return false; }).length;
      var total = 0, cov = 0, step = Math.round(8 * d);
      for (var py = 0; py < guide.height; py += step) for (var px = 0; px < W; px += step) if (on(px, py)){ total++; if (pts.some(function(p){ return Math.abs(p[0] - px) < near * 1.6 && Math.abs(p[1] - py) < near * 1.6; })) cov++; }
      $("ok").disabled = true; result(hit / pts.length > .7 && cov / (total || 1) > .55, st);
    };
    say(it.g);
  },
  talk: function(st, it, box){
    var lines = st.talk[0], q = st.talk[1];
    box.innerHTML = '<h2>Listen to the talk</h2>' + lines.map(function(l){ return '<button class="bubble ' + (l[0] === "You" ? "me" : "") + '" data-say="' + esc(l[1]) + '"><span class="mu">' + esc(l[0]) + '</span><span class="gur">' + esc(l[1]) + '</span>' + rom(l[2]) + '<span class="mu tr" hidden>' + esc(l[3]) + '</span></button>'; }).join("") + '<p class="q">' + esc(q[0]) + '</p>';
    var right = { t: q[1] };
    choices(box, st, [{ t: q[2] }, { t: q[3] }], function(x){ return esc(x.t); }, right);
    var chain = lines.map(function(l){ return l[1]; });
    say(chain[0]); player.onended = function(){ player.onended = null; if (R && R.steps[R.i] === st && chain[1]) say(chain[1]); };
    box.querySelector(".choices").addEventListener("click", function(){ box.querySelectorAll(".tr").forEach(function(e){ e.hidden = false; }); });
  }
};
function typed(st, it, box, title, prompt, hint){
  box.innerHTML = '<h2>' + title + '</h2><div class="card hero">' + prompt + '</div><form id="f"><input id="in" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="' + hint + '" aria-label="Your answer"><button class="go wide" id="check">Check</button></form><button class="link" id="skip">I don\'t know</button>';
  $("f").onsubmit = function(e){ e.preventDefault(); var v = $("in").value; if (!v.trim() || R.answered) return; $("in").blur(); $("check").disabled = true; var ok = SRS.close(v, it.r); result(ok, st, ok && SRS.norm(v) !== SRS.norm(it.r)); };
  $("skip").onclick = function(){ if (!R.answered){ $("check").disabled = true; result(false, st); } };
}

/* ---------- recording her own voice, to compare with the model ---------- */
var rec = null;
function stopRec(){ if (rec && rec.state !== "inactive"){ rec.onstop = null; rec.stop(); rec.stream.getTracks().forEach(function(t){ t.stop(); }); } rec = null; }
function record(done, g){
  if (rec && rec.state === "recording"){ rec.stop(); return; }
  if (!navigator.mediaDevices || !window.MediaRecorder){ $("micnote").textContent = "Recording is not available here. Say it, then show the answer."; return; }
  var step = R.i;
  navigator.mediaDevices.getUserMedia({ audio: true }).then(function(stream){
    if (!R || R.i !== step){ stream.getTracks().forEach(function(t){ t.stop(); }); return; }
    var chunks = []; rec = new MediaRecorder(stream);
    rec.ondataavailable = function(e){ chunks.push(e.data); };
    rec.onstop = function(){
      stream.getTracks().forEach(function(t){ t.stop(); }); done(); $("mic").classList.remove("on"); $("micnote").textContent = "You, then the model";
      var me = new Audio(URL.createObjectURL(new Blob(chunks, { type: rec.mimeType }))); me.onended = function(){ say(g); }; me.play().catch(function(){ say(g); });
    };
    rec.start(); $("mic").classList.add("on"); $("micnote").textContent = "Recording";
  }).catch(function(){ if ($("micnote")) $("micnote").textContent = "Microphone is off. Say it, then show the answer."; });
}

/* ---------- main pages ---------- */
var TAB = "learn", Q = "";
function nextLesson(){
  var all = []; UNIT.forEach(function(u, ui){ u.lessons.forEach(function(l, li){ all.push([ui, li]); }); });
  var from = S.at ? all.map(String).indexOf(String(S.at)) + 1 : 0;
  return all.slice(from).concat(all.slice(0, from)).filter(function(x){ return !S.done[x[0] + "." + x[1]]; })[0] || null;
}
function render(){
  theme();
  document.querySelectorAll("#nav button").forEach(function(b){ b.setAttribute("aria-current", b.dataset.tab === TAB ? "page" : "false"); });
  PAGES[TAB]($("main")); wire($("main"));
}
var PAGES = {
  learn: function(m){
    var t = today(), n = nextLesson(), d = due().length, st = SRS.streak(S.days, t);
    var week = ""; for (var i = 6; i >= 0; i--){ var k = SRS.add(t, -i); week += '<span class="' + (S.days.indexOf(k) >= 0 ? "on" : "") + '"><i></i>' + "SMTWTFS"[new Date(k + "T12:00").getDay()] + '</span>'; }
    m.innerHTML = '<header><h1>Punjabi</h1><div class="streak"><b>' + st + '</b><span class="mu">day streak</span></div></header><div class="week">' + week + '</div>' +
      '<div class="today">' + (d ? '<button class="go wide" id="rev">Review ' + Math.min(d, 20) + '</button>' : "") + (n ? '<button class="' + (d >= 10 ? "plain" : "go") + ' wide" id="les">' + esc(UNIT[n[0]].t) + ', lesson ' + (n[1] + 1) + '</button>' : "") + '</div>' +
      '<div class="path">' + UNIT.map(function(u, ui){
        var open = !n || ui <= n[0] || u.lessons.some(function(l, li){ return S.done[ui + "." + li]; });
        return '<section class="unit' + (open ? "" : " later") + '"><div class="line"><h2>' + esc(u.t) + '</h2></div><div class="hang">' + u.lessons.map(function(l, li){
          var done = !!S.done[ui + "." + li], cur = n && n[0] === ui && n[1] === li, first = l.items.filter(function(x){ return x.kind === "letter"; })[0] || l.items[0];
          return '<button class="drop' + (done ? " done" : cur ? " cur" : "") + '" data-u="' + ui + '" data-k="' + li + '" aria-label="' + esc(u.t) + ' lesson ' + (li + 1) + (done ? ", done" : "") + '"' + (done || cur || open ? "" : " disabled") + '><span class="gur">' + esc(Array.from(first.g)[0]) + '</span></button>';
        }).join("") + '</div>' + (n && n[0] === ui ? '<p class="mu">' + esc(u.tip) + '</p>' : "") + (n && ui > n[0] && !open ? '<button class="link" data-jump="' + ui + '">Start here</button>' : "") + '</section>';
      }).join("") + '</div>';
    if ($("rev")) $("rev").onclick = function(){ start("review"); };
    if ($("les")) $("les").onclick = function(){ start("lesson", n[0], n[1]); };
    m.querySelectorAll(".drop").forEach(function(b){ b.onclick = function(){ start("lesson", +b.dataset.u, +b.dataset.k); }; });
    /* she already knows some Punjabi, so any unit can be started; earlier lessons stay open to do */
    m.querySelectorAll("[data-jump]").forEach(function(b){ b.onclick = function(){ start("lesson", +b.dataset.jump, 0); }; });
  },
  practise: function(m){
    var d = due().length, w = weak().length, l = learnedPool().length;
    m.innerHTML = '<header><h1>Practise</h1></header>' + [["review", "Due now", d], ["weak", "Mistakes", w], ["listen", "Listening", l]].map(function(x){ return '<button class="item" data-go="' + x[0] + '"' + (x[2] ? "" : " disabled") + '><span class="f1"><b>' + x[1] + '</b></span><span class="count">' + x[2] + '</span></button>'; }).join("") +
      '<h2>Talks</h2>' + UNIT.map(function(u, i){ return '<button class="item" data-talk="' + i + '"><span class="f1"><b>' + esc(u.t) + '</b><span class="mu gur">' + esc(u.talk[0][0][1]) + '</span></span></button>'; }).join("");
    m.querySelectorAll("[data-go]").forEach(function(b){ b.onclick = function(){ start(b.dataset.go); }; });
    m.querySelectorAll("[data-talk]").forEach(function(b){ b.onclick = function(){ R = { kind: "talk", steps: [{ type: "talk", talk: UNIT[+b.dataset.talk].talk }], i: 0, right: 0, asked: 0, missed: {}, graded: {}, t0: Date.now() }; $("session").hidden = false; $("main").hidden = true; $("nav").hidden = true; show(); }; });
  },
  letters: function(m){
    m.innerHTML = '<header><h1>Letters</h1></header><div class="grid">' + LETTERS.map(function(l){ var c = S.cards[l[0]]; return '<button class="letter' + (c && c.s >= 1 ? " on" : "") + '" data-say="' + l[0] + '"><span class="gur">' + l[0] + '</span><span>' + l[1] + '</span></button>'; }).join("") + '</div><h2>Vowel signs</h2>' + Object.keys(VOWELS).map(function(k){ var v = VOWELS[k]; return '<button class="item" data-say="' + v[3] + '"><span class="gur">' + v[3] + '</span><span class="f1"><b>' + v[1] + '</b><span class="mu">' + esc(v[2]) + '</span></span>' + ICON.play + '</button>'; }).join("");
  },
  words: function(m){
    m.innerHTML = '<header><h1>Words</h1></header><input id="search" type="search" placeholder="English or Punjabi" aria-label="Search" value="' + esc(Q) + '"><div id="list"></div>';
    function list(){
      var q = Q.trim().toLowerCase();
      var found = ITEMS.filter(function(i){ return i.kind !== "letter" && (!q || i.en.toLowerCase().indexOf(q) >= 0 || i.g.indexOf(q) >= 0 || (SRS.norm(q) && SRS.norm(i.r).indexOf(SRS.norm(q)) >= 0)); });
      $("list").innerHTML = found.map(row).join("") || '<p class="mu">Nothing matches</p>'; wire($("list"));
    }
    $("search").oninput = function(){ Q = this.value; list(); }; list();
  },
  you: function(m){
    var l = learnedPool(), strong = l.filter(function(i){ return S.cards[i.id].s >= 8; }).length, lessons = Object.keys(S.done).length, total = UNIT.reduce(function(a, u){ return a + u.lessons.length; }, 0);
    function seg(key, opts){ return '<div class="seg">' + opts.map(function(o){ return '<button data-set="' + key + '" data-v="' + o[0] + '" aria-pressed="' + (String(S.set[key]) === o[0]) + '">' + o[1] + '</button>'; }).join("") + '</div>'; }
    m.innerHTML = '<header><h1>You</h1></header><div class="stats"><div><b>' + l.length + '</b><span>seen</span></div><div><b>' + strong + '</b><span>strong</span></div><div><b>' + lessons + '/' + total + '</b><span>lessons</span></div></div>' +
      '<div class="setting">English letters' + seg("roman", [["true", "Show"], ["false", "Hide"]]) + '</div><div class="setting">Speaking tasks' + seg("mic", [["true", "On"], ["false", "Off"]]) + '</div><div class="setting">Sound speed' + seg("speed", [["0.8", "Slower"], ["1", "Normal"]]) + '</div><div class="setting">Appearance' + seg("theme", [["dark", "Dark"], ["light", "Light"], ["auto", "Auto"]]) + '</div>' +
      '<h2>Backup</h2><div class="row"><button class="choice" id="exp">Copy progress</button><button class="choice" id="imp">Restore</button></div><textarea id="box" hidden aria-label="Backup text" placeholder="Paste the backup here, then press Restore"></textarea><button class="link" id="reset">Start again</button>';
    m.querySelectorAll("[data-set]").forEach(function(b){ b.onclick = function(){ var v = b.dataset.v; S.set[b.dataset.set] = v === "true" ? true : v === "false" ? false : isNaN(+v) ? v : +v; save(); render(); }; });
    $("exp").onclick = function(){ var s = JSON.stringify(S), box = $("box"); box.hidden = false; box.value = s; box.select(); if (navigator.clipboard) navigator.clipboard.writeText(s).then(function(){ toast("Copied"); }).catch(function(){}); };
    $("imp").onclick = function(){ var box = $("box"); if (box.hidden || !box.value.trim()){ box.hidden = false; box.value = ""; box.focus(); return; } try { var s = JSON.parse(box.value); if (!valid(s)) throw 0; s.log = s.log || {}; s.set = Object.assign(fresh().set, s.set); s.epoch = Math.max(S.epoch || 0, s.epoch || 0) + 1; S = s; save(); render(); toast("Restored"); } catch (e){ toast("That is not a backup from this app"); } };
    $("reset").onclick = function(){ if (this.dataset.sure){ var ep = (S.epoch || 0) + 1; S = fresh(); S.epoch = ep; save(); TAB = "learn"; render(); } else { this.dataset.sure = 1; this.textContent = "Press again to erase all progress"; } };
  }
};

document.querySelectorAll("#nav button").forEach(function(b){ b.onclick = function(){ TAB = b.dataset.tab; window.scrollTo(0, 0); render(); }; });
$("quit").innerHTML = ICON.close; $("quit").onclick = quit;
document.addEventListener("keydown", function(e){ if (!R) return; if (e.key === "Escape") quit(); else if (e.key === "Enter" && !$("feedback").hidden){ e.preventDefault(); next(); } });
render(); resume(); connect();
window.PA = { items: ITEMS, units: UNIT, names: NAMES, get state(){ return S; }, get run(){ return R; } };
})();
