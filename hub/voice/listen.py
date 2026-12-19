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
MAC_TTS = os.environ.get("MAC_TTS", "")  # e.g. http://jasmines-macbook-air.local:8790/say : voice P made on the Mac; empty or down = recorded clip instead
def speak(text):
    import base64
    if not MAC_TTS: return None
    r = urllib.request.Request(MAC_TTS, json.dumps({"text": text}).encode(), {"content-type": "application/json"})
    return base64.b64encode(urllib.request.urlopen(r, timeout=45).read()).decode()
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
                try: out["wav"] = await loop.run_in_executor(None, speak, out["say"])
                except Exception: pass
                if not out.get("wav"): out["clip"] = "15-huh"  # Mac off: recorded P line
            await ws.send(json.dumps({"heard": ask, **out}))
async def main():
    async with websockets.serve(handle, "0.0.0.0", int(os.environ.get("VPORT", 8788)), max_size=2**20): await asyncio.Future()
asyncio.run(main())
