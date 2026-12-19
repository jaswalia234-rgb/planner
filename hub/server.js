// Run on the Pi or locally: NOTION_KEY=... APP_PASSCODE=... node hub/server.js  (port 8787)
const http = require("http"), h = require("./hub-api"), brain = require("./brain");
http.createServer((req, res) => {
  res.status = (c) => ((res.statusCode = c), res);
  res.json = (o) => (res.setHeader("Content-Type", "application/json"), res.end(JSON.stringify(o)));
  if (req.url === "/" || req.url === "/index.html" || req.url.startsWith("/faces/")) return res.setHeader("Content-Type", "text/html"), res.end(require("fs").readFileSync(__dirname + "/index.html"));
  if (req.url === "/voice/mic.js") return res.setHeader("Content-Type", "text/javascript"), res.end(require("fs").readFileSync(__dirname + "/voice/mic.js"));
  if (req.url.startsWith("/api/health")) return res.json({ ok: true, hub: true });
  if (req.url.startsWith("/audio/")) { const f = __dirname + "/audio/" + require("path").basename(req.url); return require("fs").existsSync(f) ? (res.setHeader("Content-Type", "audio/wav"), res.end(require("fs").readFileSync(f))) : res.status(404).json({}); }
  if (req.url.startsWith("/api/brain")) return brain(req, res).catch((e) => res.status(500).json({ error: e.message }));
  if (req.url === "/watch") return res.setHeader("Content-Type", "text/html"), res.end(require("fs").readFileSync(__dirname + "/watch.html"));
  if (req.url.startsWith("/api/watch")) return require("./watch")(req, res).catch((e) => res.status(500).json({ error: e.message }));
  if (req.url.startsWith("/api/changes")) return require("./changelog").handler(req, res);
  if (req.url.startsWith("/spotify/") || req.url.startsWith("/callback") || req.url.startsWith("/api/spotify/")) return require("./spotify")(req, res);
  if (!req.url.startsWith("/api/hub")) return res.status(404).json({});
  h(req, res).catch((e) => res.status(500).json({ error: e.message }));
}).listen(process.env.PORT || 8787);
