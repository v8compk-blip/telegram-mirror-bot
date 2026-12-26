"""Script -> per-scene Urdu TTS (Edge neural voice), word timings, mouth envelope, SFX, final mix.
Writes public/voice_mix.wav and src/timeline.json.   python3 pipeline/build_audio.py"""
import asyncio, json, os, ssl, subprocess, random, re, sys, wave
import numpy as np
import edge_tts, edge_tts.network as _n, edge_tts.communicate as _c
from scipy.signal import butter, sosfilt

# the agent proxy re-signs TLS: trust its CA (no-op elsewhere if the file is absent)
if os.path.exists("/root/.ccr/ca-bundle.crt"):
    _ctx = ssl.create_default_context(cafile="/root/.ccr/ca-bundle.crt"); _n.SSL_CTX = _ctx; _c.SSL_CTX = _ctx

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# usage: build_audio.py [name]  -> pipeline/<name>.json, public/<name>_mix.wav, src/<name>_timeline.json
NAME = sys.argv[1] if len(sys.argv) > 1 else None
CACHE = os.path.join(ROOT, "pipeline", "cache", *( [NAME] if NAME else [])); os.makedirs(CACHE, exist_ok=True)
S = json.load(open(os.path.join(ROOT, "pipeline", f"{NAME or 'script'}.json")))
WAV = os.path.join(ROOT, "public", f"{NAME}_mix.wav" if NAME else "voice_mix.wav")
TL = os.path.join(ROOT, "src", f"{NAME}_timeline.json" if NAME else "timeline.json")
SR, FPS, LEAD, TAIL = 48000, 30, 0.35, 1.2
random.seed(3); rng = np.random.default_rng(3)

async def tts(text, path):
    words = []
    comm = edge_tts.Communicate(text, S["voice"], rate=S["rate"], pitch=S["pitch"], boundary="WordBoundary")
    with open(path, "wb") as f:
        async for ch in comm.stream():
            if ch["type"] == "audio": f.write(ch["data"])
            elif ch["type"] == "WordBoundary":
                words.append(dict(t=ch["offset"] / 1e7, d=ch["duration"] / 1e7, w=ch["text"]))
    return words

def decode(path):
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(pcm, np.float32).copy()

def trim(x, thr=0.006):
    idx = np.where(np.abs(x) > thr)[0]
    if len(idx) == 0: return x, 0.0
    a, b = max(0, idx[0] - int(0.02 * SR)), min(len(x), idx[-1] + int(0.06 * SR))
    return x[a:b], a / SR

def map_words(roman, urdu_bounds, dur):
    """roman words with start/end (s, scene-relative). 1:1 when counts match, else by character length."""
    rw = roman.split()
    if len(urdu_bounds) == len(rw):
        out = []
        for i, w in enumerate(rw):
            st = urdu_bounds[i]["t"]; en = urdu_bounds[i + 1]["t"] if i + 1 < len(rw) else dur
            out.append(dict(w=w, s=st, e=min(en, st + urdu_bounds[i]["d"] + 0.25)))
        return out, "exact"
    st0 = urdu_bounds[0]["t"] if urdu_bounds else 0.0
    en0 = urdu_bounds[-1]["t"] + urdu_bounds[-1]["d"] if urdu_bounds else dur
    L = [len(re.sub(r"[^\w]", "", w)) + 1 for w in rw]; tot = sum(L); t = st0; out = []
    for w, l in zip(rw, L):
        d = (en0 - st0) * l / tot; out.append(dict(w=w, s=t, e=t + d)); t += d
    return out, "proportional"

# ---------------------------------------------------------------- voice
scenes, voice_parts, t = [], [], LEAD
for i, sc in enumerate(S["scenes"]):
    mp3 = os.path.join(CACHE, f"{i:02d}_{sc['id']}.mp3"); js = mp3 + ".json"
    key = dict(text=sc["urdu"], voice=S["voice"], rate=S["rate"], pitch=S["pitch"])
    if os.path.exists(js) and json.load(open(js)).get("key") == key:
        bounds = json.load(open(js))["words"]
    else:
        bounds = asyncio.run(tts(sc["urdu"], mp3)); json.dump(dict(key=key, words=bounds), open(js, "w"), ensure_ascii=False)
    x, off = trim(decode(mp3))
    for b in bounds: b["t"] = max(0.0, b["t"] - off)
    dur = len(x) / SR
    words, how = map_words(sc["roman"], bounds, dur)
    scenes.append(dict(id=sc["id"], start=t, voiceDur=dur, words=[dict(w=w["w"], s=t + w["s"], e=t + w["e"]) for w in words]))
    voice_parts.append((t, x))
    print(f"{sc['id']:10} {t:6.2f}s  {dur:4.2f}s  words {len(sc['roman'].split())}/{len(bounds)} {how}")
    t += dur + S["gap"]
