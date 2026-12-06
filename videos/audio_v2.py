"""SFX track for V2: whoosh on every saw swing, metallic cut on splits, glass burst at the break."""
import sys, json, random, wave
import numpy as np
from scipy.signal import butter, sosfilt

ev = json.load(open(sys.argv[1])); out = sys.argv[2]
SR = 48000; dur = ev["duration"] + 0.3; N = int(SR * dur)
L = np.zeros(N); Rr = np.zeros(N)
rng = np.random.default_rng(4); random.seed(4)

def put(sig, t0, gain, pan=0.0):
    i = int(t0 * SR)
    if i >= N or i < 0: return
    j = min(N, i + len(sig)); s = sig[:j - i] * gain
    L[i:j] += s * np.sqrt((1 - pan) / 2); Rr[i:j] += s * np.sqrt((1 + pan) / 2)

def bp(x, lo, hi, order=2): return sosfilt(butter(order, [lo, hi], btype="band", fs=SR, output="sos"), x)
def hp(x, f): return sosfilt(butter(2, f, btype="high", fs=SR, output="sos"), x)
def lp(x, f): return sosfilt(butter(2, f, btype="low", fs=SR, output="sos"), x)

# whoosh: noise through two bands crossfaded, bell envelope
def whoosh(length=0.55):
    n = int(length * SR); x = rng.standard_normal(n)
    lo, hi = bp(x, 250, 900), bp(x, 900, 3500)
    tt = np.linspace(0, 1, n); env = np.sin(np.pi * tt) ** 2
    mix = lo * (1 - tt) + hi * np.sin(np.pi * tt)
    return mix * env / (np.abs(mix).max() + 1e-9)
WH = [whoosh(random.uniform(0.45, 0.6)) for _ in range(4)]

def tink(f, dec=0.06, n_s=0.12):
    n = int(n_s * SR); tt = np.arange(n) / SR
    s = sum(a * np.sin(2 * np.pi * f * m * tt + random.random() * 6) * np.exp(-tt / (dec / (1 + m * 0.3)))
            for m, a in ((1, 1), (2.76, 0.5), (5.4, 0.25), (8.9, 0.12)))
    click = hp(rng.standard_normal(n), 4000) * np.exp(-tt / 0.004) * 0.5
    return (s + click) * np.minimum(tt / 0.0008, 1)

def cut():
    f = random.uniform(1500, 2600)
    return tink(f, 0.045) + 0.6 * bp(rng.standard_normal(int(0.12 * SR)), 2000, 6000) * np.exp(-np.arange(int(0.12 * SR)) / SR / 0.012)
CUTS = [cut() for _ in range(12)]

P, end = ev["period"], ev["duration"]
sh = ev["shatter"]
# whoosh at each pass through the centre (max speed)
k = 1
while k * P / 2 < end - 0.3:
    tc = k * P / 2
    g = 0.30 if tc < sh else 0.22
    put(WH[k % 4], tc - 0.27, g, pan=0.35 if k % 2 else -0.35)
    k += 1

# start ding
n = int(1.6 * SR); tt = np.arange(n) / SR
ding = sum(a * np.sin(2 * np.pi * 1046.5 * m * tt) * np.exp(-tt / (0.6 / m)) for m, a in ((1, 1), (2, 0.35), (3.01, 0.2)))
put(ding, 0.05, 0.35)

# cuts, rate limited (max ~22/s), quieter when dense
cuts = sorted(e[1] for e in ev["events"] if e[0] == "cut" and e[1] < sh)
slot = {}
for tc in cuts: slot.setdefault(int(tc * 14), []).append(tc)
for s_, ts in slot.items():
    tc = ts[0]
    g = 0.45 * max(0.32, 1 - max(0, tc - 25) / 28)
    put(random.choice(CUTS), tc, g, pan=random.uniform(-0.5, 0.5))

# rising tension during the shake
shake = ev["shake"]; n = int((sh - shake) * SR); tt = np.arange(n) / SR; T = sh - shake
rumble = lp(rng.standard_normal(n), 180) * (tt / T) ** 1.5 * 3
creak = np.sin(2 * np.pi * (90 + 60 * (tt / T) ** 2) * tt) * (tt / T) ** 2 * 0.4
put(rumble + creak, shake, 0.6)

# break: boom + glass burst + scattered tinkles
n = int(2.8 * SR); tt = np.arange(n) / SR
boom = np.sin(2 * np.pi * (38 + 80 * np.exp(-tt / 0.08)) * tt) * np.exp(-tt / 0.55)
crash = hp(rng.standard_normal(n), 1800) * np.exp(-tt / 0.35) * 0.8 + bp(rng.standard_normal(n), 300, 1500) * np.exp(-tt / 0.12) * 0.7
put(boom, sh, 0.9); put(crash, sh, 0.55)
for i in range(90):
    d = abs(rng.exponential(0.45))
    if d < 2.6: put(tink(random.uniform(2800, 7500), 0.05, 0.15), sh + d, random.uniform(0.08, 0.22) * np.exp(-d / 1.5), pan=random.uniform(-0.8, 0.8))
# ball cascade patter after the break
for i in range(260):
    d = 0.2 + rng.exponential(0.9)
    if d < 4.5: put(tink(random.uniform(700, 1400), 0.02, 0.06), sh + d, random.uniform(0.03, 0.09) * np.exp(-d / 2), pan=random.uniform(-0.9, 0.9))

st = np.stack([L, Rr], 1)
st = np.tanh(st * 1.4) / np.tanh(1.4)
st *= 0.89 / np.abs(st).max()
pcm = (st * 32767).astype(np.int16)
with wave.open(out, "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print("ok", round(dur, 2))
