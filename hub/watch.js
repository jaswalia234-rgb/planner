// Watch list: POST /api/watch {items:[{title,type,status,cover,year,genre}]} adds rows to her own "watch list" DB. Skips titles already there.
const DB = "43baedaf73e88198966ceddeb97e93de", N = "https://api.notion.com/v1/";
const call = async (p, b) => { const r = await fetch(N + p, { method: "POST", headers: { Authorization: `Bearer ${process.env.NOTION_KEY}`, "Notion-Version": "2022-06-28", "Content-Type": "application/json" }, body: JSON.stringify(b) }); const j = await r.json(); if (!r.ok) throw new Error(j.message); return j; };
const sel = (n) => (n ? { select: { name: n } } : { select: null });
module.exports = async (req, res) => {
  if (!process.env.APP_PASSCODE || req.headers["x-passcode"] !== process.env.APP_PASSCODE) return res.status(401).json({ error: "passcode" });
  const have = new Set(); let cur;
  do { const j = await call(`databases/${DB}/query`, { page_size: 100, ...(cur && { start_cursor: cur }) }); j.results.forEach((p) => have.add(p.properties.title.title.map((t) => t.plain_text).join("").toLowerCase())); cur = j.has_more && j.next_cursor; } while (cur);
  if (req.method === "GET") return res.json({ have: [...have] });
  let body = ""; for await (const c of req) body += c;
  const items = (JSON.parse(body || "{}").items || []).filter((i) => i.title && !have.has(i.title.toLowerCase()));
  let saved = 0;
  for (const i of items) {
    await call("pages", { parent: { database_id: DB }, properties: { title: { title: [{ text: { content: i.title } }] }, type: sel(i.type), status: sel(i.status), cover: { url: i.cover || null }, year: { number: i.year || null }, genre: sel(i.genre) } });
    saved++;
  }
  res.json({ saved, skipped: (JSON.parse(body).items || []).length - saved });
};