total = t + TAIL
# scene windows: each scene lasts until the next one starts (first starts at 0)
for i, s in enumerate(scenes):
    s["from"] = 0.0 if i == 0 else s["start"] - 0.12
    s["to"] = scenes[i + 1]["start"] - 0.12 if i + 1 < len(scenes) else total

N = int(total * SR) + SR
voice = np.zeros(N)
for st, x in voice_parts:
    i = int(st * SR); voice[i:i + len(x)] += x

# mouth openness per frame (0..1)
nf = int(np.ceil(total * FPS)); hop = SR // FPS
env = np.array([np.sqrt(np.mean(voice[k * hop:(k + 1) * hop] ** 2) + 1e-12) for k in range(nf)])
env = np.clip(env / (np.percentile(env[env > 1e-4], 95) + 1e-9), 0, 1)
env = np.convolve(env, [0.25, 0.5, 0.25], mode="same")

# ---------------------------------------------------------------- SFX
def put(buf, sig, t0, g):
    i = int(t0 * SR)
    if 0 <= i < len(buf): j = min(len(buf), i + len(sig)); buf[i:j] += sig[:j - i] * g
def bp(x, lo, hi): return sosfilt(butter(2, [lo, hi], btype="band", fs=SR, output="sos"), x)
def ding(f=1318.5):
    n = int(0.7 * SR); tt = np.arange(n) / SR
    return sum(a * np.sin(2 * np.pi * f * m * tt) * np.exp(-tt / (0.35 / m)) for m, a in ((1, 1), (2.01, 0.3), (3.0, 0.12))) * np.minimum(tt / 0.002, 1)
def pop():
    n = int(0.09 * SR); tt = np.arange(n) / SR; f = 520 + 900 * np.exp(-tt / 0.02)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / 0.03)
def whoosh(L=0.4):
    n = int(L * SR); x = rng.standard_normal(n); tt = np.linspace(0, 1, n)
    return (bp(x, 300, 1200) * (1 - tt) + bp(x, 1200, 5000) * tt) * np.sin(np.pi * tt) ** 2 * 0.6
def tick():
    n = int(0.05 * SR); tt = np.arange(n) / SR
    return np.sin(2 * np.pi * 2400 * tt) * np.exp(-tt / 0.012)
def boom():
    n = int(1.0 * SR); tt = np.arange(n) / SR
    return np.sin(2 * np.pi * (45 + 70 * np.exp(-tt / 0.06)) * tt) * np.exp(-tt / 0.35)

sfx = np.zeros(N); events = []
for i, s in enumerate(scenes):
    if i > 0: put(sfx, whoosh(), s["from"] - 0.15, 0.18); events.append(("whoosh", s["from"]))
    put(sfx, ding(random.choice([1174.7, 1318.5, 1568.0])), s["from"] + 0.12, 0.10)
    for w in s["words"]:
        if w["w"].strip(",.!?") in [h.strip(",.!?") for h in S["highlight"]]:
            put(sfx, pop(), w["s"], 0.16); events.append(("pop", w["s"]))
    if s["id"] == S.get("boom", "rehook"): put(sfx, boom(), s["start"] - 0.05, 0.35)
    if s["id"] in S.get("ticks", ["scan", "edit", "week"]):   # ticks while counters run
        for k in range(12): put(sfx, tick(), s["start"] + 0.3 + k * 0.16, 0.05)

mix = voice * 1.0 + sfx
mix = mix[: int(total * SR)]
mix *= 0.89 / (np.abs(mix).max() + 1e-9)
pcm = (np.clip(mix, -1, 1) * 32767).astype(np.int16)
with wave.open(WAV, "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())

json.dump(dict(fps=FPS, durationInFrames=nf, total=total, scenes=scenes, mouth=[round(float(v), 3) for v in env],
               highlight=S["highlight"]), open(TL, "w"), ensure_ascii=False)
print("total", round(total, 2), "s,", nf, "frames")
