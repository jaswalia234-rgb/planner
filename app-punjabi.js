/* Punjabi: daily lesson, Gurmukhi letters and phrase cards. Offline, progress in localStorage "pa-state". */
(function(){
var L = [["ੳ","oora","o, a vowel carrier"],["ਅ","aira","a, a vowel carrier"],["ੲ","iri","i, a vowel carrier"],["ਸ","sassa","s"],["ਹ","haha","h"],
["ਕ","kakka","k"],["ਖ","khakha","kh"],["ਗ","gagga","g"],["ਘ","ghagha","g with a low tone"],["ਙ","ngainga","ng"],
["ਚ","chacha","ch"],["ਛ","chhachha","chh"],["ਜ","jajja","j"],["ਝ","jhajha","j with a low tone"],["ਞ","nyainya","ny"],
["ਟ","taina","t, tongue curled back"],["ਠ","thattha","th, tongue curled back"],["ਡ","dadda","d, tongue curled back"],["ਢ","dhadha","d with a low tone, curled back"],["ਣ","nana","n, tongue curled back"],
["ਤ","tatta","t, tongue on teeth"],["ਥ","thattha","th, tongue on teeth"],["ਦ","dadda","d, tongue on teeth"],["ਧ","dhadha","d with a low tone, on teeth"],["ਨ","nanna","n"],
["ਪ","pappa","p"],["ਫ","phapha","ph"],["ਬ","babba","b"],["ਭ","bhabha","b with a low tone"],["ਮ","mamma","m"],
["ਯ","yayya","y"],["ਰ","rara","r"],["ਲ","lalla","l"],["ਵ","vava","v"],["ੜ","rara (flap)","r, tongue flicked back"]];
var P = [["ਸਤ ਸ੍ਰੀ ਅਕਾਲ","sat sri akal","Hello"],["ਤੁਸੀਂ ਕਿਵੇਂ ਹੋ?","tusi kiven ho","How are you (to elders)"],["ਤੂੰ ਕਿਵੇਂ ਏਂ?","tu kiven en","How are you (to friends)"],
["ਮੈਂ ਠੀਕ ਆਂ","main theek aan","I am fine"],["ਮਿਹਰਬਾਨੀ","meherbani","Thank you"],["ਹਾਂ / ਨਹੀਂ","haan / nahi","Yes / no"],
["ਮੈਨੂੰ ਨਹੀਂ ਪਤਾ","mainu nahi pata","I do not know"],["ਮੈਨੂੰ ਭੁੱਖ ਲੱਗੀ ਆ","mainu bhukh lagi aa","I am hungry"],["ਮੈਨੂੰ ਪਿਆਸ ਲੱਗੀ ਆ","mainu pyaas lagi aa","I am thirsty"],
["ਮੈਂ ਥੱਕ ਗਈ ਆਂ","main thak gayi aan","I am tired (said by a woman)"],["ਤੂੰ ਕਿੱਥੇ ਜਾਂਦੀ ਪਈ ਏਂ?","tu kitthe jandi pai en","Where are you going? (to a woman)"],
["ਤੈਨੂੰ ਕੀ ਚਾਹੀਦਾ?","tainu ki chahida","What do you need?"],["ਤੁਸੀਂ ਰੋਟੀ ਖਾਧੀ?","tusi roti khadhi","Have you eaten?"],["ਚਲੋ ਚੱਲੀਏ","chalo challiye","Let us go"],["ਬਹੁਤ ਵਧੀਆ","bahut vadhiya","Very good"]];
var ITEMS = L.map(function(x, i){ return { id: "l" + i, t: "l", a: x[0], b: x[1], c: x[2] }; }).concat(P.map(function(x, i){ return { id: "p" + i, t: "p", a: x[0], b: x[1], c: x[2] }; }));
var byId = {}; ITEMS.forEach(function(i){ byId[i.id] = i; });
function load(){ try { return JSON.parse(lsGet("pa-state")) || { cards: {}, days: [] }; } catch (e) { return { cards: {}, days: [] }; } }
var S = load(), M = "home", Q = [], QI = 0, SH = false, LN = [], LI = 0;
var SYN = false;
function save(){ lsSet("pa-state", JSON.stringify(S)); if (SYN) { clearTimeout(save.t); save.t = setTimeout(function(){ api("paSet", { state: S }).catch(function(){}); }, 800); } }
function sync(){ api("paGet", {}).then(function(r){ var R = r.state; SYN = true; if (R && R.cards){ Object.keys(R.cards).forEach(function(k){ var a = S.cards[k], b = R.cards[k]; if (!a || b.due > a.due) S.cards[k] = b; }); R.days.forEach(function(d){ if (S.days.indexOf(d) < 0) S.days.push(d); }); lsSet("pa-state", JSON.stringify(S)); } if (M === "home") draw(); save(); }).catch(function(){}); }
function speak(t){ var a = new Audio("/api/tts?q=" + encodeURIComponent(t) + "&k=" + encodeURIComponent(lsGet("planner-pass") || "")); a.play().catch(function(){}); }
function today(){ return dk(new Date()); }
function nextNew(){
  var l = [], p = [];
  ITEMS.forEach(function(i){ if (!S.cards[i.id]) (i.t === "l" ? l : p).push(i); });
  return l.slice(0, 5).concat(p.slice(0, 3));
}
function due(){ var t = today(); return ITEMS.filter(function(i){ var c = S.cards[i.id]; return c && c.due <= t; }); }
function addDays(n){ var d = new Date(); d.setDate(d.getDate() + n); return dk(d); }
function spk(i){ return '<button class="chip" data-say="' + esc(i.a) + '" style="margin-top:10px">Hear it</button>'; }
function front(i){ return i.t === "l" ? '<div style="font-size:84px;line-height:1.1;font-family:Playfair Display,serif">' + i.a + '</div>' : '<div class="big">' + esc(i.c) + '</div>'; }
function back(i){ return i.t === "l" ? '<div class="big">' + esc(i.b) + '</div><div class="sm" style="margin-top:6px">' + esc(i.c) + '</div>' : '<div style="font-size:30px;font-family:Playfair Display,serif">' + i.a + '</div><div class="big" style="margin-top:6px">' + esc(i.b) + '</div>'; }
function draw(){
  var h = '<button class="back" data-back>' + ic("back") + 'More</button>';
  if (M === "learn"){
    var i = LN[LI];
    h += '<div class="sm">' + (i ? (LI + 1) + " / " + LN.length : "Done") + '</div><div class="greet">New</div>';
    if (!i) h += '<div class="pnl" style="margin-top:16px"><div class="empty">Added to your cards</div></div><div class="chips" style="margin-top:12px"><button class="chip on" data-m="home">Back</button></div>';
    else h += '<div class="pnl" style="margin-top:16px;min-height:220px;text-align:center"><div style="display:flex;flex-direction:column;align-items:center;gap:10px;padding-top:10px">' + (i.t === "l" ? front(i) : '<div style="font-size:30px;font-family:Playfair Display,serif">' + i.a + '</div>') + (i.t === "l" ? "" : '<div class="big">' + esc(i.b) + '</div>') + (i.t === "l" ? '<div class="big">' + esc(i.b) + '</div>' : "") + '<div class="sm">' + esc(i.c) + '</div>' + spk(i) + '</div></div><div class="chips" style="margin-top:12px"><button class="chip on" id="paNext">Got it</button></div>';
  } else if (M === "review"){
    var c = Q[QI];
    h += '<div class="sm">' + (c ? (QI + 1) + " / " + Q.length : "Done") + '</div><div class="greet">Review</div>';
    if (!c) h += '<div class="pnl" style="margin-top:16px"><div class="empty">Nothing due</div></div><div class="chips" style="margin-top:12px"><button class="chip on" data-m="home">Back</button></div>';
    else {
      h += '<div class="pnl" style="margin-top:16px;min-height:220px;text-align:center"><div style="padding-top:10px">' + front(c) + (SH ? '<div style="margin-top:16px;border-top:1px solid var(--line);padding-top:14px">' + back(c) + '</div>' : "") + spk(c) + '</div></div>';
      h += SH ? '<div class="chips" style="margin-top:12px"><button class="chip" data-g="again">Again</button><button class="chip on" data-g="good">Good</button><button class="chip" data-g="easy">Easy</button></div>' : '<div class="chips" style="margin-top:12px"><button class="chip on" id="paShow">Show answer</button></div>';
    }
  } else {
    var nn = nextNew(), dd = due(), seen = Object.keys(S.cards).length, doneT = S.days.indexOf(today()) >= 0;
    var ls = ITEMS.filter(function(x){ return x.t === "l" && S.cards[x.id]; }).length;
    h += '<div class="sm">' + (doneT ? "Done today" : "10 minutes") + '</div><div class="greet">Punjabi</div>';
    h += '<div class="cols" style="grid-template-columns:1fr 1fr 1fr;margin-top:16px"><div class="pnl"><div class="sm">Due</div><div class="n2">' + dd.length + '</div></div><div class="pnl"><div class="sm">Letters</div><div class="n2">' + ls + '/35</div></div><div class="pnl"><div class="sm">Phrases</div><div class="n2">' + (seen - ls) + '/' + P.length + '</div></div></div>';
    h += '<div class="chips" style="margin-top:12px"><button class="chip on" data-m="review"' + (dd.length ? "" : " disabled") + '>Review</button><button class="chip" data-m="learn"' + (nn.length ? "" : " disabled") + '>New ' + nn.length + '</button><button class="chip" id="paDone">' + (doneT ? "Undo done" : "Mark done") + '</button></div>';
    h += '<div class="sec"><b>Gurmukhi</b></div><div class="pnl" style="display:flex;flex-wrap:wrap;gap:8px">' + L.map(function(x, k){ var c = S.cards["l" + k]; return '<span title="' + esc(x[1]) + '" style="width:40px;height:44px;display:flex;align-items:center;justify-content:center;border-radius:14px;font-size:22px;background:' + (c ? "var(--cocoa)" : "transparent") + ';color:' + (c ? "var(--on)" : "var(--mu)") + ';border:1px solid var(--line)">' + x[0] + '</span>'; }).join("") + '</div>';
    h += '<div class="sec"><b>Phrases</b></div><div class="pnl li">' + P.map(function(x, k){ var c = S.cards["p" + k]; return '<div><span class="c' + (c ? " f" : "") + '"></span><span style="flex:1;min-width:0">' + esc(x[1]) + '</span><span class="r sm">' + esc(x[2]) + '</span></div>'; }).join("") + '</div>';
  }
  $("sub").innerHTML = h;
  document.querySelectorAll("#sub [data-m]").forEach(function(b){ b.onclick = function(){ if (b.disabled) return; M = b.dataset.m; if (M === "review"){ Q = due(); QI = 0; SH = false; } if (M === "learn"){ LN = nextNew(); LI = 0; } draw(); }; });
  document.querySelectorAll("#sub [data-say]").forEach(function(b){ b.onclick = function(){ speak(b.dataset.say); }; });
  var n = $("paNext"); if (n) n.onclick = function(){ var i = LN[LI]; S.cards[i.id] = { due: today(), int: 0 }; LI++; save(); draw(); };
  var s = $("paShow"); if (s) s.onclick = function(){ SH = true; draw(); };
  document.querySelectorAll("#sub [data-g]").forEach(function(b){ b.onclick = function(){
    var c = S.cards[Q[QI].id], g = b.dataset.g;
    c.int = g === "again" ? 1 : Math.max(1, Math.round((c.int || 1) * (g === "easy" ? 3.5 : 2.2)));
    c.due = g === "again" ? today() : addDays(c.int);
    if (g === "again") Q.push(Q[QI]);
    QI++; SH = false; save(); draw();
  }; });
  var d = $("paDone"); if (d) d.onclick = function(){ var k = S.days.indexOf(today()); if (k >= 0) S.days.splice(k, 1); else S.days.push(today()); save(); draw(); };
}
window.drawPunjabi = function(){ M = "home"; draw(); if (!SYN) sync(); };
})();
