// Fake Notion test: node hub/changelog.test.js
const http = require("http"), assert = require("assert");
const pages = {}; let id = 0, writes = [];
const srv = http.createServer(async (q, r) => {
  let b = ""; for await (const c of q) b += c; b = b ? JSON.parse(b) : {};
  const send = (o) => (r.setHeader("Content-Type", "application/json"), r.end(JSON.stringify(o)));
  const m = q.url.match(/pages\/?(.*)/);
  if (q.method === "POST" && q.url.endsWith("/pages")) {
    const k = "p" + ++id, pr = {};
    for (const x in b.properties) { const v = b.properties[x], t = Object.keys(v)[0]; pr[x] = { id: x, type: t, [t]: t === "title" || t === "rich_text" ? v[t].map((y) => ({ plain_text: y.text.content })) : v[t] }; }
    pages[k] = { id: k, db: b.parent.database_id, properties: pr, archived: false }; writes.push(["create", b.parent.database_id]); return send(pages[k]);
  }
  if (q.method === "GET") return send(pages[m[1]]);
  if (q.method === "PATCH") {
    const p = pages[m[1]]; if (b.archived) p.archived = true; writes.push(["patch", m[1]]);
    for (const x in b.properties || {}) { const v = b.properties[x], t = Object.keys(v).find((z) => z !== "id" && z !== "type"); p.properties[x] = { type: t, [t]: t === "rich_text" ? v[t].map((y) => ({ plain_text: y.text ? y.text.content : y.plain_text })) : v[t] }; }
    return send(p);
  }
  send({ results: Object.values(pages).filter((p) => p.db.startsWith("43ba")) });
}).listen(0, async () => {
  process.env.NOTION_BASE = `http://127.0.0.1:${srv.address().port}/`; process.env.NOTION_KEY = "x";
  const cl = require("./changelog");
  const todo = "3dcaedaf73e880faa171d9e2c86c3cff";
  pages.t1 = { id: "t1", db: todo, properties: { Name: { type: "title", title: [{ plain_text: "old" }] }, done: { type: "checkbox", checkbox: false } } };
  // text-only proposal: logged, Keep writes nothing
  const a = await cl.log({ text: "Move study to 3pm" }); assert.equal(a.status, "New");
  assert.deepEqual(writes.map((w) => w[1]), ["43baedaf73e881578ed0d0dc4b0b2541"]);
  // update proposal: nothing written until Keep
  const b = await cl.log({ text: "Tick old", action: { op: "update", source: "todo", page: "t1", properties: { done: { checkbox: true } } } });
  assert.equal(pages.t1.properties.done.checkbox, false);
  await cl.keep(b.id); assert.equal(pages.t1.properties.done.checkbox, true);
  await assert.rejects(cl.keep(b.id), /already/);
  await cl.undo(b.id); assert.equal(pages.t1.properties.done.checkbox, false);
  // create + undo archives
  const c = await cl.log({ text: "Add walk", action: { op: "create", source: "planner", properties: { Name: { title: [{ text: { content: "Walk" } }] } } } });
  await cl.keep(c.id); const made = Object.values(pages).find((p) => p.db.startsWith("3eda")); assert.ok(made);
  await cl.undo(c.id); assert.ok(made.archived);
  // forbidden targets
  await assert.rejects(cl.log({ text: "x", action: { op: "create", source: "flat", properties: {} } }), /not writable/);
  const st = (await cl.list()).map((r) => r.status).sort(); assert.deepEqual(st, ["New", "Undone", "Undone"]);
  console.log("ok", st); srv.close();
});
