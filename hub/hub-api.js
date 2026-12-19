// Wall hub data link. READ ONLY: only ever sends Notion queries (POST .../query) and GETs.
// Never touches the shared calendar or the flat page: they are not in SOURCES.
// Last-good cache per source: if Notion fails, the last data is served with stale:true and the error.
// Stale also turns true when the data is older than 30 min.
// Env: NOTION_KEY, APP_PASSCODE (header x-passcode), HUB_CACHE_DIR (optional, keeps cache over restarts).
const fs = require("fs"), os = require("os"), path = require("path");
const NOTION = "https://api.notion.com/v1/", VERSION = "2022-06-28";
const STALE_MS = 30 * 60 * 1000, FRESH_MS = 60 * 1000;
// db ids, optional date property + window in days (from, to) around today, page cap
const SOURCES = {
  planner:   { db: "3edaedaf73e8805fa3fdc13490d0a9ce", date: "Date", win: [-7, 30] },
  timetable: { db: "4dfaedaf73e883878ced81f71f607fa6" },
  todo:      { db: "3dcaedaf73e880faa171d9e2c86c3cff", date: "the date", win: [-30, 60] },
  habits:    { db: "236aedaf73e8820597e501c00c659bb1", date: "the date", win: [-2, 0] },
  diary:     { db: "3e0aedaf73e880648824c1b2ebbbdb87", date: "the date", win: [-14, 0] },
  reading:   { db: "41baedaf73e880af810fdbb202f478b0" },
  finance:   { db: "412aedaf73e88092b461f1e3ab068d1a", date: "date", win: [-62, 0] },
  steps:     { db: "439aedaf73e881d2b998e51bf359d0e1", date: "date", win: [-14, 0] },
  replies:   { db: "439aedaf73e881029d2efad43b9bcb80", date: "received", win: [-30, 0] },
  cards:     { db: "439aedaf73e8819d8dfbebb2f824518a" },
  exams:     { db: "43baedaf73e88143a1fcc3f9fbeb5edc" },
  water:     { db: "43baedaf73e881afbbd6e5093feef0b5" },
  energy:    { db: "43baedaf73e881fd8111c310f64141d4" },
  sleep:     { db: "43baedaf73e88105bf4decf930de528b" },
  puzzles:   { db: "43baedaf73e881fc88f4f34de4e3a5f7" },
  changelog: { db: "43baedaf73e881578ed0d0dc4b0b2541" },
  watch:     { db: "43baedaf73e88198966ceddeb97e93de" },
  feedback:  { db: "43baedaf73e88174aeafc905bb94150e" }
};
const mem = {}; // name -> { at, data }
const dir = process.env.HUB_CACHE_DIR || path.join(os.tmpdir(), "hub-cache");
const file = (n) => path.join(dir, n + ".json");
function load(n) {
  if (mem[n]) return mem[n];
  try { return (mem[n] = JSON.parse(fs.readFileSync(file(n), "utf8"))); } catch { return null; }
}
function save(n, v) {
  mem[n] = v;
  try { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(file(n), JSON.stringify(v)); } catch {}
}
const txt = (a) => (a || []).map((t) => t.plain_text).join("");
function val(p) {
  switch (p.type) {
    case "title": case "rich_text": return txt(p[p.type]);
    case "number": case "checkbox": case "url": case "email": case "phone_number": return p[p.type];
    case "select": case "status": return p[p.type] && p[p.type].name;
    case "multi_select": return p.multi_select.map((x) => x.name);
    case "date": return p.date && { start: p.date.start, end: p.date.end };
    case "files": return p.files.map((f) => ({ name: f.name, url: (f.file || f.external || {}).url }));
    case "relation": return p.relation.map((r) => r.id);
    case "formula": return val(Object.assign({ type: p.formula.type }, { [p.formula.type]: p.formula[p.formula.type] }));
    case "created_time": case "last_edited_time": return p[p.type];
    default: return undefined;
  }
}
const flat = (pg) => {
  const o = { id: pg.id };
  for (const k in pg.properties) { const v = val(pg.properties[k]); if (v !== undefined) o[k] = v; }
  return o;
};
const day = (off) => new Date(Date.now() + off * 864e5).toISOString().slice(0, 10);
async function query(s) {
  const body = { page_size: 100 };
  if (s.date) body.filter = { and: [
    { property: s.date, date: { on_or_after: day(s.win[0]) } },
    { property: s.date, date: { on_or_before: day(s.win[1]) } }] };
  let out = [], cur = null, n = 0;
  do {
    if (cur) body.start_cursor = cur;
    const r = await fetch(`${NOTION}databases/${s.db}/query`, { method: "POST", headers: { Authorization: `Bearer ${process.env.NOTION_KEY}`, "Notion-Version": VERSION, "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.message || "Notion " + r.status);
    out = out.concat(j.results.map(flat)); cur = j.has_more ? j.next_cursor : null;
  } while (cur && ++n < 5);
  return out;
}
async function get(name, force) {
  const c = load(name), now = Date.now();
  if (c && !force && now - c.at < FRESH_MS) return pack(c, null);
  try { const c2 = { at: now, rows: await query(SOURCES[name]) }; save(name, c2); return pack(c2, null); }
  catch (e) { return c ? pack(c, e.message) : { rows: [], at: null, stale: true, error: e.message }; }
}
const pack = (c, error) => ({ rows: c.rows, at: new Date(c.at).toISOString(), stale: Date.now() - c.at > STALE_MS, ...(error ? { error } : {}) });

// Vercel-style handler: GET /api/hub?sets=planner,habits[&fresh=1]  (no sets = list names)
module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") return res.status(405).json({ error: "read only" });
  if (!process.env.APP_PASSCODE || req.headers["x-passcode"] !== process.env.APP_PASSCODE) return res.status(401).json({ error: "passcode" });
  const q = req.query || Object.fromEntries(new URL(req.url, "http://x").searchParams);
  if (!q.sets) return res.status(200).json({ sources: Object.keys(SOURCES) });
  const names = String(q.sets).split(",").filter(Boolean);
  const bad = names.find((n) => !SOURCES[n]);
  if (bad) return res.status(400).json({ error: "unknown source " + bad });
  const got = await Promise.all(names.map((n) => get(n, q.fresh === "1")));
  const data = {}; names.forEach((n, i) => (data[n] = got[i]));
  res.status(200).json({ now: new Date().toISOString(), stale: got.some((g) => g.stale), data });
};
module.exports.SOURCES = SOURCES;
module.exports.get = get;
module.exports.get_many = async (names) => { const g = await Promise.all(names.map((n) => get(n))), o = { stale: g.some((x) => x.stale) }; names.forEach((n, i) => (o[n] = g[i])); return o; };
