# Pebble listener. Tablet streams 16 kHz mono int16 over websocket /ws; this finds speech, transcribes it
# (faster-whisper, free, offline), and if it starts with the wake word sends the rest to /api/brain.
# Replies {say, clip, face} as JSON on the same socket. Env: PASSCODE, BRAIN (default http://localhost:8787/api/brain), WAKE (default pebble).
import asyncio, json, os, re, ssl, urllib.request
import numpy as np, websockets
from faster_whisper import WhisperModel
BRAIN = os.environ.get("BRAIN", "http://localhost:8787/api/brain"); PASS = os.environ.get("PASSCODE", "")
WAKE = os.environ.get("WAKE", "pebble").lower(); SR = 16000
# peeble/pebbel/people-ish mishearings still count
WAKE_RE = re.compile(r"^\W*(hey |hi |ok |okay )?(pebble|pebbel|pebel|peble|pebbles|pebble's|pable|pabble|pebal|people|pibble)\b[,.!? ]*(.*)$", re.I | re.S)
model = WhisperModel(os.environ.get("STT", "tiny.en"), device="cpu", compute_type="int8")
def stt(a): return " ".join(s.text for s in model.transcribe(a, language="en", vad_filter=True, beam_size=1)[0]).strip()
def brain(text):
    r = urllib.request.Request(BRAIN, json.dumps({"text": text}).encode(), {"x-passcode": PASS, "content-type": "application/json"})
    return json.load(urllib.request.urlopen(r, timeout=120))
MAC_TTS = os.environ.get("MAC_TTS", "")  # voice P made on the Mac, e.g. http://192.168.1.248:8790/say
AUDIO = os.environ.get("AUDIO_DIR", os.path.expanduser("~/planner/hub/audio"))
import hashlib, subprocess
norm = lambda t: re.sub(r"[^a-z0-9 ]", "", t.lower()).strip()
def index():  # the 500+ recorded P lines: {"normalised text": "clip name"} written next to the clips
    try: return json.load(open(os.path.join(AUDIO, "phrases.json")))
    except Exception: return {}
def mac(text):
    r = urllib.request.Request(MAC_TTS, json.dumps({"text": text}).encode(), {"content-type": "application/json"})
    return urllib.request.urlopen(r, timeout=45).read()
def speak(text):
    """Order: saved P line (instant) -> Mac makes P and we save it -> different voice (espeak-ng). Returns {clip} or {wav b64} or {}."""
    import base64
    k = norm(text); known = index().get(k)
    if known and os.path.exists(os.path.join(AUDIO, known + ".wav")): return {"clip": known}
    c = "c_" + hashlib.sha1(k.encode()).hexdigest()[:12]
    if os.path.exists(os.path.join(AUDIO, c + ".wav")): return {"clip": c}
    if MAC_TTS:
        try:
            w = mac(text); open(os.path.join(AUDIO, c + ".wav"), "wb").write(w); return {"clip": c}  # saved for when the Mac is off
        except Exception: pass
    try:
        w = subprocess.run(["espeak-ng", "-v", "en-gb+f3", "-s", "160", "--stdout", text], capture_output=True, timeout=20).stdout
        return {"wav": base64.b64encode(w).decode(), "voice": "backup"} if w else {}
    except Exception: return {}
async def handle(ws):
    buf, quiet, talking = [], 0, False
    async for m in ws:
        if isinstance(m, str):
            if m == "mute": buf, talking = [], False
            continue
        a = np.frombuffer(m, np.int16).astype(np.float32) / 32768
        loud = np.sqrt((a ** 2).mean()) > 0.015
        if loud: talking, quiet = True, 0
        elif talking: quiet += len(a)
        if talking: buf.append(a)
        if talking and (quiet > SR * 0.9 or sum(map(len, buf)) > SR * 20):
            audio, buf, talking, quiet = np.concatenate(buf), [], False, 0
            if len(audio) < SR * 0.4: continue
            loop = asyncio.get_running_loop()
            text = await loop.run_in_executor(None, stt, audio)
            w = WAKE_RE.match(text)
            if not w: continue
            await ws.send(json.dumps({"wake": True}))
            ask = w.group(3).strip()
            if not ask: continue  # she said only the name: tablet chimes, her next sentence is heard as a command below
            try: out = await loop.run_in_executor(None, brain, ask)
            except Exception as e: out = {"say": "I can't think right now.", "clip": "15-huh", "error": str(e)}
            if out.get("say") and not out.get("clip"):
                try: out.update(await loop.run_in_executor(None, speak, out["say"]))
                except Exception: pass
                if not out.get("clip") and not out.get("wav"): out["clip"] = "15-huh"
            await ws.send(json.dumps({"heard": ask, **out}))
async def main():
    async with websockets.serve(handle, "0.0.0.0", int(os.environ.get("VPORT", 8788)), max_size=2**20): await asyncio.Future()
asyncio.run(main())
