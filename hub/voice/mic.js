// Tablet mic -> Pi listener. Include on the hub page: <script src="/voice/mic.js"></script>; call PebbleMic.start() from a tap.
// getUserMedia needs a secure page: open the hub as https, or set Chrome flag unsafe-treat-insecure-origin-as-secure for the Pi address.
window.PebbleMic = { async start(onReply) {
  const ws = new WebSocket(location.protocol === "https:" ? "wss://" + location.hostname + ":8443/ws" : "ws://" + location.hostname + ":8788/ws");
  const st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  const ctx = new AudioContext({ sampleRate: 16000 }), src = ctx.createMediaStreamSource(st), p = ctx.createScriptProcessor(4096, 1, 1);
  p.onaudioprocess = (e) => { if (ws.readyState !== 1 || window.PebbleMute) return; const f = e.inputBuffer.getChannelData(0), o = new Int16Array(f.length); for (let i = 0; i < f.length; i++) o[i] = Math.max(-1, Math.min(1, f[i])) * 32767; ws.send(o.buffer); };
  src.connect(p); p.connect(ctx.destination);
  ws.onmessage = (m) => { const r = JSON.parse(m.data); if (r.wake) new Audio("/audio/wake.wav").play(); if (r.say !== undefined) { window.PebbleMute = true; const a = new Audio(r.clip ? "/audio/" + r.clip + ".wav" : r.wav ? "data:audio/wav;base64," + r.wav : ""); const done = () => (window.PebbleMute = false); if (r.clip || r.wav) { a.onended = done; a.play().catch(done); } else done(); onReply && onReply(r); } };
} };
