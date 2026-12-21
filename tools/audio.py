"""Original synthesised soundtrack (no samples, no licences). Follows film.json."""
import json, os, wave
import numpy as np
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sr = 48000
film = json.load(open(R + '/film.json')); T = {}; t = 0
for s in film['scenes']: T[s['id']] = t; t += s['duration']
N = int(t * sr); x = np.arange(N) / sr; rng = np.random.default_rng(3)
def band(lo, hi, n=N):
    f = np.fft.rfftfreq(n, 1 / sr); S = np.fft.rfft(rng.standard_normal(n)); S *= 1 / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4); y = np.fft.irfft(S, n); return y / np.abs(y).max()
def add(m, y, at, g):
    i = int(at * sr); n = min(len(y), N - i)
    if n > 0: m[i:i + n] += y[:n] * g
out = []
for ch in (0, 1):
    m = band(120, 600) * .05 * (1 + .4 * np.sin(2 * np.pi * .13 * x + ch))              # night air
    for f, g in ((55, .10), (82.4, .06), (110.3, .045), (164.8, .02)):                    # low drone
        m += g * np.sin(2 * np.pi * (f + ch * .25) * x + ch) * (1 + .3 * np.sin(2 * np.pi * .09 * x + f))
    if '02-mapa' in T:
        n = int(.5 * sr); k = np.arange(n) / sr
        for i in range(3): add(m, np.sin(2 * np.pi * 880 * k) * np.exp(-k * 11), T['02-mapa'] + 1.5 + i * 1.8, .035)
    if '03-detonacija' in T:
        h = T['03-detonacija'] + 2.4                                                        # = HIT in the scene
        m *= 1 - .75 * np.exp(-((x - h) / .5) ** 2)                                         # quiet just before
        n = int(6 * sr); k = np.arange(n) / sr
        add(m, band(18, 130, n) * (1 - np.exp(-k * 22)) * np.exp(-k * .75), h + .6, 1.0)     # distant rumble, arrives after light
        add(m, np.sin(2 * np.pi * (34 + 24 * np.exp(-k * 3)) * k) * np.exp(-k * 1.5), h + .6, .55)
        add(m, band(200, 1200, n) * (1 - np.exp(-k * 8)) * np.exp(-k * 1.6), h + .7, .14)
    if '04-istraga' in T:
        n = int(5 * sr); k = np.arange(n) / sr
        for f in (220, 261.6, 329.6): add(m, np.sin(2 * np.pi * f * k + ch) * np.minimum(k / 1.5, 1), T['04-istraga'], .02)
    out.append(np.tanh(m * 1.1) * np.minimum(1, np.minimum(x / .8, (t - x) / 1.2)))
a = (np.stack(out, 1) / np.abs(out).max() * .85 * 32767).astype('<i2')
with wave.open(R + '/build/zvuk.wav', 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes(a.tobytes())
