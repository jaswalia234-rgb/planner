// Spotify for the hub. One-time sign-in at /spotify/login stores a refresh token (HUB_CACHE_DIR). Keys: SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET.
const fs = require("fs"), os = require("os"), path = require("path");
const dir = process.env.HUB_CACHE_DIR || path.join(os.tmpdir(), "hub-cache"), tf = path.join(dir, "spotify.json");
const REDIRECT = process.env.SPOTIFY_REDIRECT || "http://127.0.0.1:8787/callback";
const SCOPE = "user-read-currently-playing user-read-playback-state user-modify-playback-state";
const auth = () => "Basic " + Buffer.from(process.env.SPOTIFY_CLIENT_ID + ":" + process.env.SPOTIFY_CLIENT_SECRET).toString("base64");
const lyc = new Map();
let tok = null; // { access, exp }
const store = () => { try { return JSON.parse(fs.readFileSync(tf, "utf8")); } catch { return {}; } };
async function token(body) {
  const r = await fetch("https://accounts.spotify.com/api/token", { method: "POST", headers: { Authorization: auth(), "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(body) });
  const j = await r.json(); if (!r.ok) throw new Error(j.error_description || "Spotify " + r.status); return j;
}
async function access() {
  if (tok && tok.exp > Date.now() + 6e4) return tok.access;
  const rt = store().refresh; if (!rt) throw new Error("not signed in");
  const j = await token({ grant_type: "refresh_token", refresh_token: rt });
  if (j.refresh_token) { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(tf, JSON.stringify({ refresh: j.refresh_token })); }
  tok = { access: j.access_token, exp: Date.now() + j.expires_in * 1000 }; return tok.access;
}
const api = async (p, method = "GET") => { const r = await fetch("https://api.spotify.com/v1/" + p, { method, headers: { Authorization: "Bearer " + (await access()) } }); return r.status === 204 ? {} : r.json().catch(() => ({})); };
module.exports = async (req, res) => {
  const u = new URL(req.url, "http://x");
  try {
    if (u.pathname === "/spotify/login") return res.writeHead(302, { Location: "https://accounts.spotify.com/authorize?" + new URLSearchParams({ client_id: process.env.SPOTIFY_CLIENT_ID, response_type: "code", redirect_uri: REDIRECT, scope: SCOPE }) }), res.end();
    if (u.pathname === "/callback") {
      const j = await token({ grant_type: "authorization_code", code: u.searchParams.get("code"), redirect_uri: REDIRECT });
      fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(tf, JSON.stringify({ refresh: j.refresh_token }));
      return res.writeHead(302, { Location: "/" }), res.end();
    }
    if ((req.headers["x-passcode"] || "") !== process.env.APP_PASSCODE) return res.status(401).json({ error: "passcode" });
    if (u.pathname === "/api/spotify/now") {
      const j = await api("me/player"), t = j.item;
      return res.json(t ? { playing: !!j.is_playing, title: t.name, artist: t.artists.map((a) => a.name).join(", "), cover: (t.album.images[0] || {}).url, ms: j.progress_ms, len: t.duration_ms, shuffle: !!j.shuffle_state, repeat: j.repeat_state || "off" } : { playing: false });
    }
    if (u.pathname === "/api/spotify/lyrics") {
      const q = new URLSearchParams({ track_name: u.searchParams.get("title") || "", artist_name: u.searchParams.get("artist") || "", duration: Math.round(u.searchParams.get("len") / 1000) });
      const k = q.toString(); if (!lyc.has(k)) { const r = await fetch("https://lrclib.net/api/get?" + k, { headers: { "User-Agent": "wall-hub" } }); lyc.set(k, r.ok ? (await r.json()).syncedLyrics || "" : ""); }
      return res.json({ lrc: lyc.get(k) });
    }
    if (u.pathname === "/api/spotify/prev") return await api("me/player/previous", "POST"), res.json({ ok: true });
    if (u.pathname === "/api/spotify/shuffle") return await api("me/player/shuffle?state=" + (u.searchParams.get("on") === "1"), "PUT"), res.json({ ok: true });
    if (u.pathname === "/api/spotify/repeat") return await api("me/player/repeat?state=" + ({ off: 1, context: 1, track: 1 }[u.searchParams.get("s")] ? u.searchParams.get("s") : "off"), "PUT"), res.json({ ok: true });
    if (u.pathname === "/api/spotify/skip") return await api("me/player/next", "POST"), res.json({ ok: true });
    if (u.pathname === "/api/spotify/pause") return await api("me/player/pause", "PUT"), res.json({ ok: true });
    if (u.pathname === "/api/spotify/play") return await api("me/player/play", "PUT"), res.json({ ok: true });
    res.status(404).json({});
  } catch (e) { res.status(200).json({ error: e.message, signedIn: !!store().refresh }); }
};
