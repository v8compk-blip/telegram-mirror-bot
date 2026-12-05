"""Synthesize soundtrack: pops on every split + simple electronic beat + crash at shatter."""
import sys, json, random, wave
import numpy as np

d = json.load(open(sys.argv[1])); out = sys.argv[2]
SR = 44100
dur = d["duration"] + 0.5
N = int(SR * dur)
mix = np.zeros(N)
random.seed(1)

def env(n, a, dec):
    t = np.arange(n) / SR
    return np.minimum(t / a, 1) * np.exp(-t / dec)

def put(sig, t0, gain):
    i = int(t0 * SR)
    if i >= N: return
    j = min(N, i + len(sig)); mix[i:j] += sig[:j - i] * gain

# --- pops
PENTA = [0, 2, 4, 7, 9]
def note(k):  # k = scale index
    return 523.25 * 2 ** ((12 * (k // 5) + PENTA[k % 5]) / 12)
pops = {}
def pop(f):
    if f not in pops:
        n = int(0.09 * SR); t = np.arange(n) / SR
        s = np.sin(2 * np.pi * f * t * (1 + 0.15 * np.exp(-t / 0.01)))
        s += 0.3 * np.sin(4 * np.pi * f * t)
        pops[f] = s * env(n, 0.001, 0.025)
    return pops[f]

ev = [e for e in d["events"] if e[1] > 0]
last = -1; bucket = {}
for t, n in ev:
    b = int(t * 40)  # at most ~40 pops/sec
    bucket.setdefault(b, []).append(n)
for b, ns in bucket.items():
    n = ns[-1]
    k = random.randrange(0, 10) + min(5, int(np.log2(n + 1) / 2))
    density = len(ns)
    put(pop(round(note(k), 1)), b / 40 + random.uniform(0, 0.02), 0.22 * min(1.6, 1 + 0.1 * density))

# --- beat (122 bpm), intensity rises with time
bpm = 122; beat = 60 / bpm
end_music = d["shatter"]
def kick():
    n = int(0.25 * SR); t = np.arange(n) / SR
    return np.sin(2 * np.pi * (50 + 90 * np.exp(-t / 0.03)) * t) * env(n, 0.001, 0.09)
def hat():
    n = int(0.05 * SR); return np.random.randn(n) * env(n, 0.0005, 0.012)
def bass(f, L):
    n = int(L * SR); t = np.arange(n) / SR
    s = np.sign(np.sin(2 * np.pi * f * t)) * 0.5 + np.sin(2 * np.pi * f * t)
    return s * env(n, 0.005, L * 0.5)
K, Hh = kick(), hat()
roots = [55.0, 55.0, 43.65, 49.0]  # A A F G
i = 0; t = 0.0
while t < end_music:
    prog = t / end_music
    bar = int(i // 4)
    if t > 1.5:
        put(K, t, 0.5)
    if prog > 0.25:
        put(Hh, t + beat / 2, 0.12)
    if prog > 0.5:
        put(Hh, t + beat / 4, 0.06); put(Hh, t + 3 * beat / 4, 0.06)
    put(bass(roots[bar % 4] * 2, beat * 0.9), t, 0.10 + 0.08 * prog)
    i += 1; t += beat
# riser during "full"
fl = d["full"]; L = end_music - fl
n = int(L * SR); tt = np.arange(n) / SR
riser = np.random.randn(n) * (tt / L) ** 2 * 0.25 + np.sin(2 * np.pi * (200 + 900 * (tt / L) ** 2) * tt) * (tt / L) * 0.2
put(riser, fl, 1.0)
# crash + boom at shatter
n = int(2.5 * SR); tt = np.arange(n) / SR
crash = np.random.randn(n) * np.exp(-tt / 0.6) * 0.6 + np.sin(2 * np.pi * (40 + 60 * np.exp(-tt / 0.1)) * tt) * np.exp(-tt / 0.5) * 0.9
put(crash, end_music, 1.0)
for k in range(30):  # glassy tinkles
    put(pop(round(note(random.randrange(5, 18)), 1)), end_music + random.uniform(0.05, 2.5), 0.15)

mix = np.tanh(mix * 1.1) * 0.9
pcm = (mix * 32767).astype(np.int16)
with wave.open(out, "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print("ok", dur)
