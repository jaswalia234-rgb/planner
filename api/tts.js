// Punjabi audio: GET /api/tts?q=<text>&k=<passcode>. Proxies Google Translate speech (free, no key). Cached hard.
module.exports = async (req, res) => {
  const pass = process.env.APP_PASSCODE || "";
  if (!pass || req.query.k !== pass) { res.status(401).end(); return; }
  const q = String(req.query.q || "").slice(0, 200); if (!q) { res.status(400).end(); return; }
  try {
    const r = await fetch("https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=pa&q=" + encodeURIComponent(q), { headers: { "User-Agent": "Mozilla/5.0" } });
    if (!r.ok) { res.status(502).end(); return; }
    res.setHeader("Content-Type", "audio/mpeg"); res.setHeader("Cache-Control", "private, max-age=31536000");
    res.status(200).send(Buffer.from(await r.arrayBuffer()));
  } catch (e) { res.status(502).end(); }
};
