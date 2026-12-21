// Spotify for the hub. One-time sign-in at /spotify/login stores a refresh token (HUB_CACHE_DIR). Keys: SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET.
const fs = require("fs"), os = require("os"), path = require("path");
const dir = process.env.HUB_CACHE_DIR || path.join(os.tmpdir(), "hub-cache"), tf = path.join(dir, "spotify.json");
const REDIRECT = process.env.SPOTIFY_REDIRECT || "http://127.0.0.1:8787/callback";
const SCOPE = "user-read-currently-playing user-read-playback-state user-modify-playback-state playlist-read-private";
const auth = () => "Basic " + Buffer.from(process.env.SPOTIFY_CLIENT_ID + ":" + process.env.SPOTIFY_CLIENT_SECRET).toString("base64");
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
const api = async (p, method = "GET", body) => {
  const r = await fetch("https://api.spotify.com/v1/" + p, { method, headers: { Authorization: "Bearer " + (await access()), ...(body ? { "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const j = r.status === 204 ? {} : await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(r.status === 403 ? "needs Spotify Premium" : r.status === 404 ? "no active device" : (j.error && j.error.message) || "Spotify " + r.status);
  return j;
};
// Spotify only controls a device that is awake: use the active one, else the first listed, so commands still land.
const dev = async () => { const d = (await api("me/player/devices")).devices || []; return (d.find((x) => x.is_active) || d[0] || {}).id; };
const withDev = async (p, method, body) => { const id = await dev(); if (!id) throw new Error("no device, open Spotify"); return api(p + (p.includes("?") ? "&" : "?") + "device_id=" + id, method, body); };
const find = async (q, type) => ((await api("search?" + new URLSearchParams({ q, type, limit: 1, market: "GB" })))[type + "s"].items[0]) || null;
const nowName = async () => { const t = (await api("me/player")).item; return t ? t.name + " by " + t.artists[0].name : null; };
// Voice: "play X", "play X by Y", "play my playlist X", "queue X", "shuffle on/off", "repeat on/off/song", "next", "previous", "pause", "resume", "volume 40". Returns {say} or null when not music.
async function voice(text) {
  const t = text.toLowerCase().replace(/^.{0,12}?\bpebbles?\b[,.]?\s*/, "").replace(/\s+(on|from|in|with)\s+spotify\s*$/, "").replace(/^spotify[,.]?\s*/, "").replace(/[.?!]+$/, "").trim(); let m;
  try {
    if (/^(pause|stop)( the)?( music| song| playback)?$/.test(t)) return await api("me/player/pause", "PUT"), { say: "Paused." };
    if (/^(resume|continue|play)( the)?( music| song)?$/.test(t)) return await withDev("me/player/play", "PUT"), { say: "Playing." };
    if (/^(next|skip)( song| track)?$/.test(t)) return await api("me/player/next", "POST"), { say: "Skipped." };
    if (/^(previous|back|last)( song| track)?$/.test(t)) return await api("me/player/previous", "POST"), { say: "Back." };
    if ((m = t.match(/^(?:turn |put )?shuffle(?: (?:is )?(on|off))?$/) || t.match(/^turn (on|off) shuffle$/))) { const on = m[1] !== "off"; return await api("me/player/shuffle?state=" + on, "PUT"), { say: "Shuffle " + (on ? "on." : "off.") }; }
    if ((m = t.match(/^(?:turn |put )?repeat(?: (on|off|song|track|this song|playlist|all))?$/) || t.match(/^turn (on|off) repeat$/))) { const v = m[1] || "on", s = /off/.test(v) ? "off" : /song|track/.test(v) ? "track" : "context"; return await api("me/player/repeat?state=" + s, "PUT"), { say: s === "off" ? "Repeat off." : s === "track" ? "Repeating this song." : "Repeat on." }; }
    if ((m = t.match(/^(?:set )?volume (?:to )?(\d{1,3})(?: percent)?$/))) return await api("me/player/volume?volume_percent=" + Math.min(100, +m[1]), "PUT"), { say: "Volume " + Math.min(100, +m[1]) + "." };
    if ((m = t.match(/^(?:add|queue|put) (.+?)(?: to (?:the |my )?queue)?$/)) && (/queue/.test(t))) { const q = m[1].replace(/^(the )?(song |track )/, ""), r = await find(q, "track"); if (!r) return { say: "I couldn't find " + q + "." }; return await withDev("me/player/queue?uri=" + encodeURIComponent(r.uri), "POST"), { say: "Queued " + r.name + "." }; }
    if ((m = t.match(/^play (?:the |my )?(?:(playlist|album|artist) )?(.+)$/))) {
      let kind = m[1], q = m[2].replace(/ (playlist|album)$/, (_, k) => ((kind = kind || k), "")).trim();
      if (!kind && /\bplaylist\b/.test(t)) kind = "playlist";
      if (kind === "playlist") { const mine = ((await api("me/playlists?limit=50")).items || []).find((p) => p && p.name.toLowerCase() === q) || await find(q, "playlist"); if (!mine) return { say: "I couldn't find that playlist." }; await withDev("me/player/play", "PUT", { context_uri: mine.uri }); return { say: "Playing " + mine.name + "." }; }
      if (kind === "album" || kind === "artist") { const r = await find(q, kind); if (!r) return { say: "I couldn't find " + q + "." }; await withDev("me/player/play", "PUT", { context_uri: r.uri }); return { say: "Playing " + r.name + "." }; }
      const r = await find(q.replace(/^(the )?(song |track )/, "").replace(" by ", " artist:"), "track"); if (!r) return { say: "I couldn't find " + q + "." };
      await withDev("me/player/play", "PUT", { uris: [r.uri] }); return { say: "Playing " + r.name + " by " + r.artists[0].name + "." };
    }
    if (/^(what'?s|what is) (this|playing|on)( song| now)?$/.test(t)) { const n = await nowName(); return { say: n || "Nothing is playing." }; }
  } catch (e) { return { say: "Spotify: " + e.message + "." }; }
  return null;
}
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
    if (u.pathname === "/api/spotify/prev") return await api("me/player/previous", "POST"), res.json({ ok: true });
    if (u.pathname === "/api/spotify/shuffle") return await api("me/player/shuffle?state=" + (u.searchParams.get("on") === "1"), "PUT"), res.json({ ok: true });
    if (u.pathname === "/api/spotify/repeat") return await api("me/player/repeat?state=" + ({ off: 1, context: 1, track: 1 }[u.searchParams.get("s")] ? u.searchParams.get("s") : "off"), "PUT"), res.json({ ok: true });
    if (u.pathname === "/api/spotify/skip") return await api("me/player/next", "POST"), res.json({ ok: true });
    if (u.pathname === "/api/spotify/pause") return await api("me/player/pause", "PUT"), res.json({ ok: true });
    if (u.pathname === "/api/spotify/play") return await api("me/player/play", "PUT"), res.json({ ok: true });
    res.status(404).json({});
  } catch (e) { res.status(200).json({ error: e.message, signedIn: !!store().refresh }); }
};
module.exports.voice = voice;
