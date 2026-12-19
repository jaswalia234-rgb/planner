# Voice P on the Mac: POST /say {"text": "..."} -> audio/wav. Chatterbox cloned from Edge Hollie (ref/hollie.wav), exaggeration 0.85, cfg 0.35, seed 0.
# Run on the Mac in a venv with chatterbox-tts: HF_HUB_DISABLE_XET=1 python p_server.py   (port 8790). The Pi listener calls it and falls back to recorded clips.
import io, os, torch, torchaudio as ta, perth
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
perth.PerthImplicitWatermarker = perth.DummyWatermarker
from chatterbox.tts import ChatterboxTTS
dev = "mps" if torch.backends.mps.is_available() else "cpu"
model = ChatterboxTTS.from_pretrained(device=dev)
REF = os.path.join(os.path.dirname(__file__), "ref", "hollie.wav")
class H(BaseHTTPRequestHandler):
    def do_POST(self):
        text = json.loads(self.rfile.read(int(self.headers.get("content-length", 0))))["text"][:300]
        torch.manual_seed(0)
        w = model.generate(text, audio_prompt_path=REF, exaggeration=0.85, cfg_weight=0.35)
        b = io.BytesIO(); ta.save(b, w.cpu(), model.sr, format="wav")
        self.send_response(200); self.send_header("content-type", "audio/wav"); self.end_headers(); self.wfile.write(b.getvalue())
    def log_message(self, *a): pass
ThreadingHTTPServer(("0.0.0.0", 8790), H).serve_forever()
