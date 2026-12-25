// node punjabi/test.js [shots-dir]  : unit checks, then plays every lesson in the built app in a phone-sized browser.
const { chromium, devices } = require("playwright");
const fs = require("fs"), path = require("path"), assert = require("assert");
const root = __dirname, shots = process.argv[2];
const SRS = new Function(fs.readFileSync(root + "/srs.js", "utf8") + "return SRS;")();

// scheduler and answer checking
let c = SRS.grade(null, 0, "2027-01-01"); c = SRS.grade(c, 2, "2027-01-01"); assert.equal(c.s, 1); assert.equal(c.due, "2027-01-02");
assert.equal(SRS.grade(c, 2, "2027-01-01").s, 1, "cramming does not inflate");
c = SRS.grade(c, 2, "2027-01-02"); assert.equal(c.s, 3); c = SRS.grade(c, 2, "2027-01-05"); assert(c.s > 6);
assert.equal(SRS.grade(c, 0, "2027-02-01").due, "2027-02-01");
for (const [a, b] of [["Sat Sri Akal", "sat sri akaal"], ["main theek aa", "main theek aan"], ["nahi ji", "nahee ji"], ["kidan", "kiddaan?"], ["bara pala aa", "barha paala aa"], ["thak gai", "thakk gayi"], ["wadhiya", "vadheeya"], ["tusi theek o", "tuseen theek o?"], ["mainu pata nahi", "mainu pata nahi"]]) assert(SRS.close(a, b), a);
for (const [a, b] of [["naa", "haan"], ["", "do"], ["daada", "naana"], ["chaar", "chhe"], ["mera bhain", "meri bhain"], ["main thakk gaya aan", "main thakk gayi aan"]]) assert(!SRS.close(a, b), a);
assert.equal(SRS.streak(["2027-01-01", "2027-01-02", "2027-01-04"], "2027-01-04"), 3, "one rest day forgiven");
assert.equal(SRS.streak(["2027-01-01"], "2027-01-05"), 0);

