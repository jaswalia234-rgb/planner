// Reading writes. Only pages of the reading DB are touched (checked before each write). Env: NOTION_KEY, NOTION_BASE (tests).
const DB = "41baedaf73e880af810fdbb202f478b0";
const base = () => process.env.NOTION_BASE || "https://api.notion.com/v1/";
async function n(method, path, body) {
  const r = await fetch(base() + path, { method, headers: { Authorization: `Bearer ${process.env.NOTION_KEY}`, "Notion-Version": "2022-06-28", "Content-Type": "application/json" }, body: body && JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.message || "Notion " + r.status);
  return j;
}
const inDb = (p) => (p.parent && (p.parent.database_id || "").replace(/-/g, "")) === DB;
const rt = (s) => { s = String(s || ""); const o = []; for (let i = 0; i < s.length; i += 2000) o.push({ text: { content: s.slice(i, i + 2000) } }); return o; };
const READ_ON = ["kobo", "library book", "physical book", "ipad"];
async function run(a) {
  const pg = await n("GET", "pages/" + a.id);
  if (!inDb(pg)) throw new Error("not a reading page");
  const set = (properties) => n("PATCH", "pages/" + a.id, { properties });
  switch (a.op) {
    case "progress": { const v = Math.min(100, Math.max(0, Math.round(+a.percent))); if (isNaN(v)) throw new Error("bad percent"); return set({ progress: { number: v / 100 } }); }
    case "finish": return set({ status: { select: { name: "read" } }, progress: { number: 1 }, "date finished": { date: { start: new Date().toISOString().slice(0, 10) } } });
    case "rate": { const v = +a.rating; if (!(v >= 0.5 && v <= 5 && v * 2 === Math.round(v * 2))) throw new Error("bad rating"); return set({ rating: { number: v } }); }
    case "readon": if (!READ_ON.includes(a.value)) throw new Error("bad read on"); return set({ "read on": { select: { name: a.value } } });
    case "review": case "discussion": { // appended under a heading in the page body
      const text = String(a.text || "").trim(); if (!text) throw new Error("empty");
      const head = a.op === "review" ? "Review" : "Discussion";
      const kids = (await n("GET", `blocks/${a.id}/children?page_size=100`)).results || [];
      const children = [];
      if (!kids.some((b) => b.type === "heading_2" && b.heading_2.rich_text.map((t) => t.plain_text).join("") === head)) children.push({ object: "block", type: "heading_2", heading_2: { rich_text: rt(head) } });
      children.push({ object: "block", type: "paragraph", paragraph: { rich_text: rt(text) } });
      // a new section goes at the end; a paragraph for an existing section goes after its last block, kept simple: end of page
      return n("PATCH", `blocks/${a.id}/children`, { children });
    }
    default: throw new Error("bad op");
  }
}
exports.run = run;
exports.handler = (req, res) => {
  res.setHeader("Content-Type", "application/json");
  if (req.headers["x-passcode"] !== process.env.APP_PASSCODE) return res.statusCode = 401, res.end("{}");
  let b = ""; req.on("data", (c) => b += c); req.on("end", async () => {
    try { await run(JSON.parse(b || "{}")); res.end('{"ok":true}'); } catch (e) { res.statusCode = 400; res.end(JSON.stringify({ error: e.message })); }
  });
};
