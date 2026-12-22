// Planner API — the only thing that talks to Notion.
// Your Notion key and passcode live in Vercel's environment variables (never in this file):
//   NOTION_KEY   = your Notion integration secret
//   APP_PASSCODE = any word/number you choose — the app asks for it once per device
const NOTION = "https://api.notion.com/v1/";
const VERSION = "2022-06-28";
const DB = {
  planner: "3edaedaf73e8805fa3fdc13490d0a9ce",
  todo: "3dcaedaf73e880faa171d9e2c86c3cff",
  timetable: "4dfaedaf73e883878ced81f71f607fa6",
  shared: "3e6aedaf73e880648b85dfed8c75a3b1",
  habits: "236aedaf73e8820597e501c00c659bb1",
  lectures: "3e8aedaf73e880a7956bf4442730576e",
  replies: "439aedaf73e881029d2efad43b9bcb80",
  sorted: "439aedaf73e8816391c7ca6ea42935c2",
  diary: "3e0aedaf73e880648824c1b2ebbbdb87",
  recipes: "411aedaf73e880d79001dc00e56e03c4",
  finance: "412aedaf73e88092b461f1e3ab068d1a",
  reading: "41baedaf73e880af810fdbb202f478b0",
  steps: "439aedaf73e881d2b998e51bf359d0e1",
  cards: "439aedaf73e8819d8dfbebb2f824518a"
};
const P = { title: "Name", date: "Date", preset: "preset", icon: "icon", colour: "colour", source: "source", where: "where" };
const T = { title: "task", date: "the date", done: "done", urgency: "urgency", category: "category" };
const H = { date: "the date", status: "status" };
const SETTINGS_TITLE = "planner settings";

