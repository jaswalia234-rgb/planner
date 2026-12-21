// Hub brain. POST /api/brain {text, heavy?} (x-passcode) -> {say, clip, face, proposals[], model}
// READ ONLY: reads Notion via hub-api, never writes. Changes come back as `proposals` for the change log (Undo/Keep).
// Model: Ollama on the Pi (OLLAMA_URL, default localhost) for everyday; Mac (MAC_OLLAMA_URL) for heavy jobs if it answers.
// No model reachable: rule-based answer, so the hub still works. Env: OLLAMA_MODEL, MAC_OLLAMA_MODEL.
const hub = require("./hub-api");
const PI = process.env.OLLAMA_URL || "http://localhost:11434", MAC = process.env.MAC_OLLAMA_URL;
const PI_MODEL = process.env.OLLAMA_MODEL || "llama3.2:3b", MAC_MODEL = process.env.MAC_OLLAMA_MODEL || "llama3.1:8b";
const HEAVY = /\b(plan|week|schedule|essay|summar|compare|why|explain|internship|application)\b/i;
const SYSTEM = `You are Pebble, a kind, slightly cheeky British assistant on Jasmine's wall hub. Reply in 1-3 short spoken sentences, no lists, no emoji. Use only the data given. Never invent blocks or times: if 'Today's blocks' says none, say nothing is planned yet; if unsure say so. Wake 09:00, sleep 00:00. Study blocks 1-1.5h. If she has not started her day, name ONE tiny first task, gently firm. Never claim to have changed anything: suggest changes as a line "PROPOSE: <what>" at the end. To add or tick something, follow it with a line 'ACTION: {"op":"create","source":"todo","title":"..."}' (source todo, planner or habits).`;
const CLIPS = { tiny: "21-tiny_first", tired: "22-tired_1", lunch: "24-lunch", brk: "25-break", huh: "15-huh", think: "19-thinking" };
const today = () => new Date().toISOString().slice(0, 10);
const TK = ["Name", "task", "Exam", "habit"];
const title = (r) => { for (const k of TK) if (r[k]) return r[k]; for (const k in r) if (k !== "id" && typeof r[k] === "string" && r[k]) return r[k]; return "untitled"; };
const dt = (r) => { for (const k in r) if (r[k] && r[k].start) return r[k].start; return ""; };
const due = (a, b) => (dt(a) || "9").localeCompare(dt(b) || "9");
const done = (r) => r.done === true || r.status === "done";

async function context() {
  const r = await hub.get_many(["planner", "timetable", "todo", "exams", "habits"]);
  const d = today(), line = (x) => `${dt(x).slice(11, 16)} ${title(x)}`.trim();
  const blocks = r.planner.rows.filter((x) => dt(x).startsWith(d));
  const todos = r.todo.rows.filter((x) => !done(x)).sort(due).slice(0, 12);
  return { d, blocks, todos, stale: r.stale, text:
    `Now ${new Date().toISOString().slice(0, 16)}. Data ${r.stale ? "OLD" : "fresh"}.\nToday's blocks:\n${blocks.map(line).join("\n") || "none"}\nOpen to-dos:\n${todos.map(title).join("\n") || "none"}\nExams:\n${r.exams.rows.map((x) => title(x) + " " + dt(x)).join("\n")}` };
}
async function ask(url, model, system, prompt) {
  const r = await fetch(url + "/api/chat", { method: "POST", signal: AbortSignal.timeout(url === MAC ? 90000 : 45000), body: JSON.stringify({ model, stream: false, messages: [{ role: "system", content: system }, { role: "user", content: prompt }] }) });
  if (!r.ok) throw new Error("ollama " + r.status);
  return (await r.json()).message.content.trim();
}
async function think(text, heavy, ctx) {
  const prompt = ctx.text + "\n\nShe says: " + text;
  const tries = (heavy && MAC ? [[MAC, MAC_MODEL]] : []).concat([[PI, PI_MODEL]]);
  for (const [u, m] of tries) { try { return { out: await ask(u, m, SYSTEM, prompt), model: m }; } catch {} }
  return null;
}
// Rule-based tiny first task: shortest-named open to-do, else a 5 minute reset.
function tiny(ctx) {
  const t = [...ctx.todos].sort((a, b) => title(a).length - title(b).length)[0];
  return t ? `Just one thing: ${title(t)}. Five minutes, then see.` : "Just one thing: drink some water and open your first block. Five minutes, then see.";
}
// Only a simple create (title) on todo/planner/habits is accepted; anything else stays text-only.
function action(j) {
  try { const a = JSON.parse(j), t = { todo: "task", planner: "Name", habits: "habit" }[a.source];
    if (a.op === "create" && t && typeof a.title === "string" && a.title) return { op: "create", source: a.source, properties: { [t]: { title: [{ text: { content: a.title.slice(0, 200) } }] } } }; } catch {}
  return null;
}
function reply(out, model, ctx, clip, face) {
  const m = out.match(/PROPOSE:\s*([^\n]+)/), a = out.match(/ACTION:\s*(\{.*\})/);
  return { say: out.replace(/(PROPOSE|ACTION):[\s\S]*$/, "").trim(), clip, face, model, stale: ctx.stale, proposals: m ? [{ text: m[1].trim(), status: "pending", action: action(a && a[1]) }] : [] };
}
async function handle(text, heavy) {
  const mu = await require("./spotify").voice(text); if (mu) return { say: mu.say, face: "talk", proposals: [], model: "rules" };
  const ctx = await context();
  const lazy = /\b(tired|stuck|can'?t start|haven'?t started|no motivation|where do i start|first thing)\b/i.test(text);
  if (lazy) { const t = await think(text + "\n(Pick ONE tiny first task from the data.)", false, ctx); return t ? reply(t.out, t.model, ctx, CLIPS.tiny, "kind") : reply(tiny(ctx), "rules", ctx, CLIPS.tiny, "kind"); }
  const t = await think(text, heavy || HEAVY.test(text), ctx);
  if (!t) return reply("I can't think properly right now. Here is what is on today: " + (ctx.blocks.map(title).slice(0, 3).join(", ") || "nothing yet."), "rules", ctx, CLIPS.huh, "sorry");
  return reply(t.out, t.model, ctx, null, "talk");
}
module.exports = async function (req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST" });
  if (!process.env.APP_PASSCODE || req.headers["x-passcode"] !== process.env.APP_PASSCODE) return res.status(401).json({ error: "passcode" });
  let b = ""; for await (const c of req) b += c;
  let j; try { j = JSON.parse(b); } catch { return res.status(400).json({ error: "json" }); }
  if (!j.text) return res.status(400).json({ error: "text" });
  if (/^\s*(pebble,?\s*)?undo\b/i.test(j.text)) { // voice undo: reverse the latest Kept change
    const cl = require("./changelog"), k = (await cl.list()).find((r) => r.status === "Kept");
    if (!k) return res.status(200).json({ say: "Nothing to undo.", proposals: [] });
    await cl.undo(k.id); return res.status(200).json({ say: "Undone: " + k.change, proposals: [] });
  }
  const out = await handle(String(j.text).slice(0, 500), !!j.heavy);
  // Log each proposal as New (the log row is the only write; the change itself waits for Keep).
  out.proposals = await Promise.all(out.proposals.map((p) => require("./changelog").log({ text: p.text, said: j.text }).catch(() => p)));
  res.status(200).json(out);
};
module.exports.handle = handle;
