// Brain stack log. POST /api/puzzles {type, start, seconds} adds a row to the "puzzle times" DB (library). Her own page only.
const DB = "43baedaf73e881fc88f4f34de4e3a5f7", TYPES = ["Sudoku", "Word search", "Murdle", "Puzzle book"];
async function handler(req, res) {
  if (!process.env.APP_PASSCODE || req.headers["x-passcode"] !== process.env.APP_PASSCODE) return res.status(401).json({ error: "passcode" });
  if (req.method !== "POST") return res.status(405).json({ error: "POST" });
  try {
    let b = ""; for await (const c of req) b += c;
    const j = JSON.parse(b || "{}"), s = Math.round(+j.seconds), d = new Date(j.start || Date.now());
    if (!TYPES.includes(j.type) || !(s > 0) || isNaN(d)) return res.status(400).json({ error: "type,seconds,start" });
    const r = await fetch((process.env.NOTION_BASE || "https://api.notion.com/v1/") + "pages", { method: "POST", headers: { Authorization: `Bearer ${process.env.NOTION_KEY}`, "Notion-Version": "2022-06-28", "Content-Type": "application/json" }, body: JSON.stringify({ parent: { database_id: DB }, properties: {
      Puzzle: { title: [{ text: { content: `${j.type} ${d.toISOString().slice(0, 10)}` } }] }, Type: { select: { name: j.type } },
      Date: { date: { start: d.toISOString() } }, Seconds: { number: s }, Finished: { checkbox: true } } }) });
    const o = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(o.message || "Notion " + r.status);
    res.status(200).json({ id: o.id });
  } catch (e) { res.status(500).json({ error: e.message }); }
}
module.exports = { handler, TYPES };