const LANES = 4;
async function run(lane, browser) {
  const ctx = await browser.newContext({ ...devices["iPhone 13"] });
  const page = await ctx.newPage(), errors = [], types = new Set();
  page.on("pageerror", e => errors.push(e.message)); page.on("console", m => m.type() === "error" && errors.push(m.text()));
  await page.route("http://pa.test/", r => r.fulfill({ contentType: "text/html", body: fs.readFileSync(root + "/dist/punjabi.html") }));
  await page.goto("http://pa.test/");
  const shot = async n => { if (shots) await page.screenshot({ path: path.join(shots, (lane < LANES ? lane + "-" : "") + n + ".png") }); };
  const wide = async where => { const w = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert(w <= 0, "sideways scroll " + w + " on " + where); };
  await shot("home");

  // every clip the app can ask for exists
  const missing = await page.evaluate(() => { const need = [...PA.items.map(i => PA.names[i.g] || i.g), ...PA.units.flatMap(u => u.talk[0].map(l => l[1]))]; return need.filter(t => !AUDIO[t]); });
  assert.deepEqual(missing, []);
  // data: no duplicate meanings inside one kind (would make two right answers)
  const dup = await page.evaluate(() => { const s = {}, d = []; PA.items.forEach(i => { const k = i.kind + "|" + i.en; if (s[k]) d.push(k + " " + s[k] + " " + i.g); s[k] = i.g; }); return d; });
  assert.deepEqual(dup, []);

  const seenShot = {};
  async function play(wrongEvery, stopAt) {
    let n = 0;
    while (await page.isVisible("#session")) {
      if (stopAt && await page.evaluate(() => PA.run.i) >= stopAt) return n;
      if (await page.isVisible("#home")) { await wide("finish"); await shot("finish"); await page.click("#home"); return n; }
      if (await page.isVisible("#feedback")) { if (!seenShot["fb" + await page.getAttribute("#feedback", "class")]) { seenShot["fb" + await page.getAttribute("#feedback", "class")] = 1; await shot("feedback-" + await page.getAttribute("#feedback", "class")); } await page.click("#next"); continue; }
      const info = await page.evaluate(() => { const st = PA.run.steps[PA.run.i]; return { i: PA.run.i, type: st.type, g: st.it && st.it.g, r: st.it && st.it.r, items: st.items && st.items.map(x => x.g) }; });
      const t = info.type; types.add(t); n++; assert(n < 200, "session never ends");
      if (!seenShot[t]) { seenShot[t] = 1; await shot("ex-" + t); }
      await wide(t);
      const wrong = wrongEvery && n % wrongEvery === 0;
      if (t === "teach" || t === "vowel") await page.click("#ok");
      else if (["meanPick", "hearPick", "gurPick", "seeName", "namePick", "talk"].includes(t)) {
        const count = await page.locator(".choice").count(); assert(count >= 3, t + " has " + count + " choices for " + info.g);
        const texts = await page.locator(".choice").allInnerTexts(); assert.equal(new Set(texts).size, texts.length, "repeated choice " + texts);
        await page.click(`.choice[data-right="${wrong ? 0 : 1}"] >> nth=0`);
      } else if (t === "build") {
        const words = info.g.split(" "); for (const w of wrong ? words.slice(1).concat(words[0]) : words) await page.locator(`#bank .tile[data-w="${w}"]`).first().click();
        await page.click("#check");
      } else if (t === "type" || t === "dictate") { await page.fill("#in", wrong ? "zzz" : info.r); await page.press("#in", "Enter"); }
      else if (t === "speak") { await page.click("#show"); await page.click(wrong ? "#bad" : "#good"); }
      else if (t === "match") { for (const g of info.items) { await page.click(`#pa [data-k="${g}"]`); await page.click(`#pb [data-k="${g}"]`); } await page.waitForFunction(i => !PA.run || PA.run.i !== i, info.i); }
      else if (t === "trace") {
        const box = await page.locator("#pad").boundingBox();
        const pts = await page.evaluate(g => { const c = document.getElementById("pad"), k = document.createElement("canvas"); k.width = c.width; k.height = c.height; const x = k.getContext("2d"); x.font = Math.round(c.height * .72) + "px 'Noto Sans Gurmukhi','Gurmukhi MN',sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(g, c.width / 2, c.height / 2); const d = x.getImageData(0, 0, k.width, k.height).data, s = devicePixelRatio * 10, out = []; for (let py = 0, row = 0; py < k.height; py += s, row++) { const line = []; for (let px = 0; px < k.width; px += s) if (d[((py | 0) * k.width + (px | 0)) * 4 + 3] > 40) line.push([px / devicePixelRatio, py / devicePixelRatio]); out.push(...(row % 2 ? line.reverse() : line)); } return out; }, info.g);
        assert(pts.length > 8, "glyph did not draw: " + info.g);
        await page.mouse.move(box.x + pts[0][0], box.y + pts[0][1]); await page.mouse.down();
        for (const p of pts) await page.mouse.move(box.x + p[0], box.y + p[1]);
        await page.mouse.up(); await page.click("#ok");
        assert(await page.locator("#feedback.ok").count(), "a good trace was marked wrong: " + info.g);
      } else assert.fail("unknown step " + t);
    }
    return n;
  }

  if (lane === LANES) {
  await page.click('[data-jump="4"]'); await play(0);
  assert.equal(await page.evaluate(() => Object.keys(PA.state.done).join()), "4.0");
  assert(await page.isEnabled('.drop[data-u="4"][data-k="1"]')); assert((await page.innerText("#les")).includes("Numbers, lesson 2"));
  assert.equal(await page.evaluate(() => Object.values(PA.state.cards).filter(c => c.e < 2.2).length), 0, "being taught is not a mistake");
  await page.click('[data-tab="you"]'); await page.click("#reset"); await page.click("#reset"); }
  const lessons = await page.evaluate(() => PA.units.map(u => u.lessons.length));
  if (lane < LANES) {
    // each lane plays its own share of the units, so the whole course is covered
    let steps = 0, done = 0;
    for (let u = lane; u < lessons.length; u += LANES) for (let k = 0; k < lessons[u]; k++) {
      await page.evaluate(([u, k]) => { const b = document.querySelector(`.drop[data-u="${u}"][data-k="${k}"]`); b.disabled = false; b.click(); }, [u, k]);
      steps += await play(done % 3 === 0 ? 7 : 0); done++;
    }
    const st = await page.evaluate(() => ({ done: Object.keys(PA.state.done).length, cards: Object.keys(PA.state.cards) }));
    assert.equal(st.done, done); assert.deepEqual(errors, []);
    return { steps, done, cards: st.cards, types: [...types] };
  }
  await page.evaluate(() => { const t = "2020-01-01", s = PA.state; PA.items.forEach(i => s.cards[i.id] = { s: 1, e: 2.3, due: t, last: t, n: 1, l: 0 }); PA.units.forEach((u, i) => u.lessons.forEach((l, k) => s.done[i + "." + k] = t)); localStorage.setItem("punjabi-v1", JSON.stringify(s)); }); await page.reload();
  await shot("home-done");

  // a week later: reviews are due, mistakes practice, listening, talks
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem("punjabi-v1")); for (const k in s.cards) { s.cards[k].due = "2020-01-01"; s.cards[k].last = "2020-01-01"; s.cards[k].s = 1 + (k.length % 12); } localStorage.setItem("punjabi-v1", JSON.stringify(s)); });
  await page.reload();
  for (let r = 0; r < 6; r++) { await page.click("#rev"); await play(r % 2 ? 5 : 0); }
  await page.click('[data-tab="practise"]'); await shot("practise"); await wide("practise");
  for (const k of ["weak", "listen"]) if (await page.isEnabled(`[data-go="${k}"]`)) { await page.click(`[data-go="${k}"]`); await play(0); }
  await page.click('[data-talk="3"]'); await play(0);
  for (const tab of ["letters", "words", "you"]) { await page.click(`[data-tab="${tab}"]`); await shot(tab); await wide(tab); }
  await page.click('[data-tab="words"]'); await page.fill("#search", "nani"); assert(await page.locator("#list .item").count() > 0);
  await page.fill("#search", "<img src=x>"); assert.equal(await page.locator("#list img").count(), 0);
  // backup round trip, bad input, reset, light
  await page.click('[data-tab="you"]'); await page.click("#exp"); const backup = await page.inputValue("#box");
  await page.fill("#box", "not json"); await page.click("#imp"); assert(await page.isVisible("#toast"));
  await page.click("#reset"); await page.click("#reset"); assert.equal(await page.evaluate(() => Object.keys(PA.state.cards).length), 0);
  await page.click('[data-tab="you"]'); await page.click("#imp"); await page.fill("#box", backup); await page.click("#imp");
  assert(await page.evaluate(() => Object.keys(PA.state.cards).length) > 100);
  await page.click('[data-v="light"]'); await shot("light-you"); await page.click('[data-tab="learn"]'); await shot("light-home");
  // the page reloading in the middle of a lesson carries on from the same screen
  await page.click(".drop >> nth=0"); await play(0, 3);
  const at = await page.evaluate(() => [PA.run.i, PA.run.steps.length]); await page.reload();
  assert.deepEqual(await page.evaluate(() => [PA.run.i, PA.run.steps.length]), at); await play(0);
  // leaving half way, and a broken save, must not break the app
  await page.click(".drop >> nth=0"); await page.click("#quit"); assert(await page.isVisible("#main"));
  await page.evaluate(() => localStorage.setItem("punjabi-v1", "{bad")); await page.reload(); assert(await page.isVisible("#les"));
  assert.deepEqual(errors, []);
  return { steps: 0, done: 0, cards: [], types: [...types], total: await page.evaluate(() => [PA.items.length, PA.units.reduce((a, u) => a + u.lessons.length, 0)]) };
}
// two devices sharing one saved copy
async function syncTest(browser) {
  let cloud = null; const pages = [];
  for (let i = 0; i < 2; i++) {
    const p = await (await browser.newContext({ ...devices["iPhone 13"] })).newPage();
    await p.exposeFunction("cloudGet", () => cloud); await p.exposeFunction("cloudSet", v => { cloud = v; });
    await p.addInitScript(() => { window.claude = { use: async n => n === "user" ? { id: async () => "me" } : { doc: path => ({ get: async () => { const v = await cloudGet(); return { exists: !!v, data: () => v, metadata: { fromCache: false } }; }, set: v => cloudSet(v) }) } }; });
    await p.route("http://pa.test/", r => r.fulfill({ contentType: "text/html", body: fs.readFileSync(root + "/dist/punjabi.html") }));
    await p.goto("http://pa.test/"); pages.push(p);
  }
  const [a, b] = pages, kick = p => p.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await a.click("#les"); await a.click("#ok"); await a.click("#ok").catch(() => {}); await a.click("#quit"); await a.waitForTimeout(2000);
  await kick(b); await b.waitForFunction(() => Object.keys(PA.state.cards).length > 0);
  await b.waitForSelector("#rev");
  await b.click('[data-tab="you"]'); await b.click("#reset"); await b.click("#reset"); await b.waitForTimeout(2000);
  await kick(a); await a.waitForFunction(() => Object.keys(PA.state.cards).length === 0);
}
{ const x = { cards: { q: { s: 1, last: "2027-01-01", n: 1 } }, days: ["2027-01-01"], done: { "0.0": 1 }, set: {}, mod: 1 }, y = { cards: { q: { s: 3, last: "2027-01-02", n: 2 } }, days: ["2027-01-02"], done: { "0.1": 1 }, set: {}, mod: 2 }, m = SRS.merge(x, y); assert.equal(m.cards.q.s, 3); assert.equal(m.days.length, 2); assert.equal(Object.keys(m.done).length, 2); assert.equal(Object.keys(SRS.merge(x, { ...fresh0(), epoch: 1 }).cards).length, 0); function fresh0() { return { cards: {}, days: [], done: {}, set: {} }; } }
(async () => {
  const browser = await chromium.launch(); await syncTest(browser); const out = await Promise.all([0, 1, 2, 3, 4].map(l => run(l, browser)));
  const sum = k => out.reduce((a, o) => a + o[k], 0), [items, lessons] = out[LANES].total;
  assert.equal(sum("done"), lessons); assert.equal(new Set(out.flatMap(o => o.cards)).size, items, "every item taught");
  console.log("lessons", sum("done"), "screens", sum("steps"), "items", items, "types", [...new Set(out.flatMap(o => o.types))].join(" "));
  await browser.close(); console.log("ALL PASSED");
})().catch(e => { console.error(e.message); process.exit(1); });
