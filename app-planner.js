/* Planner: the day planner inside the life app.
   Same Notion data and API ops as the old planner (planner.html), new look from the v6 mockups. */
(function(){
var I = window.__ICONS || {};
function svg(n){ return '<svg class="i" viewBox="0 0 24 24">' + (I[n] || (n === "plus" ? '<path d="M12 5v14M5 12h14"/>' : I["flower-2"]) || "") + '</svg>'; }
function $(id){ return document.getElementById(id); }
function esc(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]; }); }
function pad(n){ return (n < 10 ? "0" : "") + n; }
function dk(d){ return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
function kd(k){ var p = k.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
function addDays(d, n){ var x = new Date(d); x.setDate(x.getDate() + n); return x; }
function mondayOf(k){ var d = kd(k), w = (d.getDay() + 6) % 7; return addDays(d, -w); }
function todayKey(){ return dk(new Date()); }
function hm(m){ m = ((m % 1440) + 1440) % 1440; return pad(Math.floor(m / 60)) + ":" + pad(m % 60); }
function dur(m){ var h = Math.floor(m / 60), r = m % 60; return h ? h + " hr" + (r ? " " + r + " min" : "") : r + " min"; }
function parseND(s){ if (!s) return null; if (/^\d{4}-\d\d-\d\d$/.test(s)) return kd(s); var d = new Date(s); return isNaN(d) ? null : d; }
function isoLocal(ms){ var d = new Date(ms), o = -d.getTimezoneOffset(), sg = o >= 0 ? "+" : "-"; o = Math.abs(o);
  return dk(d) + "T" + pad(d.getHours()) + ":" + pad(d.getMinutes()) + ":00" + sg + pad(Math.floor(o / 60)) + ":" + pad(o % 60); }
function s0Of(k){ return kd(k).getTime(); }
function lsGet(k){ try { return localStorage.getItem(k); } catch (e) { return null; } }
function lsSet(k, v){ try { localStorage.setItem(k, v); } catch (e) {} }
var DN = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"], MN = ["January","February","March","April","May","June","July","August","September","October","November","December"];
var LENS = [15, 30, 45, 60, 90, 120, 180];
var ICONS = ["sunrise","moon","sun","bus","train-front","footprints","car","plane","book-open","library","graduation-cap","laptop","notebook-pen","pen-line","dumbbell","bike","utensils","coffee","apple","shopping-basket","shirt","washing-machine","shower-head","bath","pill","brush","flower-2","heart","users","phone","headphones","music","tv","palette","bed","sofa","house","briefcase","cake","zap"];
// her stored colour names -> the approved palette (no blue)
var LOOKS = [["study","Study","#5E4038"],["food","Food","#C9785F"],["travel","Travel","#9C8478"],["self","Self-care","#D88A9A"],["rest","Rest","#8E6A7E"],["brain","Brain stack","#B5654F"],["social","People","#C79A8B"],["home","Home","#A89282"]];
var OLD = { plum:"study", mauve:"study", cocoa:"study", sage:"food", clay:"food", taupe:"travel", stone:"home", rose:"self", blush:"social", lilac:"rest" };
function lookOf(c){ c = OLD[c] || c; for (var i = 0; i < LOOKS.length; i++) if (LOOKS[i][0] === c) return LOOKS[i]; return LOOKS[0]; }
function col(c){ return lookOf(c)[2]; }

var DEFAULT_PRESETS = [
  { id: "morning", name: "morning routine", icon: "sunrise", color: "self", len: 90, remind: true, checklist: ["make bed", "shower", "medicine", "brush teeth", "skincare", "eat breakfast"] },
  { id: "bus", name: "bus", icon: "bus", color: "travel", len: 60, remind: true, checklist: [] },
  { id: "library", name: "library", icon: "library", color: "study", len: 120, remind: true, checklist: [] },
  { id: "study", name: "study", icon: "book-open", color: "study", len: 90, remind: true, checklist: [] },
  { id: "brain", name: "brain stack", icon: "notebook-pen", color: "brain", len: 45, remind: true, checklist: [] },
  { id: "lunch", name: "lunch", icon: "utensils", color: "food", len: 60, remind: true, checklist: ["eat lunch", "drink bottle of water"] },
  { id: "gym", name: "gym", icon: "dumbbell", color: "self", len: 60, remind: true, checklist: ["pack bag", "water bottle"] },
  { id: "break", name: "break", icon: "coffee", color: "rest", len: 30, remind: false, checklist: [] },
  { id: "dinner", name: "dinner", icon: "utensils", color: "food", len: 60, remind: true, checklist: ["eat dinner"] },
  { id: "winddown", name: "wind down", icon: "moon", color: "rest", len: 60, remind: true, checklist: ["brush teeth", "skincare", "wear retainers", "write in diary", "phone on charge"] }
];
var DEFAULT_TEMPLATES = [
  { id: "uni", name: "uni day", blocks: [{ preset: "morning", start: 480, end: 570 }, { preset: "bus", start: 585, end: 645 }, { preset: "library", start: 660, end: 780 }, { preset: "lunch", start: 780, end: 840 }, { preset: "bus", start: 1050, end: 1110 }, { preset: "dinner", start: 1140, end: 1200 }, { preset: "winddown", start: 1380, end: 1440 }] },
  { id: "home", name: "home day", blocks: [{ preset: "morning", start: 540, end: 630 }, { preset: "study", start: 660, end: 750 }, { preset: "lunch", start: 780, end: 840 }, { preset: "study", start: 870, end: 960 }, { preset: "dinner", start: 1140, end: 1200 }, { preset: "winddown", start: 1380, end: 1440 }] },
  { id: "weekend", name: "weekend", blocks: [{ preset: "morning", start: 600, end: 690 }, { preset: "lunch", start: 780, end: 840 }, { preset: "winddown", start: 1380, end: 1440 }] }
];

var S = null;   // settings (same shape the old planner saved to Notion)
function applySettings(s){
  s = s || {};
  S = { presets: s.presets || JSON.parse(JSON.stringify(DEFAULT_PRESETS)), templates: s.templates || JSON.parse(JSON.stringify(DEFAULT_TEMPLATES)), swept: s.swept || {}, hideLectures: !!s.hideLectures, removedClasses: s.removedClasses || [] };
  lsSet("planner-settings", JSON.stringify(S));
}
function saveSettings(){
  var cut = dk(addDays(new Date(), -14)); Object.keys(S.swept).forEach(function(k){ if (k < cut) delete S.swept[k]; });
  lsSet("planner-settings", JSON.stringify(S));
  return api("saveSettings", { settings: S });
}
function presetById(id){ return S.presets.filter(function(p){ return p.id === id; })[0] || null; }
function presetByName(n){ n = String(n || "").toLowerCase().trim(); return S.presets.filter(function(p){ return p.name.toLowerCase() === n; })[0] || null; }
function guessLook(t){
  t = String(t || "").toLowerCase();
  var p = S.presets.slice().sort(function(a, b){ return b.name.length - a.name.length; }).filter(function(p){ return t.indexOf(p.name.toLowerCase()) >= 0; })[0];
  if (p) return { icon: p.icon, color: p.color, preset: p };
  var r = [[/brain stack|sudoku|puzzle/, "notebook-pen", "brain"], [/bus|train|tube|travel|walk to|commute/, "bus", "travel"], [/gym|run|workout|yoga|pilates/, "dumbbell", "self"], [/breakfast|lunch|dinner|eat|cook|food|meal/, "utensils", "food"],
    [/library|study|revise|revision|essay|problem set|lecture|class|seminar|catch.?up|exam/, "book-open", "study"], [/sleep|bed|wind down|night/, "moon", "rest"], [/shower|bath|skincare|hair|morning|get ready/, "sunrise", "self"],
    [/friend|party|date|drinks|social|call|dinner with/, "users", "social"], [/shop|groceries|errand|laundry|clean|tidy|chores/, "washing-machine", "home"]];
  for (var i = 0; i < r.length; i++) if (r[i][0].test(t)) return { icon: r[i][1], color: r[i][2], preset: null };
  return { icon: "flower-2", color: "study", preset: null };
}

/* ---------- data ---------- */
var api = function(){ return window.LIFE.api.apply(null, arguments); };
var D = null, KEY = null, VIEW = "day", busy = 0;
function load(key){
  var mon = mondayOf(key);
  return api("load", { from: dk(addDays(mon, -1)), to: dk(addDays(mon, 8)), dayFrom: dk(addDays(kd(key), -1)), dayTo: VIEW === "week" ? dk(addDays(mon, 6)) : key,
    todayKey: todayKey(), withOpen: true, withSettings: true, removed: S ? S.removedClasses : undefined })
    .then(function(raw){ if (raw.settings !== undefined) applySettings(raw.settings); lsSet("planner-day-" + key, JSON.stringify(raw)); return build(key, raw); });
}
function build(key, raw){
  var s0 = s0Of(key), items = [], allDay = [], dots = {}, byDay = {};
  (raw.blocks || []).forEach(function(b){
    var s = parseND(b.start); if (!s) return;
    var all = /^\d{4}-\d\d-\d\d$/.test(b.start), e = all ? addDays(s, 1) : (b.end ? parseND(b.end) : new Date(s.getTime() + 3600000));
    if (!all){ var dl = dots[dk(s)] = dots[dk(s)] || []; var dc = col(b.colour || ""); if (dl.length < 4 && dl.indexOf(dc) < 0) dl.push(dc); }
    var cm = /^tt:([^|]+)/.exec(b.source || ""), isLec = /lecture/i.test(b.where || "");
    if (cm && isLec && S.hideLectures) return;
    var pr = presetByName(b.presetName) || presetById(b.presetName), lk = guessLook(b.title);
    var it = { id: b.id, kind: "block", title: b.title, s: s, e: e, preset: (pr || lk.preset || {}).id || null,
      icon: b.icon && b.icon !== "sparkles" ? b.icon : (pr && pr.icon) || lk.icon, color: b.colour || (pr && pr.color) || lk.color, checklist: b.checklist || [], meta: b.where || "", tt: cm ? cm[1] : null };
    if (all){ if (dk(s) === key) allDay.push({ t: b.title, src: "planner" }); return; }
    (byDay[dk(s)] = byDay[dk(s)] || []).push(it);
  });
  (raw.classes || []).forEach(function(c){ var s = parseND(c.start); if (s && dk(s) === key) allDay.push({ t: c.deadline ? c.title : c.title, src: c.deadline ? "deadline" : "timetable" }); });
  (raw.shared || []).forEach(function(ev){
    var s = parseND(ev.start); if (!s) return;
    if (/^\d{4}-\d\d-\d\d$/.test(ev.start)){ if (dk(s) === key) allDay.push({ t: ev.title, src: "shared calendar" }); return; }
    var e = ev.end ? parseND(ev.end) : new Date(s.getTime() + 3600000);
    (byDay[dk(s)] = byDay[dk(s)] || []).push({ id: ev.id, kind: "event", title: ev.title, s: s, e: e, icon: "users", color: "social", meta: "shared calendar" + (ev.location ? ", " + ev.location : ""), checklist: [] });
  });
  (raw.timed || []).forEach(function(t){
    var s = parseND(t.start); if (!s) return; var e = t.end ? parseND(t.end) : new Date(s.getTime() + 3600000);
    (byDay[dk(s)] = byDay[dk(s)] || []).push({ id: t.id, kind: "todo", title: t.title, s: s, e: e, icon: "pen-line", color: "home", done: t.done, meta: "to-do", checklist: [] });
  });
  Object.keys(byDay).forEach(function(k){ byDay[k].forEach(function(i){ var b = s0Of(k); i.start = Math.round((i.s - b) / 60000); i.end = Math.round((i.e - b) / 60000); }); byDay[k].sort(function(a, b){ return a.start - b.start; }); });
  items = byDay[key] || [];
  var inBlocks = {}; (raw.blocks || []).forEach(function(b){ (b.checklist || []).forEach(function(c){ if (c.todo) inBlocks[String(c.todo).replace(/-/g, "")] = true; }); });
  var tray = (raw.open || []).filter(function(t){ return !t.timed && !inBlocks[String(t.id).replace(/-/g, "")]; }).slice(0, 40).map(function(t){
    var d = t.dateKey ? kd(t.dateKey) : null;
    return { id: t.id, title: t.title, meta: t.dateKey && t.dateKey < todayKey() ? "since " + d.getDate() + " " + MN[d.getMonth()].slice(0, 3) : t.dateKey ? d.getDate() + " " + MN[d.getMonth()].slice(0, 3) : (t.urgency || "") };
  });
  D = { key: key, raw: raw, items: items, byDay: byDay, allDay: allDay, dots: dots, tray: tray };
  return D;
}
function reload(){ return load(KEY).then(draw, function(e){ toast(e.message); }); }
function run(p, msg){ busy++; return Promise.resolve(p).then(function(){ busy--; if (msg) toast(msg); return reload(); }, function(e){ busy--; toast("Not saved: " + e.message); return reload(); }); }
function body(key, b){
  var s0 = s0Of(key), p = b.preset ? presetById(b.preset) : null;
  return { title: b.title, start: isoLocal(s0 + b.start * 60000), end: isoLocal(s0 + b.end * 60000), presetName: p ? p.name : "", icon: b.icon, colour: b.color,
    checklist: (b.checklist || []).map(function(c){ return typeof c === "string" ? c : c.text; }) };
}
function fromTpl(b){ var p = b.preset ? presetById(b.preset) : null; return { title: b.title || (p && p.name) || "block", preset: b.preset, icon: b.icon || (p && p.icon) || "flower-2", color: b.color || (p && p.color) || "study", start: b.start, end: b.end, checklist: b.checklist || (p ? p.checklist : []) }; }
function which(m){ return m < 15 * 60 ? "morning" : "night"; }

/* ---------- toast ---------- */
var tT = null;
function toast(t){ var e = $("plToast"); e.textContent = t; e.classList.add("on"); clearTimeout(tT); tT = setTimeout(function(){ e.classList.remove("on"); }, 2600); }

/* ---------- day view ---------- */
function nowMin(){ return KEY === todayKey() ? new Date().getHours() * 60 + new Date().getMinutes() : null; }
function isDone(it){ var steps = it.checklist || []; return it.kind === "todo" ? !!it.done : steps.length ? steps.every(function(x){ return x.checked; }) : doneSet()[it.id] === 1; }
function hPx(m){ return Math.round(Math.max(56, Math.min(200, m * 1.25))); }
function blockRow(it, now){
  var c = col(it.color), isNow = now != null && it.start <= now && it.end > now, past = now != null && it.end <= now && !isNow;
  var steps = it.checklist || [], done = isDone(it), len = Math.max(0, it.end - it.start), hh = hPx(len);
  var prog = isNow ? Math.round((now - it.start) / Math.max(1, len) * 100) : 0;
  var sub = [len ? hm(it.start) + "–" + hm(it.end) + " (" + dur(len) + ")" : hm(it.start), steps.length ? steps.filter(function(x){ return x.checked; }).length + " / " + steps.length : "", isNow ? dur(it.end - now) + " left" : "", it.kind === "event" ? "shared" : ""].filter(Boolean).join(", ");
  var cap = it.kind === "event" ? 'background:var(--bg);box-shadow:inset 0 0 0 2px ' + c + ';color:' + c
    : isNow ? 'background:linear-gradient(' + c + ' ' + prog + '%,' + c + '66 ' + prog + '%)' : 'background:' + c;
  return '<div class="tr' + (isNow ? " now" : "") + (done ? " done" : "") + (past ? " past" : "") + '" data-id="' + it.id + '" style="min-height:' + hh + 'px">'
    + '<div class="tt"><span>' + hm(it.start) + '</span>' + (len >= 60 && !it.adj ? '<span class="te">' + hm(it.end) + '</span>' : "") + '</div>'
    + '<div class="trail"><div class="cap" style="height:' + hh + 'px;' + cap + '">' + svg(it.icon) + '</div></div>'
    + '<div class="tx"><div class="tm">' + esc(sub) + '</div><div class="n">' + esc(it.title) + '</div></div>'
    + (it.kind === "event" ? '<span class="ckx"></span>' : '<button class="ck' + (done ? " f" : "") + '" data-done="' + it.id + '" aria-label="Done" style="' + (done ? "background:" + c + ";border-color:" + c : "border-color:" + c) + '"></button>') + '</div>';
}
function gapRow(a, b){
  var m = b - a; if (m < 15) return "";
  return '<button class="tg" data-gap="' + a + '" data-len="' + m + '" style="height:' + Math.round(Math.max(40, Math.min(96, m * .5))) + 'px"><span class="tt"></span><span class="trail dash"></span><span class="tx">' + dur(m) + ' free' + (innerWidth >= 900 && m >= 30 ? ", drop a to-do here" : "") + '</span></button>';
}
function nowRow(now){ return '<div class="tn"><span class="tt">' + hm(now) + '</span><span class="trail"><i></i></span><span class="ln"></span></div>'; }
function head(small, big, view){
  return '<div class="pl-head"><div class="sm">' + small + '</div><div class="pl-acts"><button class="ib" data-act="add" aria-label="New block">' + svg("plus") + '</button><button class="ib" data-act="more" aria-label="More">' + svg("ellipsis") + '</button>' + (view === "day" ? '<button class="btnp" data-act="plan">Plan my day</button>' : "") + '</div></div>'
    + '<div class="pl-row"><div class="greet pl-big">' + big + '</div><div class="seg"><button' + (view === "day" ? ' class="on"' : ' data-act="day"') + '>Day</button><button' + (view === "week" ? ' class="on"' : ' data-act="week"') + '>Week</button></div></div>';
}
function drawDay(){
  var d = kd(KEY), now = nowMin(), mon = mondayOf(KEY), t = todayKey(), wide = innerWidth >= 900;
  var h = head((KEY === t ? "Today, " : "") + DN[d.getDay()], d.getDate() + " " + MN[d.getMonth()], "day");
  h += '<div class="wkstrip"><button class="wk-arr" data-day="' + dk(addDays(kd(KEY), -7)) + '" aria-label="Previous week">' + svg("chevron-left") + '</button>';
  for (var i = 0; i < 7; i++){ var x = addDays(mon, i), k = dk(x); h += '<button class="wd' + (k === KEY ? " on" : "") + (k === t ? " today" : "") + '" data-day="' + k + '">' + DN[x.getDay()][0] + '<b>' + x.getDate() + '</b><span class="dts">' + (D.dots[k] || []).map(function(c){ return '<i style="background:' + c + '"></i>'; }).join("") + '</span></button>'; }
  h += '<button class="wk-arr" data-day="' + dk(addDays(kd(KEY), 7)) + '" aria-label="Next week">' + svg("chevron-right") + '</button></div>';
  var top = "";
  if (D.allDay.length) top += D.allDay.map(function(a){ return '<span class="ad">' + esc(a.t) + '</span>'; }).join("");
  if (!wide && D.tray.length) top += '<button class="ad todo" data-act="tray">' + D.tray.length + ' to plan</button>';
  var tl = "", prev = null, nowPut = now == null;
  D.items.forEach(function(it, ix){
    it.adj = !!(D.items[ix + 1] && D.items[ix + 1].start === it.end);
    if (!nowPut && now < it.start){ if (prev != null) tl += gapRow(prev, now); tl += nowRow(now); nowPut = true; prev = Math.max(prev || 0, now); }
    if (!nowPut && now >= it.start && now < it.end) nowPut = true;
    if (prev != null) tl += gapRow(prev, it.start); tl += blockRow(it, now); prev = Math.max(prev || 0, it.end);
  });
  if (!nowPut && D.items.length) tl += gapRow(prev, now) + nowRow(now);
  if (!D.items.length) tl = '<div class="tempty"><div class="sm">Nothing planned</div><div class="chips" style="margin-top:10px">' + S.templates.map(function(tp, i){ return '<button class="chip" data-tpl="' + i + '">' + esc(tp.name) + '</button>'; }).join("") + '<button class="chip" data-act="copyPrev">Copy the day before</button></div></div>';
  var main = (top ? '<div class="adrow">' + top + '</div>' : "") + '<div class="tl2">' + tl + '</div>';
  var cur = D.items.filter(function(i){ return now != null && i.start <= now && i.end > now && i.kind !== "event"; })[0];
  var side = "";
  if (cur){ var pc = Math.round((now - cur.start) / Math.max(1, cur.end - cur.start) * 100);
    side += '<div class="pnl curp"><div class="big">' + esc(cur.title) + '</div><div class="sm">' + hm(cur.start) + "–" + hm(cur.end) + '</div><div class="bar"><i style="width:' + pc + '%"></i></div><div class="sm">' + dur(cur.end - now) + ' left</div><div class="row"><button class="play" data-focus="' + cur.id + '" aria-label="Start">' + svg("play") + '</button><button class="btn" data-done="' + cur.id + '">Done</button><button class="btn" data-plus="' + cur.id + '">+15 min</button></div></div>'; }
  var nexts = D.items.filter(function(i){ return now == null ? true : i.start >= now; }).slice(0, 3);
  if (nexts.length) side += '<div class="pnl li nx">' + nexts.map(function(i){ return '<div data-id="' + i.id + '"><span class="nxb" style="background:' + col(i.color) + '"></span>' + esc(i.title) + '<span class="r sm">' + hm(i.start) + '</span></div>'; }).join("") + '</div>';
  side += '<div class="sec"><b>Not planned yet</b><span class="sm">' + D.tray.length + '</span></div><div class="pnl li">' + (D.tray.length ? D.tray.slice(0, 12).map(function(td){ return '<div data-todo="' + td.id + '" draggable="true"><span class="c"></span><div>' + esc(td.title) + (td.meta ? '<div class="sm">' + esc(td.meta) + '</div>' : "") + '</div><span class="r btn">Plan</span></div>'; }).join("") : '<div class="empty">Nothing waiting</div>') + '</div>';
  var own = D.items.filter(function(i){ return i.kind !== "event"; }), dn = own.filter(isDone).length, bed = D.items.filter(function(i){ return /bed|wind down/i.test(i.title); }).pop();
  if (own.length) side += '<div class="pnl dring"><div class="ring2" style="background:conic-gradient(var(--roset) 0 ' + Math.round(dn / own.length * 100) + '%,var(--soft) 0)"><span>' + dn + "/" + own.length + '</span></div><div><div class="n">Blocks done</div>' + (bed ? '<div class="sm">Bedtime ' + hm(bed.start) + '</div>' : "") + '</div></div>';
  var fl = freeLeft();
  if (fl.length) side += '<div class="sec"><b>Free time left</b></div><div class="pnl li">' + fl.map(function(g){ return '<div data-gap="' + g[0] + '" data-len="' + (g[1] - g[0]) + '">' + hm(g[0]) + "–" + hm(g[1]) + '<span class="r sm">' + dur(g[1] - g[0]) + '</span></div>'; }).join("") + '</div>';
  $("plMain").innerHTML = h + (wide ? '<div class="pl-cols"><div>' + main + '</div><div>' + side + '</div></div>' : main);
}
function freeLeft(){
  var out = [], n = nowMin(), prev = n != null ? Math.ceil(n / 15) * 15 : 7 * 60;
  D.items.concat([{ start: 23 * 60, end: 23 * 60 }]).forEach(function(i){ if (i.start - prev >= 30) out.push([prev, i.start]); prev = Math.max(prev, i.end); });
  return out;
}
function openTray(){
  var fl = freeLeft(), first = fl[0];
  var h = '<div class="sm">Not planned yet</div><div class="big">To-dos</div><div class="li" style="margin-top:8px">' + D.tray.map(function(td){ return '<div><div style="flex:1;min-width:0">' + esc(td.title) + (td.meta ? '<div class="sm">' + esc(td.meta) + '</div>' : "") + '</div>' + (first ? '<button class="btnp sm2b" data-put="' + td.id + '">Put at ' + hm(first[0]) + '</button>' : "") + '<button class="btn" data-todo="' + td.id + '">Pick a gap</button></div>'; }).join("") + '</div>'
    + (fl.length ? '<div class="sm" style="margin:16px 0 8px">Free time today</div><div class="fgrid">' + fl.map(function(g){ return '<button class="fg" data-gap="' + g[0] + '" data-len="' + (g[1] - g[0]) + '"><b>' + hm(g[0]) + '</b><span class="sm">' + dur(g[1] - g[0]) + '</span></button>'; }).join("") + '</div>' : "");
  openSheet(h); SH = { kind: "tray" };
}
function putAt(id, start, len){ closeSheet(); run(api("todoDate", { id: id, start: isoLocal(s0Of(KEY) + start * 60000), end: isoLocal(s0Of(KEY) + (start + len) * 60000) }), "Planned at " + hm(start)); }
function drawWeek(){
  var mon = mondayOf(KEY), t = todayKey();
  var h = head(mon.getDate() + " " + MN[mon.getMonth()].slice(0, 3) + " to " + addDays(mon, 6).getDate() + " " + MN[addDays(mon, 6).getMonth()].slice(0, 3), "Week", "week")
    + '<div class="chips pl-chips"><button class="chip" data-day="' + dk(addDays(mon, -7)) + '" data-wk="1">' + svg("chevron-left") + '</button><button class="chip" data-day="' + t + '" data-wk="1">This week</button><button class="chip" data-day="' + dk(addDays(mon, 7)) + '" data-wk="1">' + svg("chevron-right") + '</button></div><div class="pnl wkgrid">';
  for (var i = 0; i < 7; i++){
    var x = addDays(mon, i), k = dk(x), list = (D.byDay[k] || []);
    h += '<div class="wkcol' + (k === t ? " today" : "") + '"><button class="wkh" data-day="' + k + '" data-open="1">' + DN[x.getDay()].slice(0, 3) + " " + x.getDate() + '</button>'
      + list.map(function(it){ return '<button class="wkb" data-day="' + k + '" data-open="1" style="background:' + col(it.color) + '33;border-left:0"><span>' + hm(it.start) + '</span>' + esc(it.title) + '</button>'; }).join("")
      + '<button class="wkadd" data-day="' + k + '" data-addon="1">+ add</button></div>';
  }
  $("plMain").innerHTML = h + '</div>';
}
function draw(){ if (!D) return; VIEW === "week" ? drawWeek() : drawDay(); }

/* ---------- sheets ---------- */
function openSheet(html){ $("plSheet").innerHTML = '<div class="grab"></div>' + html; $("plOv").classList.add("on"); $("plSheet").classList.add("on"); $("plSheet").scrollTop = 0; }
function closeSheet(){ $("plOv").classList.remove("on"); $("plSheet").classList.remove("on"); }
function itemById(id){ return D.items.filter(function(i){ return i.id === id; })[0]; }

function openBlock(it){
  var steps = it.checklist || [];
  var nck = steps.filter(function(x){ return x.checked; }).length;
  var h = '<div class="st"><div class="pip bigpip" style="background:' + col(it.color) + '">' + svg(it.icon) + '</div><div style="flex:1;min-width:0"><div class="big">' + esc(it.title) + '</div><div class="sm">' + hm(it.start) + "–" + hm(it.end) + ", " + dur(it.end - it.start) + (it.meta ? ", " + esc(it.meta) : "") + '</div></div>' + (steps.length ? '<div class="ring2" style="background:conic-gradient(var(--roset) 0 ' + Math.round(nck / steps.length * 100) + '%,var(--soft) 0)"><span>' + nck + "/" + steps.length + '</span></div>' : "") + '</div>';
  if (it.kind === "block"){
    h += '<div class="sm" style="margin:14px 0 4px">Steps ' + steps.filter(function(s){ return s.checked; }).length + " / " + steps.length + '</div><div class="li" id="stepList">'
      + steps.map(function(s, i){ return '<div class="step" data-i="' + i + '"><button class="c' + (s.checked ? " f" : "") + '" data-tick="' + i + '"></button><span class="stx" data-ren="' + i + '">' + esc(s.text) + '</span><span class="r"><button class="mini" data-up="' + i + '" aria-label="Move up">' + svg("chevron-left") + '</button><button class="mini" data-del="' + i + '" aria-label="Delete step">' + svg("x") + '</button></span></div>'; }).join("")
      + '<div><span class="c" style="border-style:dashed"></span><input class="inp flat" id="stepIn" placeholder="Add a small step"></div></div>';
    if (D.tray.length) h += '<div class="sm" style="margin:12px 0 6px">Add a to-do as a step</div><div class="chips">' + D.tray.slice(0, 6).map(function(t){ return '<button class="chip" data-intoblock="' + t.id + '">' + esc(t.title) + '</button>'; }).join("") + '</div>';
  }
  h += '<div class="sm" style="margin:16px 0 6px">Time</div><div class="chips"><input class="inp" type="time" id="bStart" value="' + hm(it.start) + '" style="width:150px"><span class="sm" style="align-self:center">to</span><input class="inp" type="time" id="bEnd" value="' + hm(it.end) + '" style="width:150px"><button class="chip" data-act="saveTime">Save time</button></div>';
  if (it.kind === "block"){
    var p = it.preset ? presetById(it.preset) : null;
    h += '<div class="chips" style="margin-top:14px">'
      + (p && p.remind !== false ? '<span class="chip on">' + svg("clock") + 'Heads-up 5 min before</span>' : "")
      + '<button class="chip" data-act="repeat">' + svg("repeat") + 'Repeat</button><button class="chip" data-act="tomorrow">Move to tomorrow</button><button class="chip" data-act="savePreset">Save as preset</button><button class="chip" data-act="look">Change look</button><button class="chip" data-act="delete">' + svg("trash-2") + 'Delete</button></div>';
    h += '<div class="row" style="margin-top:16px"><button class="btnp" data-act="allDone">Mark all done</button><button class="btn" data-focus="' + it.id + '">' + svg("play") + ' Start</button><button class="btn" data-act="rename">Rename</button></div>';
  } else if (it.kind === "todo"){
    h += '<div class="row" style="margin-top:16px"><button class="btnp" data-done="' + it.id + '">Done</button><button class="btn" data-act="unplan">Back to to-dos</button></div>';
  } else {
    h += '<div class="sm" style="margin-top:12px">From the shared calendar. Changing the time here changes it there too.</div>';
  }
  openSheet(h); SH = { kind: "block", it: it };
}
var SH = null;
function openAdd(start, len){
  var A = { start: start == null ? nextFree() : start, len: len ? Math.min(len, 90) : 60, color: "study", icon: "book-open", preset: null, ck: [] };
  SH = { kind: "add", A: A }; drawAdd();
}
function nextFree(){ var n = nowMin(), m = n == null ? 9 * 60 : Math.ceil(n / 15) * 15; D.items.forEach(function(i){ if (i.start <= m && i.end > m) m = i.end; }); return Math.min(m, 23 * 60); }
function drawAdd(){
  var A = SH.A;
  var h = '<div class="big" style="margin-bottom:10px">New block</div><input class="inp" id="aName" placeholder="Name" value="' + esc(A.name || "") + '">'
    + '<div class="cols" style="grid-template-columns:1fr 1fr;gap:8px;margin-top:8px"><div class="fld"><div class="sm">Time</div><input class="inp flat" type="time" id="aStart" value="' + hm(A.start) + '"></div><div class="fld"><div class="sm">Length</div>' + dur(A.len) + '</div></div>'
    + '<div class="chips" style="margin-top:8px">' + LENS.map(function(l){ return '<button class="chip' + (l === A.len ? " on" : "") + '" data-len="' + l + '">' + dur(l) + '</button>'; }).join("") + '</div>'
    + '<div class="sm" style="margin:16px 0 8px">Presets</div><div class="chips">' + S.presets.map(function(p, i){ return '<button class="chip' + (A.preset === p.id ? " on" : "") + '" data-preset="' + i + '"><span class="dotc" style="background:' + col(p.color) + '"></span>' + esc(p.name) + '</button>'; }).join("") + '<button class="chip" data-act="presets">Edit presets</button></div>'
    + '<div class="sm" style="margin:16px 0 8px">Day templates</div><div class="chips">' + S.templates.map(function(t, i){ return '<button class="chip" data-tpl="' + i + '">' + esc(t.name) + '</button>'; }).join("") + '<button class="chip" data-act="copyPrev">Copy the day before</button><button class="chip" data-act="copyTo">Copy this day to</button><button class="chip" data-act="saveTpl">Save today as template</button></div>'
    + '<div class="sm" style="margin:16px 0 8px">Look</div><div class="chips">' + LOOKS.map(function(l){ return '<button class="sw' + (lookOf(A.color)[0] === l[0] ? " on" : "") + '" data-col="' + l[0] + '" style="background:' + l[2] + '" aria-label="' + l[1] + '"></button>'; }).join("") + '</div>'
    + '<div class="chips icons" style="margin-top:10px">' + ICONS.map(function(n){ return '<button class="ib' + (n === A.icon ? " on" : "") + '" data-icon="' + n + '">' + svg(n) + '</button>'; }).join("") + '</div>'
    + (A.ck.length ? '<div class="sm" style="margin:14px 0 4px">Steps</div><div class="li">' + A.ck.map(function(t){ return '<div><span class="c"></span>' + esc(t) + '</div>'; }).join("") + '</div>' : "")
    + '<div class="row" style="margin-top:18px"><button class="btnp" data-act="addSave">Save</button><button class="btn" data-act="close">Cancel</button></div>';
  openSheet(h); SH = { kind: "add", A: A };
}
function openPresets(){
  openSheet('<div class="big">Presets</div><div class="sm" style="margin-bottom:10px">Each one sets the name, length, look and starting steps of a block.</div><div class="pnl li flatp">' + S.presets.map(function(p, i){ return '<div data-editp="' + i + '"><span class="pip sm2" style="background:' + col(p.color) + '">' + svg(p.icon) + '</span>' + esc(p.name) + '<span class="r">' + dur(p.len) + (p.checklist.length ? ", " + p.checklist.length + " steps" : "") + '</span></div>'; }).join("") + '</div><div class="row" style="margin-top:14px"><button class="btnp" data-editp="-1">New preset</button><button class="btn" data-act="close">Close</button></div>');
  SH = { kind: "presets" };
}
function openPreset(i){
  var p = JSON.parse(JSON.stringify(i >= 0 ? S.presets[i] : { id: "p" + Date.now(), name: "", icon: "flower-2", color: "self", len: 60, checklist: [], remind: true }));
  SH = { kind: "preset", i: i, p: p }; drawPreset();
}
function drawPreset(){
  var p = SH.p;
  openSheet('<div class="big" style="margin-bottom:10px">' + (SH.i >= 0 ? "Edit preset" : "New preset") + '</div><input class="inp" id="pName" placeholder="Name" value="' + esc(p.name) + '">'
    + '<div class="sm" style="margin:14px 0 6px">Length</div><div class="chips">' + LENS.map(function(l){ return '<button class="chip' + (l === p.len ? " on" : "") + '" data-plen="' + l + '">' + dur(l) + '</button>'; }).join("") + '</div>'
    + '<div class="sm" style="margin:14px 0 6px">Look</div><div class="chips">' + LOOKS.map(function(l){ return '<button class="sw' + (lookOf(p.color)[0] === l[0] ? " on" : "") + '" data-pcol="' + l[0] + '" style="background:' + l[2] + '"></button>'; }).join("") + '</div>'
    + '<div class="chips icons" style="margin-top:10px">' + ICONS.map(function(n){ return '<button class="ib' + (n === p.icon ? " on" : "") + '" data-picon="' + n + '">' + svg(n) + '</button>'; }).join("") + '</div>'
    + '<div class="sm" style="margin:14px 0 4px">Starting steps</div><div class="li">' + p.checklist.map(function(t, i){ return '<div><span class="c"></span>' + esc(t) + '<span class="r"><button class="mini" data-pdel="' + i + '">' + svg("x") + '</button></span></div>'; }).join("") + '<div><span class="c" style="border-style:dashed"></span><input class="inp flat" id="pStep" placeholder="Add a step"></div></div>'
    + '<div class="chips" style="margin-top:12px"><button class="chip' + (p.remind !== false ? " on" : "") + '" data-act="premind">' + svg("clock") + 'Heads-up 5 min before</button></div>'
    + '<div class="row" style="margin-top:18px"><button class="btnp" data-act="psave">Save</button>' + (SH.i >= 0 ? '<button class="btn" data-act="pdelete">Delete</button>' : "") + '<button class="btn" data-act="presets">Back</button></div>');
}
function listSheet(title, sub, rows, onPick){
  openSheet('<div class="big">' + esc(title) + '</div>' + (sub ? '<div class="sm" style="margin-bottom:10px">' + esc(sub) + '</div>' : "") + '<div class="pnl li flatp">' + rows.map(function(r){ return '<div data-pick="' + esc(r[0]) + '">' + esc(r[1]) + '</div>'; }).join("") + '</div><div class="row" style="margin-top:14px"><button class="btn" data-act="close">Cancel</button></div>');
  SH = { kind: "list", pick: onPick };
}
function openTodo(td){
  var gaps = [], prev = nowMin() != null ? Math.ceil(nowMin() / 15) * 15 : 8 * 60;
  D.items.concat([{ start: 23 * 60, end: 23 * 60 }]).forEach(function(i){ if (i.start - prev >= 30) gaps.push([prev, i.start]); prev = Math.max(prev, i.end); });
  var rows = gaps.slice(0, 6).map(function(g){ return ["gap:" + g[0] + ":" + Math.min(60, g[1] - g[0]), "Put at " + hm(g[0]) + ", " + dur(g[1] - g[0]) + " free"]; });
  D.items.filter(function(i){ return i.kind === "block"; }).forEach(function(b){ rows.push(["into:" + b.id, "Add as a step in " + b.title]); });
  listSheet(td.title, td.meta, rows, function(v){
    var p = v.split(":");
    if (p[0] === "gap") return run(api("todoDate", { id: td.id, start: isoLocal(s0Of(KEY) + p[1] * 60000), end: isoLocal(s0Of(KEY) + (+p[1] + +p[2]) * 60000) }), "Planned at " + hm(+p[1]));
    return run(api("addItem", { page: p[1], text: td.title, todo: td.id }), "Added as a step");
  });
}
function openSweep(){
  var out = [];
  D.items.forEach(function(it){
    if (it.kind === "todo" && !it.done) out.push({ kind: "todo", id: it.id, text: it.title, on: true });
    if (it.kind === "block") (it.checklist || []).forEach(function(c){ if (!c.checked) out.push({ kind: "step", id: c.id, text: c.text, from: it.title, on: true }); });
  });
  var doneN = D.items.filter(function(it){ return it.kind === "block" && (it.checklist || []).length && it.checklist.every(function(c){ return c.checked; }); }).length;
  SH = { kind: "sweep", list: out };
  openSheet('<div class="sm">' + DN[kd(KEY).getDay()] + " " + kd(KEY).getDate() + " " + MN[kd(KEY).getMonth()] + '</div><div class="big">End of day</div>'
    + '<div class="cols" style="grid-template-columns:1fr 1fr;margin-top:12px"><div class="fld"><div class="sm">Blocks done</div><div class="n2">' + doneN + '</div></div><div class="fld"><div class="sm">Not finished</div><div class="n2">' + out.length + '</div></div></div>'
    + (out.length ? '<div class="sm" style="margin:14px 0 4px">Move to tomorrow\'s to-dos</div><div class="li">' + out.map(function(s, i){ return '<div><button class="c f" data-sw="' + i + '"></button><div>' + esc(s.text) + (s.from ? '<div class="sm">' + esc(s.from) + '</div>' : "") + '</div></div>'; }).join("") + '</div>' : '<div class="empty" style="margin-top:12px">Nothing unfinished</div>')
    + '<div class="row" style="margin-top:16px">' + (out.length ? '<button class="btnp" data-act="swOk">Move to tomorrow</button>' : "") + '<button class="btn" data-act="close">Not now</button></div>');
}
function openMenu(){
  listSheet("Planner", "", [["late", "Running late, push everything 15 min"], ["focus", "Focus on the current block"], ["sweep", "End of day review"], ["presets", "Presets"], ["tpls", "Day templates"], ["copyTo", "Copy this day to"], ["saveTpl", "Save this day as a template"], ["lect", S.hideLectures ? "Show lectures" : "Hide lectures"]], function(v){
    if (v === "late"){ closeSheet(); return late(); }
    if (v === "focus"){ closeSheet(); var fc = D.items.filter(function(i){ var n = nowMin(); return n != null && i.start <= n && i.end > n && i.kind !== "event"; })[0]; return fc ? openFocus(fc) : toast("Nothing on now"); }
    if (v === "presets") return openPresets();
    if (v === "tpls") return listSheet("Day templates", "Tap one to add its blocks to this day", S.templates.map(function(t, i){ return ["t" + i, t.name + ", " + t.blocks.length + " blocks"]; }).concat([["del", "Delete a template"]]), function(x){
      if (x === "del") return listSheet("Delete a template", "", S.templates.map(function(t, i){ return [String(i), t.name]; }), function(i){ S.templates.splice(+i, 1); closeSheet(); run(saveSettings(), "Template deleted"); });
      applyTpl(+x.slice(1)); });
    if (v === "copyTo") return copyTo();
    if (v === "saveTpl") return saveTpl();
    if (v === "lect"){ S.hideLectures = !S.hideLectures; closeSheet(); return run(saveSettings()); }
    if (v === "sweep") return openSweep();
  });
}
function applyTpl(i){ var t = S.templates[i]; closeSheet(); toast("Adding " + t.name); run(api("createMany", { blocks: t.blocks.map(function(b){ return body(KEY, fromTpl(b)); }) }), "Added " + t.name); }
function copyTo(){
  var rows = []; for (var j = 1; j <= 7; j++){ var k = dk(addDays(kd(KEY), j)), x = kd(k); rows.push([k, (j === 1 ? "Tomorrow, " : "") + DN[x.getDay()] + " " + x.getDate() + " " + MN[x.getMonth()].slice(0, 3)]); }
  listSheet("Copy this day to", "Blocks and their steps, unticked", rows, function(to){
    var bl = D.items.filter(function(i){ return i.kind === "block"; }); closeSheet();
    if (!bl.length) return toast("Nothing to copy");
    run(api("createMany", { blocks: bl.map(function(b){ return body(to, b); }) }), "Copied " + bl.length + " blocks");
  });
}
function copyPrev(){
  var from = dk(addDays(kd(KEY), -1)); closeSheet(); toast("Copying the day before");
  api("load", { from: from, to: KEY, dayFrom: from, dayTo: from, todayKey: todayKey() }).then(function(raw){
    var keep = D, d = build(from, raw); D = keep;
    var bl = d.items.filter(function(i){ return i.kind === "block"; });
    if (!bl.length){ toast("Nothing to copy on that day"); return; }
    return run(api("createMany", { blocks: bl.map(function(b){ return body(KEY, b); }) }), "Copied " + bl.length + " blocks");
  });
}
function saveTpl(){
  var bl = D.items.filter(function(i){ return i.kind === "block"; });
  if (!bl.length) return toast("Add some blocks first");
  openSheet('<div class="big">Save as a template</div><div class="sm">' + bl.length + ' blocks</div><input class="inp" id="tName" style="margin-top:12px" value="' + (/^(Sat|Sun)/.test(DN[kd(KEY).getDay()]) ? "weekend" : "uni day") + '"><div class="row" style="margin-top:14px"><button class="btnp" data-act="tSave">Save</button><button class="btn" data-act="close">Cancel</button></div>');
  SH = { kind: "tpl", bl: bl };
}
function late(){
  var n = nowMin(); if (n == null) return toast("Only works on today");
  var later = D.items.filter(function(i){ return (i.kind === "block" || i.kind === "todo") && !i.done && i.end > n; });
  if (!later.length) return toast("Nothing left to push back");
  var s0 = s0Of(KEY), iso = function(m){ return isoLocal(s0 + m * 60000); };
  var jobs = later.map(function(i){ var st = i.start >= n - 5 ? i.start + 15 : i.start, en = i.end + 15;
    return function(){ return i.kind === "todo" ? api("todoDate", { id: i.id, start: iso(st), end: iso(en) }) : api("updateBlock", { id: i.id, block: { start: iso(st), end: iso(en) } }); }; });
  later.forEach(function(i){ if (i.start >= n - 5) i.start += 15; i.end += 15; }); draw();
  run(jobs.reduce(function(p, f){ return p.then(f); }, Promise.resolve()), "Everything after now moved 15 min later");
}

/* ---------- focus ---------- */
var F = null, fT = null;
function openFocus(it){
  F = it; $("plFocus").classList.add("on"); tickFocus(); clearInterval(fT); fT = setInterval(tickFocus, 1000);
}
function tickFocus(){
  if (!F) return;
  var now = new Date(), s = s0Of(KEY) + F.start * 60000, e = s0Of(KEY) + F.end * 60000, left = Math.max(0, Math.round((e - now) / 1000)), frac = Math.min(1, Math.max(0, (now - s) / (e - s)));
  var steps = F.checklist || [];
  $("plFocus").innerHTML = '<div class="fwrap"><div class="sm">Focus</div><div class="greet">' + esc(F.title) + '</div><div class="ring" style="background:conic-gradient(var(--roset) 0 ' + (frac * 100) + '%,var(--soft) ' + (frac * 100) + '% 100%)"><div><div class="greet" style="font-size:46px">' + pad(Math.floor(left / 60)) + ":" + pad(left % 60) + '</div><div class="sm">left, ends ' + hm(F.end) + '</div></div></div>'
    + (steps.length ? '<div class="pnl li" style="text-align:left">' + steps.map(function(c, i){ return '<div><button class="c' + (c.checked ? " f" : "") + '" data-ftick="' + i + '"></button>' + esc(c.text) + '</div>'; }).join("") + '</div>' : "")
    + '<div class="row" style="justify-content:center;margin-top:16px"><button class="btnp" data-fact="done">Done</button><button class="btn" data-fact="plus">+15 min</button><button class="btn" data-fact="close">Close</button></div></div>';
}
function closeFocus(){ F = null; clearInterval(fT); $("plFocus").classList.remove("on"); }

/* ---------- actions ---------- */
function tickStep(it, i){
  var c = it.checklist[i]; c.checked = !c.checked;
  run(api("check", { id: c.id, checked: c.checked, text: c.text, block: it.id, todo: c.todo || null, dateKey: KEY === todayKey() && c.checked ? KEY : null, which: which(it.start) }).then(function(r){ if (r && r.habit) toast(r.habit + " habit ticked too"); }));
}
function doneSet(){ try { return JSON.parse(localStorage.getItem("planner-done-" + KEY)) || {}; } catch (e){ return {}; } }
function markDone(id){
  var it = itemById(id); if (!it) return;
  if (it.kind === "todo") return run(api("todoDone", { id: it.id, title: it.title, dateKey: KEY === todayKey() ? KEY : null, which: which(it.start) }), "Done");
  var open = (it.checklist || []).filter(function(c){ return !c.checked; });
  if (!(it.checklist || []).length){ var ds = doneSet(); if (ds[it.id]) delete ds[it.id]; else ds[it.id] = 1; try { localStorage.setItem("planner-done-" + KEY, JSON.stringify(ds)); } catch (e){} draw(); return; }
  if (!open.length) return toast("All steps done");
  open.forEach(function(c){ c.checked = true; }); draw();
  run(open.reduce(function(p, c){ return p.then(function(){ return api("check", { id: c.id, checked: true, text: c.text, block: it.id, dateKey: KEY === todayKey() ? KEY : null, which: which(it.start) }); }); }, Promise.resolve()), "Done");
}
function toMin(v){ var p = String(v).split(":"); return +p[0] * 60 + +p[1]; }

document.addEventListener("click", function(ev){
  var root = ev.target.closest("#plMain,#plSheet,#plFocus,#plOv"); if (!root) return;
  var t = ev.target.closest("button,[data-id],[data-todo],[data-pick],[data-editp]") || ev.target;
  var ds = t.dataset || {};
  if (root.id === "plOv"){ closeSheet(); return; }
  if (ds.day){ KEY = ds.day; if (ds.open) VIEW = "day"; if (ds.addon){ VIEW = "day"; load(KEY).then(function(){ draw(); openAdd(); }); return; } if (D && D.byDay && !ds.wk && VIEW === "day"){ build(KEY, D.raw); } draw(); load(KEY).then(draw); return; }
  if (ds.done){ ev.stopPropagation(); markDone(ds.done); return; }
  if (ds.focus){ var fi = itemById(ds.focus); closeSheet(); if (fi) openFocus(fi); return; }
  if (ds.plus){ var pi = itemById(ds.plus); if (pi) run(api("updateBlock", { id: pi.id, block: { end: isoLocal(s0Of(KEY) + (pi.end + 15) * 60000), start: isoLocal(s0Of(KEY) + pi.start * 60000) } }), "+15 min"); return; }
  if (ds.gap){ openAdd(+ds.gap, +ds.len); return; }
  if (ds.tpl){ applyTpl(+ds.tpl); return; }
  if (ds.put){ var fl0 = freeLeft()[0]; if (fl0) putAt(ds.put, fl0[0], Math.min(60, fl0[1] - fl0[0])); return; }
  if (ds.todo){ var td = D.tray.filter(function(x){ return x.id === ds.todo; })[0]; if (td) openTodo(td); return; }
  if (ds.id && root.id === "plMain"){ var it = itemById(ds.id); if (it) openBlock(it); return; }
  if (ds.pick !== undefined && SH && SH.pick){ var f = SH.pick; f(ds.pick); return; }
  if (ds.editp !== undefined){ openPreset(+ds.editp); return; }
  // block sheet
  if (SH && SH.kind === "block"){
    var b = SH.it;
    if (ds.tick !== undefined){ tickStep(b, +ds.tick); openBlock(b); return; }
    if (ds.del !== undefined){ var c = b.checklist.splice(+ds.del, 1)[0]; openBlock(b); run(api("delItem", { id: c.id, page: b.id })); return; }
    if (ds.up !== undefined){ var i = +ds.up; if (i > 0){ var x = b.checklist.splice(i, 1)[0]; b.checklist.splice(i - 1, 0, x); openBlock(b); run(api("reorderItems", { page: b.id, items: b.checklist.map(function(s){ return { text: s.text, checked: s.checked, todo: s.todo }; }) }), "Order saved"); } return; }
    if (ds.ren !== undefined){ var s = b.checklist[+ds.ren], nv = prompt("Rename step", s.text); if (nv && nv !== s.text){ s.text = nv; openBlock(b); run(api("renameItem", { id: s.id, text: nv, page: b.id })); } return; }
    if (ds.intoblock){ var tt = D.tray.filter(function(x){ return x.id === ds.intoblock; })[0]; closeSheet(); run(api("addItem", { page: b.id, text: tt.title, todo: tt.id }), "Added as a step"); return; }
  }
  if (SH && SH.kind === "add"){
    var A = SH.A; A.name = ($("aName") || {}).value; if ($("aStart")) A.start = toMin($("aStart").value);
    if (ds.len){ A.len = +ds.len; drawAdd(); return; }
    if (ds.col){ A.color = ds.col; drawAdd(); return; }
    if (ds.icon){ A.icon = ds.icon; drawAdd(); return; }
    if (ds.preset !== undefined){ var p = S.presets[+ds.preset]; A.preset = p.id; A.name = p.name; A.len = p.len; A.color = p.color; A.icon = p.icon; A.ck = p.checklist.slice(); drawAdd(); return; }
  }
  if (SH && SH.kind === "preset"){
    var P = SH.p; P.name = ($("pName") || {}).value || P.name;
    if (ds.plen){ P.len = +ds.plen; drawPreset(); return; }
    if (ds.pcol){ P.color = ds.pcol; drawPreset(); return; }
    if (ds.picon){ P.icon = ds.picon; drawPreset(); return; }
    if (ds.pdel !== undefined){ P.checklist.splice(+ds.pdel, 1); drawPreset(); return; }
  }
  if (SH && SH.kind === "sweep" && ds.sw !== undefined){ var sw = SH.list[+ds.sw]; sw.on = !sw.on; t.classList.toggle("f", sw.on); return; }
  if (ds.ftick !== undefined && F){ tickStep(F, +ds.ftick); tickFocus(); return; }
  if (ds.fact){
    if (ds.fact === "close") closeFocus();
    if (ds.fact === "done"){ var fid = F.id; closeFocus(); markDone(fid); }
    if (ds.fact === "plus"){ F.end += 15; run(api("updateBlock", { id: F.id, block: { start: isoLocal(s0Of(KEY) + F.start * 60000), end: isoLocal(s0Of(KEY) + F.end * 60000) } }), "+15 min"); tickFocus(); }
    return;
  }
  var a = ds.act; if (!a) return;
  var now = nowMin();
  switch (a){
    case "close": closeSheet(); break;
    case "add": openAdd(); break;
    case "week": VIEW = "week"; load(KEY).then(draw); draw(); break;
    case "day": VIEW = "day"; draw(); break;
    case "more": openMenu(); break;
    case "tray": openTray(); break;
    case "sweep": openSweep(); break;
    case "late": late(); break;
    case "copyPrev": copyPrev(); break;
    case "copyTo": copyTo(); break;
    case "saveTpl": saveTpl(); break;
    case "presets": openPresets(); break;
    case "focus": var cur = D.items.filter(function(i){ return now != null && i.start <= now && i.end > now && i.kind === "block"; })[0] || D.items.filter(function(i){ return i.kind === "block" && (now == null || i.end > now); })[0]; if (cur) openFocus(cur); else toast("Nothing to focus on"); break;
    case "plan": planDay(); break;
    case "addSave":
      var A2 = SH.A, name = ($("aName").value || "").trim(); A2.start = toMin($("aStart").value);
      if (!name) return toast("Give it a name");
      closeSheet();
      run(api("createBlock", { block: body(KEY, { title: name, preset: A2.preset, icon: A2.icon, color: A2.color, start: A2.start, end: A2.start + A2.len, checklist: A2.ck }) }), "Added " + name); break;
    case "saveTime":
      var it2 = SH.it, st = toMin($("bStart").value), en = toMin($("bEnd").value); if (en <= st) en = st + 15;
      var s0 = s0Of(KEY); closeSheet();
      run(it2.kind === "todo" ? api("todoDate", { id: it2.id, start: isoLocal(s0 + st * 60000), end: isoLocal(s0 + en * 60000) })
        : it2.kind === "event" ? api("eventUpdate", { id: it2.id, start: isoLocal(s0 + st * 60000), end: isoLocal(s0 + en * 60000) })
        : api("updateBlock", { id: it2.id, block: { start: isoLocal(s0 + st * 60000), end: isoLocal(s0 + en * 60000) } }), "Moved to " + hm(st)); break;
    case "repeat":
      var rb = SH.it;
      listSheet("Repeat " + rb.title, hm(rb.start) + "–" + hm(rb.end) + " each time", [["tomorrow", "Tomorrow"], ["weekdays", "Every weekday this week"], ["week", "Every day for the next week"]], function(how){
        var base = kd(KEY), keys = [];
        if (how === "tomorrow") keys.push(dk(addDays(base, 1)));
        if (how === "week") for (var i = 1; i <= 7; i++) keys.push(dk(addDays(base, i)));
        if (how === "weekdays"){ var mon = mondayOf(KEY); for (var j = 0; j < 5; j++){ var k = dk(addDays(mon, j)); if (k > KEY) keys.push(k); } }
        closeSheet(); if (!keys.length) return toast("No weekdays left this week");
        run(api("createMany", { blocks: keys.map(function(k){ return body(k, rb); }) }), "Repeated on " + keys.length + " days");
      }); break;
    case "tomorrow":
      var tb = SH.it, s1 = s0Of(dk(addDays(kd(KEY), 1))); closeSheet();
      run(api("updateBlock", { id: tb.id, block: { start: isoLocal(s1 + tb.start * 60000), end: isoLocal(s1 + tb.end * 60000) } }), "Moved to tomorrow"); break;
    case "delete":
      var db = SH.it; closeSheet();
      if (db.tt){ if (S.removedClasses.indexOf(db.tt) < 0) S.removedClasses.push(db.tt); run(saveSettings().then(function(){ return api("archive", { id: db.id }); }), "Removed from your planner, still in your timetable"); }
      else run(api("archive", { id: db.id }), "Deleted " + db.title); break;
    case "unplan": var ub = SH.it; closeSheet(); run(api("todoDate", { id: ub.id, start: KEY }), "Back in your to-dos"); break;
    case "rename": var rn = SH.it, nn = prompt("Rename", rn.title); if (nn && nn !== rn.title){ closeSheet(); run(api("updateBlock", { id: rn.id, block: { title: nn } }), "Renamed"); } break;
    case "look": var lb = SH.it; listSheet("Change look", "", LOOKS.map(function(l){ return [l[0], l[1]]; }), function(c){ closeSheet(); run(api("updateBlock", { id: lb.id, block: { colour: c } })); }); break;
    case "savePreset":
      var sp = SH.it, ex = presetByName(sp.title);
      var np = { id: ex ? ex.id : "p" + Date.now(), name: sp.title.toLowerCase(), icon: sp.icon, color: lookOf(sp.color)[0], len: sp.end - sp.start, remind: true, checklist: (sp.checklist || []).map(function(c){ return c.text; }) };
      S.presets = S.presets.filter(function(p){ return p.id !== np.id; }).concat([np]); closeSheet(); run(saveSettings(), "Preset saved"); break;
    case "allDone": var ab = SH.it; closeSheet(); markDone(ab.id); break;
    case "psave":
      var P2 = SH.p; P2.name = ($("pName").value || "").trim(); var ps = ($("pStep").value || "").trim(); if (ps) P2.checklist.push(ps);
      if (!P2.name) return toast("Give it a name");
      if (SH.i >= 0) S.presets[SH.i] = P2; else S.presets.push(P2);
      run(saveSettings(), "Preset saved"); openPresets(); break;
    case "pdelete": S.presets.splice(SH.i, 1); run(saveSettings(), "Preset deleted"); openPresets(); break;
    case "premind": SH.p.remind = SH.p.remind === false; SH.p.name = $("pName").value; drawPreset(); break;
    case "swOk":
      var pick = SH.list.filter(function(s){ return s.on; }), tm = dk(addDays(kd(KEY), 1)); closeSheet();
      S.swept[KEY] = true;
      run(pick.reduce(function(p, s){ return p.then(function(){ return s.kind === "todo" ? api("todoDate", { id: s.id, start: tm }) : api("todoNew", { title: s.text, date: tm }); }); }, Promise.resolve()).then(saveSettings), pick.length + " moved to tomorrow"); break;
    case "tSave":
      var tn = ($("tName").value || "").trim(); if (!tn) return toast("Give it a name");
      var tpl = { id: "t" + Date.now(), name: tn, blocks: SH.bl.map(function(b){ return { title: b.title, preset: b.preset || null, icon: b.icon, color: b.color, start: b.start, end: b.end, checklist: (b.checklist || []).map(function(c){ return c.text; }) }; }) };
      S.templates = S.templates.filter(function(x){ return x.name !== tn; }).concat([tpl]); closeSheet(); run(saveSettings(), "Saved " + tn); break;
  }
});
document.addEventListener("keydown", function(e){
  if (e.key === "Enter" && e.target.id === "stepIn" && SH && SH.kind === "block"){
    var v = e.target.value.trim(); if (!v) return; var b = SH.it; b.checklist.push({ id: "tmp" + Date.now(), text: v, checked: false }); openBlock(b);
    run(api("addItem", { page: b.id, text: v })); setTimeout(function(){ var x = $("stepIn"); if (x) x.focus(); }, 30);
  }
  if (e.key === "Enter" && e.target.id === "pStep" && SH && SH.kind === "preset"){ var p = e.target.value.trim(); if (p){ SH.p.checklist.push(p); SH.p.name = $("pName").value; drawPreset(); setTimeout(function(){ $("pStep").focus(); }, 30); } }
  if (e.key === "Escape"){ closeSheet(); closeFocus(); }
});

/* ---------- plan my day (only when tapped) ---------- */
function planDay(){
  // fills free gaps from now with the to-dos waiting, using her rules; she confirms before anything is saved
  var n = nowMin() == null ? 9 * 60 : Math.ceil(nowMin() / 15) * 15, energy = lsGet("life-energy-" + KEY) || "OK";
  var gaps = [], prev = n; D.items.concat([{ start: 22 * 60, end: 22 * 60 }]).forEach(function(i){ if (i.start - prev >= 30) gaps.push([prev, i.start]); prev = Math.max(prev, i.end); });
  var cap = energy === "Low" ? 2 : energy === "OK" ? 3 : 5, out = [], studyDone = D.items.some(function(i){ return /brain stack/i.test(i.title); });
  D.tray.slice(0, 12).forEach(function(td){
    if (out.length >= cap) return;
    var study = /study|revise|revision|past paper|problem set|essay|lecture|catch.?up|exam/i.test(td.title), len = study ? 60 : 30;
    for (var g = 0; g < gaps.length; g++){
      var gp = gaps[g], need = len + (study && !studyDone ? 45 : 0);
      if (/hair/i.test(td.title) && gp[0] >= 19 * 60) continue;   // never wash hair at night
      if (gp[1] - gp[0] >= need){
        if (study && !studyDone){ out.push({ title: "brain stack", start: gp[0], end: gp[0] + 45, icon: "notebook-pen", color: "brain" }); gp[0] += 45; studyDone = true; }
        out.push({ title: td.title, start: gp[0], end: gp[0] + len, todo: td.id, icon: study ? "book-open" : "pen-line", color: study ? "study" : "home" }); gp[0] += len; break;
      }
    }
  });
  if (!out.length) return toast("No to-dos fit in today's gaps");
  SH = { kind: "plan", out: out };
  openSheet('<div class="big">Plan my day</div><div class="sm">Energy ' + energy + ", " + out.length + ' blocks into free gaps</div><div class="li" style="margin-top:10px">' + out.map(function(o){ return '<div><span class="pip sm2" style="background:' + col(o.color) + '">' + svg(o.icon) + '</span><div>' + esc(o.title) + '<div class="sm">' + hm(o.start) + "–" + hm(o.end) + '</div></div></div>'; }).join("") + '</div><div class="row" style="margin-top:16px"><button class="btnp" data-act="planOk">Add these</button><button class="btn" data-act="close">Not now</button></div>');
}
document.addEventListener("click", function(ev){
  var b = ev.target.closest('[data-act="planOk"]'); if (!b || !SH || SH.kind !== "plan") return;
  var out = SH.out, s0 = s0Of(KEY); closeSheet();
  run(out.reduce(function(p, o){ return p.then(function(){ return o.todo ? api("todoDate", { id: o.todo, start: isoLocal(s0 + o.start * 60000), end: isoLocal(s0 + o.end * 60000) }) : api("createBlock", { block: body(KEY, o) }); }); }, Promise.resolve()), "Planned");
});

/* ---------- styles ---------- */
var css = `
#plMain{position:relative}
.pl-big{white-space:nowrap;margin:2px 0 4px}
.ib{width:42px;height:42px;border-radius:50%;background:var(--soft);display:grid;place-items:center;flex:none}
.pl-acts .btnp{white-space:nowrap;padding:11px 18px}
.pnl .chip{background:var(--soft)}
.sec{align-items:baseline}
.pl-head{display:flex;justify-content:space-between;align-items:center;gap:10px;min-height:42px;margin-top:-13px}.pl-row+.pl-chips{margin-top:10px}
.pl-acts{display:flex;gap:8px;align-items:center}
.pl-row{display:flex;justify-content:space-between;align-items:flex-end;gap:10px}
.seg{display:flex;background:var(--soft);border-radius:999px;padding:3px;flex:none;margin-bottom:6px}.seg button{padding:7px 14px;border-radius:999px;font-size:13px;color:var(--mu)}.seg button.on{background:var(--panel);color:var(--tx);box-shadow:0 1px 4px rgba(40,20,20,.12)}
.adrow{display:flex;gap:8px;flex-wrap:wrap;margin:2px 0 14px}.ad{font-size:12.5px;padding:7px 13px;border-radius:999px;background:var(--soft);color:var(--tx)}.ad.todo{background:var(--cocoa);color:var(--on)}
.tl2{position:relative;padding:4px 0 10px}
.tr,.tg,.tn{display:grid;grid-template-columns:46px 52px 1fr 34px;align-items:stretch;width:100%;text-align:left}
.tr{cursor:pointer;margin:3px 0}
.tt{font-size:12px;color:var(--mu);display:flex;flex-direction:column;justify-content:space-between;padding:6px 0;font-variant-numeric:tabular-nums}
.trail{position:relative;display:flex;justify-content:center}
.cap{width:44px;border-radius:999px;display:grid;place-items:center;color:#FBF3F3;position:relative;z-index:1}
.cap svg.i{width:19px;height:19px}
.tx{align-self:center;padding:0 6px 0 12px;min-width:0}.tx .n{font-weight:500;font-size:15.5px;line-height:1.3}.tx .tm{font-size:12px;color:var(--mu);margin-bottom:1px}
.tr .ck,.tr .ckx{align-self:center;justify-self:end;width:26px;height:26px;border-radius:50%;border:2px solid var(--rose)}.tr .ckx{border:0}
.tr.done .n{text-decoration:line-through;color:var(--mu)}.tr.past:not(.done) .cap{opacity:.55}
.tr.now .tm{color:var(--roset)}.tr.now .tt span:first-child{color:var(--roset);font-weight:600}
.tg .trail::before{content:"";position:absolute;top:0;bottom:0;left:50%;border-left:2px dotted var(--line)}
.tg .tx{font-size:12.5px;color:var(--mu)}
.tn{height:18px;align-items:center;margin:2px 0}.tn .tt{color:var(--roset);font-weight:600;padding:0}.tn .trail i{width:10px;height:10px;border-radius:50%;background:var(--roset);z-index:2}.tn .ln{grid-column:3 / 5;height:2px;background:var(--roset);border-radius:2px;margin-left:-26px}
.tempty{padding:20px 4px}.st{display:flex;gap:14px;align-items:center}.bigpip{width:46px;min-height:58px;height:58px}.pl-cols>div:last-child>.pnl{margin-bottom:12px}
.dts{display:flex;gap:2px;height:5px}.dts i{width:5px;height:5px;border-radius:50%}
.curp{background:var(--cocoa);color:var(--on)}.curp .sm{color:var(--on);opacity:.8}.curp .bar{height:6px;border-radius:6px;background:rgba(255,255,255,.18);margin:12px 0 8px;overflow:hidden}.curp .bar i{display:block;height:100%;background:var(--rose)}.curp .btn{background:rgba(255,255,255,.14);color:var(--on)}.curp .play{background:var(--on);color:var(--cocoa)}
.nx .nxb{width:8px;height:22px;border-radius:6px;flex:none}
.dring{display:flex;gap:14px;align-items:center}.dring .n{font-weight:500}
.ring2{width:58px;height:58px;border-radius:50%;display:grid;place-items:center;flex:none}.ring2 span{width:46px;height:46px;border-radius:50%;background:var(--panel);display:grid;place-items:center;font-size:13px;font-weight:600}
#plSheet .ring2 span{background:var(--bg)}
.fgrid{display:grid;grid-template-columns:1fr 1fr;gap:10px}.fg{border:1.5px dashed var(--rose);border-radius:18px;padding:12px 14px;text-align:left;display:flex;flex-direction:column}.fg b{font-size:17px;font-weight:600}
.sm2b{padding:8px 13px;font-size:12.5px;white-space:nowrap}
.tr.drop .tx,.tg.drop{background:var(--soft);border-radius:14px}
.tr + .tr .trail::before,.tr + .tn .trail::before,.tn + .tr .trail::before{content:"";position:absolute;top:-6px;height:10px;left:50%;border-left:2px solid var(--line)}

@media (min-width:900px){.tr,.tg,.tn{grid-template-columns:56px 60px 1fr 40px}.tx .n{font-size:16px}}

.wkstrip{display:flex;align-items:center;margin:14px -6px 10px}
.wk-arr{width:26px;display:grid;place-items:center;color:var(--mu)}
.wd{flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;font-size:12px;color:var(--mu);padding:4px 0}
.wd b{display:grid;place-items:center;width:36px;height:36px;border-radius:50%;font-weight:400;font-size:14px;color:var(--tx)}
.dts{min-height:5px}
.wd.today b{box-shadow:inset 0 0 0 1.5px var(--rose)}.wd.on b{background:var(--roset);color:var(--bg);box-shadow:none}
.pl-chips{margin-bottom:12px;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}.pl-chips::-webkit-scrollbar{display:none}
.chip{display:flex;gap:6px;align-items:center;white-space:nowrap}.chip svg.i{width:15px;height:15px}
.tl{padding:14px 12px}
.pb{display:flex;gap:10px;margin-bottom:8px;cursor:pointer}
.pip{width:42px;min-height:42px;border-radius:999px;display:grid;place-items:center;flex:none;color:#FBF3F3}
.pip svg.i{width:18px;height:18px}.pip.sm2{width:30px;min-height:30px;height:30px}.pip.sm2 svg.i{width:15px;height:15px}
.pb.now .pip{box-shadow:0 0 0 3px var(--panel),0 0 0 5px var(--roset)}
.pb.past:not(.now) .pip{opacity:.5}
.pbc{flex:1;border-radius:20px;padding:10px 14px;display:flex;justify-content:space-between;align-items:center;gap:10px;min-width:0}
.pbt{min-width:0}.pbt .n{font-weight:500}.pbt .tm{font-size:12px;color:var(--mu)}.pb.now .tm{color:var(--roset)}
.pb.done .n{text-decoration:line-through;color:var(--mu)}
.ck{width:24px;height:24px;border-radius:50%;border:2px solid var(--rose);flex:none}.ck.f{background:var(--roset);border-color:var(--roset)}
.gap{display:block;width:calc(100% - 52px);margin:0 0 8px 52px;border:1.5px dashed var(--line);border-radius:999px;padding:6px 14px;font-size:12px;color:var(--mu);text-align:left}
.pl-cols{display:grid;grid-template-columns:1.35fr 1fr;gap:16px;align-items:start}
.fab{position:fixed;right:22px;bottom:calc(98px + env(safe-area-inset-bottom));width:56px;height:56px;border-radius:50%;background:var(--cocoa);color:var(--on);display:grid;place-items:center;z-index:15;box-shadow:0 8px 20px rgba(30,18,16,.25)}
@media (min-width:900px){.fab{bottom:28px;right:32px}}
.wkgrid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;padding:12px 8px}
.wkcol{display:flex;flex-direction:column;gap:5px;min-width:0}
.wkh{font-size:12px;color:var(--mu);text-align:center;padding:4px 0}.wkcol.today .wkh{color:var(--roset);font-weight:600}
.wkb{border-radius:12px;padding:7px 6px;font-size:11px;text-align:left;line-height:1.25;overflow:hidden;word-break:break-word}.wkb span{display:block;color:var(--mu);font-size:10px}
.wkadd{font-size:11px;color:var(--mu);padding:4px 0}
.btn .i,.chip .i{vertical-align:-3px}.btn{display:inline-flex;align-items:center;gap:5px}
@media (max-width:699px){.wkgrid{display:block;padding:6px 16px}.wkcol{flex-direction:row;flex-wrap:wrap;align-items:center;gap:6px;padding:12px 0;border-bottom:1px solid var(--line,rgba(140,100,100,.15))}.wkcol:last-child{border-bottom:0}.wkh{width:100%;text-align:left;font-size:13px}.wkb{font-size:12.5px;padding:7px 11px;border-radius:14px}.wkb span{display:inline;margin-right:6px}}
#plOv{position:fixed;inset:0;background:rgba(20,12,12,.35);opacity:0;pointer-events:none;transition:opacity .2s;z-index:40}
#plOv.on{opacity:1;pointer-events:auto}
#plSheet{position:fixed;left:0;right:0;bottom:0;max-height:88%;overflow-y:auto;background:var(--panel);border-radius:30px 30px 0 0;padding:10px 18px calc(22px + env(safe-area-inset-bottom));z-index:41;transform:translateY(105%);transition:transform .3s cubic-bezier(.2,.9,.3,1)}
#plSheet.on{transform:none}
@media (min-width:900px){#plSheet{left:50%;right:auto;bottom:auto;top:50%;width:520px;border-radius:28px;transform:translate(-50%,-46%) scale(.98);opacity:0;pointer-events:none;transition:opacity .15s,transform .15s;max-height:84%}#plSheet.on{transform:translate(-50%,-50%);opacity:1;pointer-events:auto}}
.grab{width:40px;height:5px;border-radius:9px;background:var(--line);margin:0 auto 14px}
.inp{font:inherit;font-size:15px;background:var(--soft);color:var(--tx);border:0;border-radius:16px;padding:12px 14px;width:100%}
.inp.flat{background:none;padding:0;border-radius:0}
.fld{background:var(--soft);border-radius:18px;padding:10px 14px}
.sw{width:34px;height:34px;border-radius:50%}.sw.on{box-shadow:0 0 0 3px var(--panel),0 0 0 5px var(--tx)}
.dotc{width:10px;height:10px;border-radius:50%}
.icons{max-height:132px;overflow-y:auto}.ib{width:40px;height:40px;border-radius:50%;background:var(--soft);display:grid;place-items:center}.ib.on{background:var(--cocoa);color:var(--on)}
.mini{width:28px;height:28px;border-radius:50%;display:inline-grid;place-items:center;color:var(--mu)}.mini svg.i{width:15px;height:15px}
.mini[data-up] svg{transform:rotate(90deg)}
.li .c{cursor:pointer}.stx{flex:1;cursor:text}
.flatp{padding:4px 16px}.flatp>div{cursor:pointer}
#plFocus{position:fixed;inset:0;background:var(--bg);z-index:45;display:none;overflow-y:auto;padding:calc(30px + env(safe-area-inset-top)) 18px 40px}
#plFocus.on{display:block}.fwrap{max-width:480px;margin:0 auto;text-align:center}
.ring{width:220px;height:220px;border-radius:50%;margin:24px auto;display:grid;place-items:center}
.ring>div{width:190px;height:190px;border-radius:50%;background:var(--bg);display:grid;place-items:center}
#plToast{position:fixed;left:50%;bottom:calc(100px + env(safe-area-inset-bottom));transform:translateX(-50%);background:var(--cocoa);color:var(--on);padding:10px 16px;border-radius:999px;font-size:13px;opacity:0;transition:opacity .2s;z-index:60;pointer-events:none;max-width:88%;text-align:center}
#plToast.on{opacity:1}
`;
var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
["plOv","plSheet","plFocus","plToast"].forEach(function(id){ var d = document.createElement("div"); d.id = id; document.body.appendChild(d); });

/* ---------- public ---------- */
window.PLANNER = {
  show: function(){
    if (!S){ try { applySettings(JSON.parse(lsGet("planner-settings"))); } catch (e) { applySettings(null); } }
    if (!KEY) KEY = todayKey();
    var raw = lsGet("planner-day-" + KEY); if (!D && raw){ try { build(KEY, JSON.parse(raw)); draw(); } catch (e) {} }
    if (!D) $("plMain").innerHTML = '<div class="sm">Loading</div>';
    return load(KEY).then(draw, function(e){ toast(e.message); });
  },
  focus: function(id){ KEY = todayKey(); VIEW = "day"; return this.show().then(function(){ var it = itemById(id); if (it) openFocus(it); }); },
  redraw: draw
};
setInterval(function(){ if (D && !busy && VIEW === "day" && KEY === todayKey() && !$("plSheet").classList.contains("on") && document.getElementById("p-planner").classList.contains("on")) draw(); }, 60000);
document.addEventListener("dragstart", function(e){ var t = e.target.closest && e.target.closest("[data-todo]"); if (t) e.dataTransfer.setData("text/plain", t.dataset.todo); });
document.addEventListener("dragover", function(e){ var g = e.target.closest && e.target.closest("#plMain [data-gap]"); if (g){ e.preventDefault(); g.classList.add("drop"); } });
document.addEventListener("dragleave", function(e){ var g = e.target.closest && e.target.closest("#plMain [data-gap]"); if (g) g.classList.remove("drop"); });
document.addEventListener("drop", function(e){ var g = e.target.closest && e.target.closest("#plMain [data-gap]"); if (!g) return; e.preventDefault(); var id = e.dataTransfer.getData("text/plain"); if (id) putAt(id, +g.dataset.gap, Math.min(60, +g.dataset.len)); });
(function(){
  var sx = null, sy = 0;
  document.addEventListener("touchstart", function(e){ if (!e.target.closest || !e.target.closest("#plMain") || VIEW !== "day" || e.target.closest(".wkstrip")) { sx = null; return; } sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  document.addEventListener("touchend", function(e){ if (sx == null) return; var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null; if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5){ KEY = dk(addDays(kd(KEY), dx < 0 ? 1 : -1)); draw(); load(KEY).then(draw); } }, { passive: true });
})();

})();