// ---------- notion ----------
const wait = (ms) => new Promise(r => setTimeout(r, ms));
async function notion(path, method = "GET", body) {
  for (let i = 0; i < 4; i++) {
    const res = await fetch(NOTION + path, {
      method,
      headers: { "Authorization": `Bearer ${process.env.NOTION_KEY}`, "Notion-Version": VERSION, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined
    });
    if (res.status === 429 || res.status >= 500) { await wait(600 * (i + 1)); continue; }
    const j = await res.json().catch(() => ({}));
    if (!res.ok) { const e = new Error(j.message || `Notion ${res.status}`); e.code = j.code; e.status = res.status; throw e; }
    return j;
  }
  throw new Error("Notion is busy — try again in a moment");
}
async function queryAll(db, body = {}, maxPages = 10) {
  let out = [], cursor = null, n = 0;
  do {
    const b = Object.assign({}, body, { page_size: 100 });
    if (cursor) b.start_cursor = cursor;
    const r = await notion(`databases/${db}/query`, "POST", b);
    out = out.concat(r.results || []);
    cursor = r.has_more ? r.next_cursor : null;
  } while (cursor && ++n < maxPages);
  return out;
}
const stepText = (text, todo) => todo ? [{ type: "mention", mention: { page: { id: todo } } }] : rt(text);
const rt = (s) => {
  s = String(s || ""); const parts = [];
  for (let i = 0; i < s.length && parts.length < 100; i += 1900) parts.push({ type: "text", text: { content: s.slice(i, i + 1900) } });
  return parts.length ? parts : [{ type: "text", text: { content: "" } }];
};
const plain = (a) => (a || []).map(t => t.plain_text || (t.text && t.text.content) || "").join("");
function txt(p) {
  if (!p) return "";
  switch (p.type) {
    case "title": return plain(p.title);
    case "rich_text": return plain(p.rich_text);
    case "select": return (p.select && p.select.name) || "";
    case "status": return (p.status && p.status.name) || "";
    case "multi_select": return (p.multi_select || []).map(s => s.name).join(", ");
    case "date": return (p.date && p.date.start) || "";
    case "formula": { const f = p.formula || {}; return f.type === "string" ? f.string || "" : f.type === "date" ? (f.date && f.date.start) || "" : ""; }
    default: return "";
  }
}
const firstTitle = (pr) => { for (const k in pr) if (pr[k] && pr[k].type === "title") return txt(pr[k]); return ""; };
const dateOf = (p) => p && p.type === "date" && p.date && p.date.start ? { start: p.date.start, end: p.date.end || null }
  : p && p.type === "formula" && p.formula && p.formula.type === "date" && p.formula.date ? { start: p.formula.date.start, end: p.formula.date.end || null } : null;
const dayPart = (s) => String(s || "").slice(0, 10);

// small in-memory caches (live while the function stays warm)
const MEM = globalThis.__plannerMem || (globalThis.__plannerMem = { children: {}, timetable: null, settingsId: null, creating: {} });

// ---------- reading ----------
function blockOf(p) {
  const pr = p.properties || {}, d = dateOf(pr[P.date]);
  if (!d) return null;
  return { id: p.id, edited: p.last_edited_time, title: (firstTitle(pr) || "block").trim(), start: d.start, end: d.end,
    presetName: txt(pr[P.preset]), icon: txt(pr[P.icon]), colour: txt(pr[P.colour]), source: txt(pr[P.source]), where: txt(pr[P.where]) };
}
async function checklist(id, edited) {
  const hit = MEM.children[id];
  if (hit && hit.edited === edited) return hit.items;
  const r = await notion(`blocks/${id}/children?page_size=100`);
  const items = (r.results || []).filter(x => x.type === "to_do").map(x => {
    const men = (x.to_do.rich_text || []).find(t => t.type === "mention" && t.mention && t.mention.page);
    return { id: x.id, text: plain(x.to_do.rich_text), checked: !!x.to_do.checked, todo: men ? men.mention.page.id : null };
  });
  MEM.children[id] = { edited, items };
  return items;
}
function eventTimes(pr) {
  const st = txt(pr["start time"]);
  if (st) return { start: st, end: txt(pr["end time"]) || null };
  return dateOf(pr["date"]) || dateOf(pr["Date"]) || dateOf(pr["the date"]);
}
const courseFromTitle = (n) => { const m = (n || "").trim().match(/^([A-Z]{2,4}\d[A-Z0-9]{1,3})(?=[\s.]|$)/i); return m ? m[1].toUpperCase() : ""; };
const isDeadline = (n) => /\bis due\b|\bdue\b|submission|deadline/i.test(n || "");
const shortDeadline = (n) => `${(n || "").replace(/\s*submission(\s+portal)?/i, "").replace(/\s+is\s+due\s*$/i, "").trim().toLowerCase()} due`;
async function timetable() {
  if (MEM.timetable && Date.now() - MEM.timetable.at < 5 * 60000) return MEM.timetable.rows;
  const pages = await queryAll(DB.timetable, {}, 10);
  const rows = pages.map(p => {
    const pr = p.properties || {}, t = eventTimes(pr);
    if (!t) return null;
    const name = txt(pr.name) || firstTitle(pr) || "class";
    let course = txt(pr.course).trim(); if (!course || course.toLowerCase() === "general") course = courseFromTitle(name);
    const dl = isDeadline(name);
    const type = dl ? "deadline" : txt(pr.type).toLowerCase().trim();
    return { id: p.id, title: dl ? shortDeadline(name) : (course || name), type, location: txt(pr.location).trim(), start: t.start, end: t.end, deadline: dl, lecture: type.includes("lecture") };
  }).filter(Boolean);
  MEM.timetable = { at: Date.now(), rows };
  return rows;
}
async function shared(from, to) {
  const pages = await queryAll(DB.shared, { filter: { and: [
    { property: "start time", date: { on_or_after: from } }, { property: "start time", date: { on_or_before: to } },
    { or: [{ property: "person", select: { equals: "jasmine" } }, { property: "person", select: { equals: "both" } }] }
  ] } }, 3);
  return pages.map(p => {
    const pr = p.properties || {}, s = pr["start time"] && pr["start time"].date ? pr["start time"].date.start : "";
    if (!s) return null;
    const e = (pr["end time"] && pr["end time"].date && pr["end time"].date.start) || (pr["start time"].date.end) || null;
    return { id: p.id, title: (txt(pr.Name) || firstTitle(pr) || "event").trim(), location: txt(pr.location).trim(), start: s, end: e };
  }).filter(Boolean);
}
async function timedTodos(from, to) {
  const pages = await queryAll(DB.todo, { filter: { and: [{ property: T.date, date: { on_or_after: from } }, { property: T.date, date: { on_or_before: to } }, { property: T.category, select: { does_not_equal: "to buy" } }] } }, 3);
  return pages.map(p => {
    const pr = p.properties || {}, d = dateOf(pr[T.date]);
    if (!d || d.start.length <= 10) return null;
    return { id: p.id, title: (txt(pr[T.title]) || firstTitle(pr) || "task").trim(), start: d.start, end: d.end, done: !!(pr[T.done] && pr[T.done].checkbox) };
  }).filter(Boolean);
}
async function openTodos(todayKey) {
  const pages = await queryAll(DB.todo, { filter: { and: [{ property: T.date, date: { on_or_before: todayKey } }, { property: T.done, checkbox: { equals: false } }, { property: T.category, select: { does_not_equal: "to buy" } }] } }, 3);
  return pages.map(p => {
    const pr = p.properties || {}, d = dateOf(pr[T.date]);
    return { id: p.id, title: (txt(pr[T.title]) || firstTitle(pr) || "task").trim(), urgency: txt(pr[T.urgency]), dateKey: d ? dayPart(d.start) : "", timed: !!(d && d.start.length > 10) };
  });
}

// ---------- settings (presets, templates…) so every device matches ----------
// v2: kept as an undated row called "planner settings" INSIDE the planner database.
// That always works, wherever the database lives in Notion, and needs no search.
// (It never shows on the calendar because it has no date.)
async function settingsPage(create) {
  if (MEM.settingsId) return MEM.settingsId;
  // 1) the row inside the planner database
  const q = await notion(`databases/${DB.planner}/query`, "POST", { filter: { property: P.title, title: { equals: SETTINGS_TITLE } }, page_size: 5 });
  const row = (q.results || []).find(p => !p.archived);
  if (row) return (MEM.settingsId = row.id);
  // 2) an older separate page called "planner settings", if there is one
  const r = await notion("search", "POST", { query: SETTINGS_TITLE, filter: { property: "object", value: "page" }, page_size: 20 }).catch(() => ({ results: [] }));
  const hit = (r.results || []).find(p => !p.archived && firstTitle(p.properties || {}).trim().toLowerCase() === SETTINGS_TITLE);
  if (hit) return (MEM.settingsId = hit.id);
  if (!create) return null;
  // 3) make the row
  const page = await notion("pages", "POST", {
    parent: { database_id: DB.planner }, icon: { type: "emoji", emoji: "⚙️" },
    properties: { [P.title]: { title: rt(SETTINGS_TITLE) } },
    children: [
      { object: "block", type: "paragraph", paragraph: { rich_text: rt("Your planner app keeps its presets and templates here. Leave this page alone 🤍") } },
      { object: "block", type: "code", code: { language: "json", rich_text: rt("{}") } }
    ]
  });
  return (MEM.settingsId = page.id);
}
async function readSettings() {
  const id = await settingsPage(false);
  if (!id) return null;
  const r = await notion(`blocks/${id}/children?page_size=50`);
  const code = (r.results || []).find(b => b.type === "code");
  if (!code) return null;
  try { return JSON.parse(plain(code.code.rich_text) || "null"); } catch (e) { return null; }
}
async function writeSettings(s) {
  const id = await settingsPage(true);
  const r = await notion(`blocks/${id}/children?page_size=50`);
  const code = (r.results || []).find(b => b.type === "code");
  const body = { code: { language: "json", rich_text: rt(JSON.stringify(s)) } };
  if (code) await notion(`blocks/${code.id}`, "PATCH", body);
  else await notion(`blocks/${id}/children`, "PATCH", { children: [{ object: "block", type: "code", code: body.code }] });
}

// ---------- planner columns ----------
let colsOk = false;
async function ensureColumns() {
  if (colsOk) return;
  const db = await notion(`databases/${DB.planner}`);
  const have = db.properties || {}, add = {};
  if (!have[P.preset]) add[P.preset] = { select: {} };
  if (!have[P.icon]) add[P.icon] = { rich_text: {} };
  if (!have[P.colour]) add[P.colour] = { select: {} };
  if (!have[P.source]) add[P.source] = { rich_text: {} };
  if (!have[P.where]) add[P.where] = { rich_text: {} };
  if (Object.keys(add).length) await notion(`databases/${DB.planner}`, "PATCH", { properties: add });
  colsOk = true;
}
function blockProps(b) {
  const pr = {};
  if (b.title !== undefined) pr[P.title] = { title: rt(b.title) };
  if (b.start) pr[P.date] = { date: { start: b.start, end: b.end || null } };
  if (b.presetName !== undefined) pr[P.preset] = b.presetName ? { select: { name: String(b.presetName).replace(/,/g, " ").slice(0, 100) } } : { select: null };
  if (b.icon) pr[P.icon] = { rich_text: rt(b.icon) };
  if (b.colour) pr[P.colour] = { select: { name: b.colour } };
  if (b.source !== undefined) pr[P.source] = { rich_text: rt(b.source) };
  if (b.where !== undefined) pr[P.where] = { rich_text: rt(b.where) };
  return pr;
}
async function createBlock(b) {
  await ensureColumns();
  const children = (b.checklist || []).map(t => ({ object: "block", type: "to_do", to_do: { rich_text: rt(t), checked: false } }));
  const page = await notion("pages", "POST", { parent: { database_id: DB.planner }, properties: blockProps(b), children });
  let itemIds = [];
  if (children.length) {
    const r = await notion(`blocks/${page.id}/children?page_size=100`);
    itemIds = (r.results || []).filter(x => x.type === "to_do").map(x => x.id);
  }
  return { id: page.id, itemIds };
}

// ---------- classes → planner copies ----------
// Every class/lecture in the days being shown gets its own planner block (source "tt:<id>|<start>|<end>").
// You can move, rename or remove the copy: your uni timetable never changes.
// Removed ones are remembered (planner settings → removedClasses) so they don't come back.
const sameTime = (a, b) => (!a && !b) || (a && b && Date.parse(a) === Date.parse(b));
async function syncClasses(a, blocks, tt, settings) {
  const removed = new Set(a.removed || (settings && settings.removedClasses) || []);
  const rows = tt.filter(c => !c.deadline && String(c.start).length > 10 && dayPart(c.start) >= a.dayFrom && dayPart(c.start) <= a.dayTo);
  const copies = {};
  blocks.forEach(b => { const m = /^tt:([^|]+)/.exec(b.source || ""); if (m) (copies[m[1]] = copies[m[1]] || []).push(b); });
  // tidy any accidental doubles
  for (const id in copies) if (copies[id].length > 1) {
    const extra = copies[id].slice(1);
    copies[id] = copies[id].slice(0, 1);
    for (const b of extra) { await notion(`pages/${b.id}`, "PATCH", { archived: true }).catch(() => {}); const i = blocks.indexOf(b); if (i >= 0) blocks.splice(i, 1); }
  }
  for (const c of rows) {
    if (removed.has(c.id)) continue;
    const end = c.end || new Date(Date.parse(c.start) + 3600000).toISOString();
    const where = [c.type, c.location].filter(Boolean).join(" · ");
    const source = `tt:${c.id}|${c.start}|${end}`;
    const cp = (copies[c.id] || [])[0];
    if (!cp) {
      if (MEM.creating[c.id] && Date.now() - MEM.creating[c.id] < 30000) continue;
      MEM.creating[c.id] = Date.now();
      const title = `${c.title}${c.type && !c.title.toLowerCase().includes(c.type) ? " " + c.type : ""}`;
      const made = await createBlock({ title, start: c.start, end, icon: "graduation-cap", colour: "mauve", source, where }).catch(() => null);
      if (made) blocks.push({ id: made.id, edited: "", title, start: c.start, end, presetName: "", icon: "graduation-cap", colour: "mauve", source, where, checklist: [] });
      continue;
    }
    // the timetable changed and you haven't moved the copy yourself → follow the timetable
    const [, s0, e0] = String(cp.source).split("|");
    const untouched = sameTime(cp.start, s0) && sameTime(cp.end, e0);
    if (untouched && (!sameTime(c.start, s0) || !sameTime(end, e0) || cp.where !== where)) {
      await notion(`pages/${cp.id}`, "PATCH", { properties: blockProps({ start: c.start, end, source, where }) }).catch(() => {});
      Object.assign(cp, { start: c.start, end, source, where });
    }
  }
}

// ---------- habit link ----------
const ALIASES = [
  [/^(meds?|medication|medicine|pills?|tablets?)$/, "medicine"], [/teeth/, "brush teeth"], [/retainers?/, "wear retainers to sleep"],
  [/^breakfast$|eat breakfast/, "eat breakfast"], [/^lunch$|eat lunch/, "eat lunch"], [/^dinner$|eat dinner/, "eat dinner"],
  [/water/, "drink bottle of water"], [/diary|journal/, "write in diary"], [/make (the )?bed/, "make bed"], [/^shower$|have a shower|take a shower/, "shower"],
  [/laundry/, "laundry"], [/tidy|clean (my )?room/, "keep room clean"], [/sunday reset/, "sunday reset"], [/^study$/, "study"]
];
async function habitLink(text, dateKey, which) {
  const t = String(text || "").toLowerCase().trim();
  let target = null;
  for (const [re, name] of ALIASES) if (re.test(t)) { target = name; break; }
  const pages = await queryAll(DB.habits, { filter: { property: H.date, date: { equals: dateKey } } }, 2);
  const rows = pages.map(p => ({ id: p.id, title: firstTitle(p.properties || {}).trim(), prop: (p.properties || {})[H.status] })).filter(r => r.title);
  let row = null;
  if (target === "brush teeth") row = rows.find(r => /brush teeth/i.test(r.title) && r.title.toLowerCase().includes(which || "morning"));
  else if (target) row = rows.find(r => r.title.toLowerCase() === target) || rows.find(r => r.title.toLowerCase().includes(target));
  else row = rows.find(r => { const h = r.title.toLowerCase(); return h.length >= 4 && (h === t || (t.length >= 5 && h.includes(t))); });
  if (!row) return null;
  const type = row.prop ? row.prop.type : "select";
  if (txt(row.prop).toLowerCase() === "done") return null;
  const val = type === "status" ? { status: { name: "done" } } : type === "checkbox" ? { checkbox: true } : { select: { name: "done" } };
  await notion(`pages/${row.id}`, "PATCH", { properties: { [H.status]: val } });
  return row.title;
}

// ---------- ops ----------
const OPS = {
  async load(a) {
    const [pages, tt, sh, timed, open, settings] = await Promise.all([
      queryAll(DB.planner, { filter: { and: [{ property: P.date, date: { on_or_after: a.from } }, { property: P.date, date: { on_or_before: a.to } }] } }, 5),
      timetable().catch(() => []),
      shared(a.dayFrom, a.dayTo).catch(() => []),
      timedTodos(a.dayFrom, a.dayTo).catch(() => []),
      a.withOpen ? openTodos(a.todayKey).catch(() => []) : Promise.resolve([]),
      a.withSettings ? readSettings().catch(() => null) : Promise.resolve(undefined)
    ]);
    const blocks = pages.map(blockOf).filter(Boolean);
    await ensureColumns().catch(() => {});
    // which copies you've removed: sent by the app, or read from your planner settings
    const st = settings || (a.removed ? null : await readSettings().catch(() => null));
    await syncClasses(a, blocks, tt, st).catch(() => {});
    // checklists for blocks around the day being shown
    if (!a.noChecklists) await Promise.all(blocks.filter(b => dayPart(b.start) >= a.dayFrom && dayPart(b.start) <= a.dayTo || (b.end && dayPart(b.end) >= a.dayFrom && dayPart(b.start) <= a.dayTo))
      .map(async b => { b.checklist = await checklist(b.id, b.edited).catch(() => []); }));
    // timed classes are now planner blocks; only deadlines and all-day entries come through here
    const classes = tt.filter(c => dayPart(c.start) >= a.dayFrom && dayPart(c.start) <= a.dayTo && (c.deadline || String(c.start).length <= 10));
    return { blocks, classes, shared: sh, timed, open, settings };
  },
  async createBlock(a) { return createBlock(a.block); },
  async createMany(a) { const out = []; for (const b of a.blocks || []) out.push(await createBlock(b)); return { ids: out.map(o => o.id) }; },
  async updateBlock(a) { await notion(`pages/${a.id}`, "PATCH", { properties: blockProps(a.block) }); return {}; },
  async archive(a) { await notion(`pages/${a.id}`, "PATCH", { archived: true }); delete MEM.children[a.id]; return {}; },
  // shared calendar events: moving/renaming in the planner changes the shared calendar too
  async eventUpdate(a) {
    const pr = {};
    if (a.title) pr.Name = { title: rt(a.title) };
    if (a.start) { pr["start time"] = { date: { start: a.start } }; if (a.end) pr["end time"] = { date: { start: a.end } }; }
    if (Object.keys(pr).length) await notion(`pages/${a.id}`, "PATCH", { properties: pr });
    return {};
  },
  async todoDate(a) { await notion(`pages/${a.id}`, "PATCH", { properties: { [T.date]: { date: { start: a.start, end: a.end || null } } } }); return {}; },
  async todoTitle(a) { await notion(`pages/${a.id}`, "PATCH", { properties: { [T.title]: { title: rt(a.title) } } }); return {}; },
  async todoDone(a) {
    await notion(`pages/${a.id}`, "PATCH", { properties: { [T.done]: { checkbox: true } } });
    const habit = a.dateKey ? await habitLink(a.title, a.dateKey, a.which).catch(() => null) : null;
    return { habit };
  },
  async shopList() {
    const pages = await queryAll(DB.todo, { filter: { and: [{ property: T.category, select: { equals: "to buy" } }, { property: T.done, checkbox: { equals: false } }] } }, 3);
    return { items: pages.map(p => ({ id: p.id, title: (firstTitle(p.properties || {}) || "item").trim() })) };
  },
  async shopAdd(a) { const r = await notion("pages", "POST", { parent: { database_id: DB.todo }, properties: { [T.title]: { title: rt(a.title) }, [T.category]: { select: { name: "to buy" } }, [T.done]: { checkbox: false } } }); return { id: r.id }; },
  async todoNew(a) { await notion("pages", "POST", { parent: { database_id: DB.todo }, properties: { [T.title]: { title: rt(a.title) }, [T.date]: { date: { start: a.date } }, [T.done]: { checkbox: false } } }); return {}; },
  async check(a) {
    await notion(`blocks/${a.id}`, "PATCH", { to_do: { checked: !!a.checked } });
    // a step that's one of your to-dos: ticking it ticks the to-do too
    if (a.todo) await notion(`pages/${a.todo}`, "PATCH", { properties: { [T.done]: { checkbox: !!a.checked } } }).catch(() => {});
    if (a.block) delete MEM.children[a.block];
    const habit = a.checked && a.dateKey ? await habitLink(a.text, a.dateKey, a.which).catch(() => null) : null;
    return { habit };
  },
  async addItem(a) {
    const r = await notion(`blocks/${a.page}/children`, "PATCH", { children: [{ object: "block", type: "to_do", to_do: { rich_text: stepText(a.text, a.todo), checked: false } }] });
    delete MEM.children[a.page];
    return { id: ((r.results || [])[0] || {}).id };
  },
  // new order for a checklist: rewrite the steps in the order you dragged them into
  async reorderItems(a) {
    const r = await notion(`blocks/${a.page}/children?page_size=100`);
    for (const b of (r.results || []).filter(x => x.type === "to_do")) await notion(`blocks/${b.id}`, "DELETE");
    const out = await notion(`blocks/${a.page}/children`, "PATCH", { children: (a.items || []).map(i => ({ object: "block", type: "to_do", to_do: { rich_text: stepText(i.text, i.todo), checked: !!i.checked } })) });
    delete MEM.children[a.page];
    return { ids: (out.results || []).filter(x => x.type === "to_do").map(x => x.id) };
  },
  async renameItem(a) { await notion(`blocks/${a.id}`, "PATCH", { to_do: { rich_text: rt(a.text) } }); if (a.page) delete MEM.children[a.page]; return {}; },
  async delItem(a) { await notion(`blocks/${a.id}`, "DELETE"); if (a.page) delete MEM.children[a.page]; return {}; },
  async saveSettings(a) { await writeSettings(a.settings); return {}; },
  // ---- for the Mac desktop widgets ----
  async habits(a) {
    const pages = await queryAll(DB.habits, { filter: { property: H.date, date: { equals: a.dateKey } } }, 2);
    const habits = pages.map(p => {
      const pr = p.properties || {}, st = pr[H.status];
      const status = st && st.type === "checkbox" ? (st.checkbox ? "done" : "") : txt(st).toLowerCase();
      const num = pr.number && pr.number.type === "number" ? pr.number.number : null;
      return { id: p.id, title: firstTitle(pr).trim(), status, done: status === "done", missed: status === "missed", order: num == null ? 999 : num };
    }).filter(h => h.title).sort((x, y) => x.order - y.order);
    return { habits };
  },
  async habitDone(a) {
    const page = await notion(`pages/${a.id}`);
    const st = (page.properties || {})[H.status], type = st ? st.type : "select";
    const val = type === "status" ? { status: { name: "done" } } : type === "checkbox" ? { checkbox: true } : { select: { name: "done" } };
    await notion(`pages/${a.id}`, "PATCH", { properties: { [H.status]: val } });
    return {};
  },
  async habitsRange(a) {
    const pages = await queryAll(DB.habits, { filter: { and: [{ property: H.date, date: { on_or_after: a.from } }, { property: H.date, date: { on_or_before: a.to } }] } }, 4);
    const rows = pages.map(p => {
      const pr = p.properties || {}, st = pr[H.status], d = pr[H.date] && pr[H.date].date;
      const status = st && st.type === "checkbox" ? (st.checkbox ? "done" : "") : txt(st).toLowerCase();
      const num = pr.number && pr.number.type === "number" ? pr.number.number : null;
      return { id: p.id, title: firstTitle(pr).trim(), date: d ? String(d.start).slice(0, 10) : null, status, order: num == null ? 999 : num };
    }).filter(h => h.title && h.date);
    return { rows };
  },
  async lectures(a) {
    const r = await notion(`databases/${DB.lectures}/query`, "POST", { page_size: a.n || 20, sorts: [{ timestamp: "created_time", direction: "descending" }] });
    return { notes: (r.results || []).map(p => ({ id: p.id, title: firstTitle(p.properties || {}).trim(), created: p.created_time, url: p.url })).filter(n => n.title) };
  },
  // ---- replies: phone notification Shortcuts post here; she replies herself ----
  async replyAdd(a) {
    const person = String(a.person || "").trim().slice(0, 120), app = ["WhatsApp", "iMessage", "Outlook", "Gmail"].find(x => x.toLowerCase() === String(a.app || "").toLowerCase()) || "Message";
    if (!person) return { skipped: true };
    let who = person;
    let body = String(a.preview || "").replace(/\r/g, "");
    if (body.startsWith(person)) body = body.slice(person.length).replace(/^\s+/, "");
    // per-app clean-up of what the notification gives us
    if (/^(whatsapp|messages|outlook|gmail|imessage)$/i.test(who) || /^\d+ (new )?(messages?|emails?) /i.test(body) || /messages? from \d+ chats?/i.test(body)) return { skipped: true };
    if (app === "WhatsApp") {
      // groups: "Group: Sender" or "Sender @ Group" -> reply in the group
      const at = who.match(/^(.+?) @ (.+)$/); if (at) { body = at[1] + ": " + body; who = at[2]; }
      else { const c = who.match(/^(.+?): (.+)$/); if (c) { body = c[2] + ": " + body; who = c[1]; } }
      if (/^(Missed (voice|video) call|Incoming (voice|video) call)/i.test(body)) body = body.split("\n")[0];
    }
    if (app === "Outlook" || app === "Gmail") {
      // first remaining line is the subject; skip obvious newsletters and no-reply senders
      if (/no-?reply|newsletter|notifications?@|do not reply/i.test(who + " " + body.split("\n")[0])) return { skipped: true };
      const lines = body.split("\n"); if (lines.length > 1) body = lines[0] + ": " + lines.slice(1).join(" ");
    }
    if (app === "iMessage" && /^\+?\d[\d\s]{6,}$/.test(who) && /code|verification|otp/i.test(body)) return { skipped: true };
    who = who.slice(0, 120);
    const when = a.time || new Date().toISOString(), preview = body.slice(0, 300);
    const open = await queryAll(DB.replies, { filter: { and: [{ property: "person", title: { equals: who } }, { property: "app", select: { equals: app } }, { property: "status", select: { equals: "waiting" } }] } }, 1);
    const props = { preview: { rich_text: rt(preview) }, received: { date: { start: when } } };
    if (open.length) await notion(`pages/${open[0].id}`, "PATCH", { properties: props });
    else await notion("pages", "POST", { parent: { database_id: DB.replies }, properties: Object.assign({ person: { title: rt(who) }, app: { select: { name: app } }, status: { select: { name: "waiting" } } }, props) });
    return { ok: true };
  },
  async replies(a) {
    const since = new Date(Date.now() - 120 * 864e5).toISOString().slice(0, 10);
    const pages = await queryAll(DB.replies, { filter: { property: "received", date: { on_or_after: since } }, sorts: [{ property: "received", direction: "descending" }] }, 3);
    const rows = pages.map(p => { const pr = p.properties || {}; return { id: p.id, person: firstTitle(pr).trim(), app: txt(pr.app), preview: txt(pr.preview), received: pr.received && pr.received.date ? pr.received.date.start : null, status: txt(pr.status) || "waiting" }; }).filter(r => r.person);
    const waiting = rows.filter(r => r.status === "waiting");
    const last = {}; rows.forEach(r => { const k = r.person.toLowerCase(); if (!last[k]) last[k] = r; });
    const cut = Date.now() - (a.days || 21) * 864e5;
    const quiet = Object.values(last).filter(r => r.status !== "waiting" && r.received && new Date(r.received).getTime() < cut).slice(0, 10);
    return { waiting, quiet };
  },
  async replyDone(a) {
    const ids = [].concat(a.ids || a.id || []);
    for (const id of ids) await notion(`pages/${id}`, "PATCH", { properties: { status: { select: { name: "replied" } }, replied: { date: { start: new Date().toISOString().slice(0, 10) } } } });
    return {};
  },
  // ---- sorter: she picks photos, agrees with a list; picture goes to Notion ----
  async sortSave(a) {
    const lists = ["Recipes", "Shopping", "Outfits", "Brain stack", "Events", "Places", "Favourite", "Ignore"];
    const list = lists.includes(a.list) ? a.list : "Ignore";
    let files = [];
    if (a.image && list !== "Ignore") {
      const name = (String(a.title || "photo").replace(/[^\w -]/g, "").slice(0, 40) || "photo") + ".jpg";
      const up = await notion("file_uploads", "POST", { mode: "single_part", filename: name, content_type: "image/jpeg" });
      const fd = new FormData();
      fd.append("file", new Blob([Buffer.from(String(a.image).replace(/^data:[^,]+,/, ""), "base64")], { type: "image/jpeg" }), name);
      const r = await fetch(NOTION + "file_uploads/" + up.id + "/send", { method: "POST", headers: { "Authorization": `Bearer ${process.env.NOTION_KEY}`, "Notion-Version": VERSION }, body: fd });
      if (!r.ok) throw new Error("Picture upload failed " + r.status);
      files = [{ type: "file_upload", file_upload: { id: up.id }, name }];
    }
    if (list === "Ignore") return { ok: true };
    await notion("pages", "POST", { parent: { database_id: DB.sorted }, properties: { Name: { title: rt(a.title || list) }, list: { select: { name: list } }, picture: { files }, added: { date: { start: new Date().toISOString().slice(0, 10) } }, note: { rich_text: rt(a.note || "") } } });
    return { ok: true };
  },
  async sorted(a) {
    const pages = await queryAll(DB.sorted, { filter: { property: "done", checkbox: { equals: false } }, sorts: [{ property: "added", direction: "descending" }] }, 2);
    return { items: pages.map(p => { const pr = p.properties || {}; return { id: p.id, title: firstTitle(pr).trim(), list: txt(pr.list), added: pr.added && pr.added.date ? pr.added.date.start : null, url: p.url }; }) };
  },
  // ---- diary: her existing "diary entries" DB, one page per date: pink "dear diary" line, then her lowercase text ----
  async diaryList(a) {
    const pages = await queryAll(DB.diary, { sorts: [{ property: "the date", direction: "descending" }] }, 2);
    return { entries: pages.map(p => { const pr = p.properties || {}; return { id: p.id, date: pr["the date"] && pr["the date"].date ? pr["the date"].date.start.slice(0, 10) : null, mood: txt(pr.mood).split(", ")[0] || "" }; }).filter(e => e.date) };
  },
  async diaryGet(a) {
    const r = await notion(`blocks/${a.id}/children?page_size=100`);
    const lines = (r.results || []).map(b => plain((b.paragraph || {}).rich_text)), first = (lines[0] || "").trim().toLowerCase();
    return { text: (first === "dear diary" ? lines.slice(1) : lines).join("\n").trim() };
  },
  async diarySave(a) {
    const date = String(a.date || "").slice(0, 10); if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("bad date");
    const moods = ["nauseous", "grateful", "happy", "unsure", "upset - no reason", "busy", "philosophical"];
    const mood = moods.includes(a.mood) ? [{ name: a.mood }] : [];
    const paras = String(a.text || "").slice(0, 9000).split("\n").map(l => ({ object: "block", type: "paragraph", paragraph: { rich_text: l ? [{ type: "text", text: { content: l.slice(0, 1900) } }] : [] } }));
    const head = { object: "block", type: "paragraph", paragraph: { rich_text: [{ type: "text", text: { content: "dear diary" }, annotations: { color: "pink" } }] } };
    const ex = await queryAll(DB.diary, { filter: { property: "the date", date: { equals: date } } }, 1);
    let id;
    if (ex.length) {
      id = ex[0].id;
      await notion(`pages/${id}`, "PATCH", { properties: { mood: { multi_select: mood } } });
      const old = await notion(`blocks/${id}/children?page_size=100`);
      for (const b of old.results || []) await notion(`blocks/${b.id}`, "DELETE");
      await notion(`blocks/${id}/children`, "PATCH", { children: [head].concat(paras) });
    } else {
      const d = new Date(date + "T12:00:00Z"), name = d.getUTCDate() + " " + ["january","february","march","april","may","june","july","august","september","october","november","december"][d.getUTCMonth()];
      const r = await notion("pages", "POST", { parent: { database_id: DB.diary }, properties: { Name: { title: rt(name) }, "the date": { date: { start: date } }, mood: { multi_select: mood } }, children: [head].concat(paras) });
      id = r.id;
    }
    return { id };
  },
  // ---- recipes: the recipes DB plus pictures she sorted as Recipes ----
  async recipes(a) {
    const pages = await queryAll(DB.recipes, { sorts: [{ timestamp: "created_time", direction: "descending" }] }, 3);
    const items = pages.map(p => { const pr = p.properties || {}; return { id: p.id, title: firstTitle(pr).trim(), meal: txt(pr["  meal:"]), made: !!(pr["made?"] && pr["made?"].checkbox), time: txt(pr["time taken:"]), url: p.url }; }).filter(r => r.title);
    const so = await queryAll(DB.sorted, { filter: { and: [{ property: "list", select: { equals: "Recipes" } }, { property: "done", checkbox: { equals: false } }] } }, 1);
    const saved = so.map(p => { const pr = p.properties || {}; return { id: p.id, title: firstTitle(pr).trim(), url: p.url }; });
    return { items, saved };
  },
  async recipeMade(a) { await notion(`pages/${a.id}`, "PATCH", { properties: { "made?": { checkbox: !!a.made } } }); return {}; },
  async savedList(a) {
    const lists = ["Outfits", "Shopping", "Events", "Places", "Brain stack", "Favourite", "Recipes"];
    const list = lists.includes(a.list) ? a.list : "Outfits";
    const pages = await queryAll(DB.sorted, { filter: { and: [{ property: "list", select: { equals: list } }, { property: "done", checkbox: { equals: false } }] }, sorts: [{ property: "added", direction: "descending" }] }, 2);
    return { items: pages.map(p => { const pr = p.properties || {}, f = ((pr.picture || {}).files || [])[0]; return { id: p.id, title: firstTitle(pr).trim(), added: pr.added && pr.added.date ? pr.added.date.start : null, pic: f ? ((f.file || f.external || {}).url || "") : "", url: p.url }; }) };
  },
  async savedDone(a) { await notion(`pages/${a.id}`, "PATCH", { properties: { done: { checkbox: true } } }); return {}; },
  async money(a) {
    const from = new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10);
    const pages = await queryAll(DB.finance, { filter: { property: "date", date: { on_or_after: from } }, sorts: [{ property: "date", direction: "descending" }] }, 2);
    return { rows: pages.map(p => { const pr = p.properties || {}; return { id: p.id, name: firstTitle(pr).trim(), amount: (pr.amount && pr.amount.number) || 0, category: txt(pr.category), dir: txt(pr["in or out"]), date: pr.date && pr.date.date ? pr.date.date.start.slice(0, 10) : null }; }).filter(r => r.date) };
  },
  async books(a) {
    const pages = await queryAll(DB.reading, { sorts: [{ timestamp: "created_time", direction: "descending" }] }, 3);
    return { books: pages.map(p => { const pr = p.properties || {}, f = ((pr.cover || {}).files || [])[0]; return { id: p.id, title: firstTitle(pr).trim(), author: txt(pr.author), status: txt(pr.status), rating: pr.rating ? pr.rating.number : null, cover: f ? ((f.file || f.external || {}).url || "") : "" }; }).filter(b => b.title) };
  },
  async bookStatus(a) {
    if (!["read", "to be read", "dnf", "reading", "in possession"].includes(a.status)) throw new Error("bad status");
    await notion(`pages/${a.id}`, "PATCH", { properties: { status: { select: { name: a.status } } } }); return {};
  },
  async people(a) {
    const pages = await queryAll(DB.replies, { sorts: [{ property: "received", direction: "descending" }] }, 5);
    const m = {};
    pages.forEach(p => { const pr = p.properties || {}, name = firstTitle(pr).trim(), at = pr.received && pr.received.date ? pr.received.date.start : null; if (!name || !at || /^unknown$|\[bot\]/i.test(name)) return; const k = name.toLowerCase(); if (!m[k]) m[k] = { person: name, app: txt(pr.app), last: at, n: 0 }; m[k].n++; if (at > m[k].last) { m[k].last = at; m[k].app = txt(pr.app); } });
    return { people: Object.values(m).sort((x, y) => x.last < y.last ? -1 : 1) };
  },
  // ---- Punjabi progress: one undated row in the planner database holding JSON ----
  async paGet(a) {
    const q = await notion(`databases/${DB.planner}/query`, "POST", { filter: { property: P.title, title: { equals: "punjabi progress" } }, page_size: 1 });
    const row = (q.results || []).find(p => !p.archived); if (!row) return { state: null };
    const r = await notion(`blocks/${row.id}/children?page_size=20`), code = (r.results || []).find(b => b.type === "code");
    try { return { state: JSON.parse(plain(code.code.rich_text) || "null") }; } catch (e) { return { state: null }; }
  },
  async paSet(a) {
    const js = JSON.stringify(a.state || {}); if (js.length > 1900) throw new Error("too big");
    const q = await notion(`databases/${DB.planner}/query`, "POST", { filter: { property: P.title, title: { equals: "punjabi progress" } }, page_size: 1 });
    const row = (q.results || []).find(p => !p.archived), body = { language: "json", rich_text: rt(js) };
    if (!row) { await notion("pages", "POST", { parent: { database_id: DB.planner }, properties: { [P.title]: { title: rt("punjabi progress") } }, children: [{ object: "block", type: "code", code: body }] }); return { ok: true }; }
    const r = await notion(`blocks/${row.id}/children?page_size=20`), code = (r.results || []).find(b => b.type === "code");
    if (code) await notion(`blocks/${code.id}`, "PATCH", { code: body }); else await notion(`blocks/${row.id}/children`, "PATCH", { children: [{ object: "block", type: "code", code: body }] });
    return { ok: true };
  },
  // ---- steps: the phone Health Shortcut posts {op:"stepsSet", count}; Home reads today ----
  async stepsSet(a) {
    const count = Math.round(Number(String(a.count).replace(/[^\d.]/g, "")));
    if (!isFinite(count) || count < 0) throw new Error("bad count");
    const date = /^\d{4}-\d{2}-\d{2}$/.test(a.date || "") ? a.date : new Date().toLocaleDateString("en-CA", { timeZone: "Europe/London" });
    const ex = await queryAll(DB.steps, { filter: { property: "date", date: { equals: date } } }, 1);
    if (ex.length) await notion(`pages/${ex[0].id}`, "PATCH", { properties: { steps: { number: count } } });
    else await notion("pages", "POST", { parent: { database_id: DB.steps }, properties: { day: { title: rt(date) }, date: { date: { start: date } }, steps: { number: count } } });
    return { ok: true, date, count };
  },
  async stepsToday(a) {
    const date = /^\d{4}-\d{2}-\d{2}$/.test(a.date || "") ? a.date : new Date().toLocaleDateString("en-CA", { timeZone: "Europe/London" });
    const ex = await queryAll(DB.steps, { filter: { property: "date", date: { equals: date } } }, 1);
    return { count: ex.length && ex[0].properties.steps ? ex[0].properties.steps.number : null };
  },
  // ---- flashcards: question -> answer, spaced review (Again 1 day, Good x2.2, Easy x3.5) ----
  async cards(a) {
    const pages = await queryAll(DB.cards, { sorts: [{ property: "due", direction: "ascending" }] }, 3);
    return { cards: pages.map(p => { const pr = p.properties || {}; return { id: p.id, q: firstTitle(pr).trim(), a: txt(pr.answer), course: txt(pr.course), due: pr.due && pr.due.date ? pr.due.date.start.slice(0, 10) : null, interval: (pr.interval && pr.interval.number) || 0, reviews: (pr.reviews && pr.reviews.number) || 0 }; }).filter(c => c.q) };
  },
  async cardAdd(a) {
    const q = String(a.q || "").trim().slice(0, 300), ans = String(a.a || "").trim().slice(0, 1900); if (!q || !ans) throw new Error("empty card");
    const course = ["ST206", "EC2C1", "other"].includes(a.course) ? a.course : "other", today = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/London" });
    const r = await notion("pages", "POST", { parent: { database_id: DB.cards }, properties: { question: { title: rt(q) }, answer: { rich_text: rt(ans) }, course: { select: { name: course } }, due: { date: { start: today } }, interval: { number: 0 }, reviews: { number: 0 } } });
    return { id: r.id, due: today };
  },
  async cardReview(a) {
    const g = ["again", "good", "easy"].includes(a.grade) ? a.grade : "good", iv0 = Number(a.interval) || 0;
    const iv = g === "again" ? 1 : Math.max(g === "easy" ? 4 : 2, Math.round(iv0 * (g === "easy" ? 3.5 : 2.2)));
    const due = new Date(Date.now() + iv * 864e5).toLocaleDateString("en-CA", { timeZone: "Europe/London" });
    await notion(`pages/${a.id}`, "PATCH", { properties: { due: { date: { start: due } }, interval: { number: iv }, reviews: { number: (Number(a.reviews) || 0) + 1 } } });
    return { due, interval: iv };
  },
  // Suggest cards from a lecture note: a heading (brown, bold or ending in a colon) becomes the question,
  // the text under it until the next heading becomes the answer. No AI; she ticks which to keep.
  async lectureCards(a) {
    const id = String(a.id || ""); if (!/^[0-9a-f-]{32,36}$/i.test(id)) throw new Error("bad id");
    let blocks = [], cursor;
    for (let i = 0; i < 4; i++) {
      const r = await notion(`blocks/${id}/children?page_size=100` + (cursor ? `&start_cursor=${cursor}` : ""));
      blocks = blocks.concat(r.results || []); if (!r.has_more) break; cursor = r.next_cursor;
    }
    const rich = (b) => { const o = b[b.type] || {}; return Array.isArray(o.rich_text) ? o.rich_text : null; };
    const text = (rt0) => (rt0 || []).map(t => t.type === "equation" ? "$" + ((t.equation || {}).expression || t.plain_text) + "$" : t.plain_text || "").join("").trim();
    const isHead = (b) => {
      const r0 = rich(b); if (!r0 || !r0.length) return false;
      if (/^heading_/.test(b.type)) return true;
      const t = text(r0); if (!t || t.length > 140) return false;
      const brown = r0.every(x => /brown/.test((x.annotations || {}).color || "")) || r0.every(x => (x.annotations || {}).bold);
      return brown && /:\s*$/.test(t);
    };
    const cards = []; let cur = null;
    const flush = () => { if (cur && cur.a.length) { const ans = cur.a.join("\n").slice(0, 1800); cards.push({ q: cur.q, a: ans }); } cur = null; };
    for (const b of blocks) {
      if (isHead(b)) {
        const ht = text(rich(b)).replace(/:\s*$/, "");
        if (cur && /^(\(?[ivx]+\)|\(?[a-z]\)|\d+[.)])$/i.test(ht)) { cur.a.push(ht); continue; }   // "i)", "ii)" ... stay inside the card above
        flush(); cur = { q: ht, a: [] }; continue;
      }
      if (!cur) continue;
      if (b.type === "equation") { const ex = ((b.equation || {}).expression || "").trim(); if (ex) cur.a.push("$$" + ex + "$$"); continue; }
      const r0 = rich(b); if (!r0) continue;
      const t = text(r0); if (!t) continue;
      cur.a.push((/list_item/.test(b.type) ? "- " : "") + t);
    }
    flush();
    return { cards: cards.slice(0, 60) };
  },
  async cardAddMany(a) {
    const course = ["ST206", "EC2C1", "other"].includes(a.course) ? a.course : "other", today = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/London" });
    const list = (a.cards || []).slice(0, 60); let n = 0;
    for (const c of list) {
      const q = String(c.q || "").trim().slice(0, 300), ans = String(c.a || "").trim().slice(0, 1900); if (!q || !ans) continue;
      await notion("pages", "POST", { parent: { database_id: DB.cards }, properties: { question: { title: rt(q) }, answer: { rich_text: rt(ans) }, course: { select: { name: course } }, due: { date: { start: today } }, interval: { number: 0 }, reviews: { number: 0 } } }); n++;
    }
    return { added: n };
  },
  async cardDelete(a) { await notion(`pages/${a.id}`, "PATCH", { archived: true }); return {}; },
  async ping() { await notion(`databases/${DB.planner}`); return { ok: true }; }
};

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") { res.status(405).json({ error: "POST only" }); return; }
  const pass = process.env.APP_PASSCODE || "";
  if (!pass || req.headers["x-passcode"] !== pass) { res.status(401).json({ error: "wrong passcode" }); return; }
  if (!process.env.NOTION_KEY) { res.status(500).json({ error: "NOTION_KEY isn't set in Vercel" }); return; }
  let a = req.body;
  if (typeof a === "string") { try { a = JSON.parse(a); } catch (e) { a = {}; } }
  const op = OPS[(a || {}).op];
  if (!op) { res.status(400).json({ error: "unknown op" }); return; }
  try { res.status(200).json(await op(a)); }
  catch (e) {
    const msg = /object_not_found|Could not find/i.test(e.message) ? "Notion can't see one of your databases — add your integration to it (••• → Connections)" : e.message;
    res.status(e.status === 401 ? 502 : 500).json({ error: msg });
  }
};
module.exports.OPS = OPS;
