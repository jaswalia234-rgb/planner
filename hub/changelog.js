// Change log with Keep and Undo. Notion "change log" DB: Change, When, Status (New/Kept/Undone), Said, Area, Undo data.
// The ONLY write before Keep is the log row itself. Keep applies the action; Undo reverses it from the saved old values.
// Writes allowed to planner, todo, habits only (never the flat page or shared calendar: not in WRITABLE).
// Env: NOTION_KEY, NOTION_BASE (tests point it at a fake Notion).
const LOG = "43baedaf73e881578ed0d0dc4b0b2541";
const WRITABLE = { planner: "3edaedaf73e8805fa3fdc13490d0a9ce", todo: "3dcaedaf73e880faa171d9e2c86c3cff", habits: "236aedaf73e8820597e501c00c659bb1" };
const AREA = { planner: "Planner", todo: "To-dos", habits: "Habits" };
const base = () => process.env.NOTION_BASE || "https://api.notion.com/v1/";
async function n(method, path, body) {
  const r = await fetch(base() + path, { method, headers: { ...(process.env.NOTION_KEY ? { Authorization: `Bearer ${process.env.NOTION_KEY}` } : {}), "Notion-Version": "2022-06-28", "Content-Type": "application/json" }, body: body && JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.message || "Notion " + r.status);
  return j;
}
const rt = (s) => { s = String(s || ""); const o = []; for (let i = 0; i < s.length; i += 2000) o.push({ text: { content: s.slice(i, i + 2000) } }); return o; };
const txt = (a) => (a || []).map((t) => t.plain_text).join("");
const row = (p) => ({ id: p.id, change: txt(p.properties.Change.title), when: p.properties.When.date && p.properties.When.date.start, status: p.properties.Status.select && p.properties.Status.select.name, said: txt(p.properties.Said.rich_text), area: p.properties.Area.select && p.properties.Area.select.name, action: txt(p.properties["Undo data"].rich_text) ? JSON.parse(txt(p.properties["Undo data"].rich_text)) : null });
const setStatus = (id, status, undo) => n("PATCH", "pages/" + id, { properties: { Status: { select: { name: status } }, ...(undo ? { "Undo data": { rich_text: rt(JSON.stringify(undo)) } } : {}) } });
const get = async (id) => row(await n("GET", "pages/" + id));

// proposal: {text, said?, action?} action: {op:"create", source, properties} | {op:"update", source, page, properties}
async function log(p) {
  const a = p.action;
  if (a && !WRITABLE[a.source]) throw new Error("not writable: " + a.source);
  const pg = await n("POST", "pages", { parent: { database_id: LOG }, properties: {
    Change: { title: rt(p.text).slice(0, 1) }, When: { date: { start: new Date().toISOString() } }, Status: { select: { name: "New" } },
    Said: { rich_text: rt(p.said) }, Area: { select: { name: (a && AREA[a.source]) || "Other" } },
    "Undo data": { rich_text: rt(JSON.stringify({ action: a || null })) } } });
  return { id: pg.id, text: p.text, status: "New" };
}
async function list() {
  const j = await n("POST", `databases/${LOG}/query`, { page_size: 50, sorts: [{ property: "When", direction: "descending" }] });
  return j.results.map(row).map(({ action, ...r }) => r);
}
async function keep(id) {
  const r = await get(id);
  if (r.status !== "New") throw new Error("already " + r.status);
  const a = r.action && r.action.action, undo = { action: a || null };
  if (a) {
    if (!WRITABLE[a.source]) throw new Error("not writable: " + a.source);
    if (a.op === "create") undo.created = (await n("POST", "pages", { parent: { database_id: WRITABLE[a.source] }, properties: a.properties })).id;
    else if (a.op === "update") {
      const old = (await n("GET", "pages/" + a.page)).properties; undo.old = {};
      for (const k in a.properties) undo.old[k] = old[k] && Object.fromEntries(Object.entries(old[k]).filter(([x]) => x !== "id"));
      await n("PATCH", "pages/" + a.page, { properties: a.properties });
    } else throw new Error("unknown op");
  }
  await setStatus(id, "Kept", undo);
  return { id, status: "Kept" };
}
async function undo(id) {
  const r = await get(id);
  if (r.status !== "Kept") throw new Error("not kept");
  const u = r.action, a = u.action;
  if (u.created) await n("PATCH", "pages/" + u.created, { archived: true });
  else if (u.old) await n("PATCH", "pages/" + a.page, { properties: u.old });
  await setStatus(id, "Undone");
  return { id, status: "Undone" };
}
// POST /api/changes {op:"keep"|"undo", id} ; GET lists.
async function handler(req, res) {
  if (!process.env.APP_PASSCODE || req.headers["x-passcode"] !== process.env.APP_PASSCODE) return res.status(401).json({ error: "passcode" });
  try {
    if (req.method === "GET") return res.status(200).json({ changes: await list() });
    let b = ""; for await (const c of req) b += c;
    const j = JSON.parse(b || "{}");
    const f = { keep, undo }[j.op];
    if (!f || !j.id) return res.status(400).json({ error: "op,id" });
    res.status(200).json(await f(j.id));
  } catch (e) { res.status(500).json({ error: e.message }); }
}
module.exports = { log, list, keep, undo, handler };
