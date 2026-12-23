"""The sound library. sounds.py in the project does `from sound import *`, lists its sounds, then calls mix().
Every sound is made here from noise and tones, so there is nothing to license. Times come from cues.json and shots.json, never typed in by hand."""
import json, os, subprocess, wave
import numpy as np
from scipy.signal import butter, sosfilt
SR = 48000; C = json.load(open('cues.json', encoding='utf-8')); END = C['end']; N = int(END * SR); R = np.random.default_rng(7); fx = np.zeros(N); _tunes = []
S = (json.load(open('shots.json')) if os.path.exists('shots.json') else []) + [END]     # documentary: start of every shot, then the end
def at(line, word, side='a'):
    """When a word of script line `line` is said. side 'a' = starts, 'b' = ends."""
    for c in C['words']:
        if c['s'] == line and c['w'].lower().lstrip('"“\'‘').startswith(word.lower()): return c[side]
    raise SystemExit(f'sounds.py: no word "{word}" in line {line}')
def noise(sec, lo, hi): return sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), R.standard_normal(max(1, int(sec * SR))))
def tt(x): return np.arange(len(x)) / SR
def put(t, x, vol):
    i = max(0, int(t * SR)); x = x[:max(0, N - i)]
    if len(x): fx[i:i + len(x)] += x / (np.abs(x).max() + 1e-9) * vol
# paper and desk
def slap(t, vol=.5, size=1.0): x = noise(.22, 250, 5200); x *= np.exp(-tt(x) * 34); b = np.sin(2 * np.pi * (95 / size) * tt(x)) * np.exp(-tt(x) * 30); put(t + .1, x / np.abs(x).max() * .8 + b * .7, vol)   # a paper lands .1 s after it starts to fall
def paper(t, vol=.4): x = noise(.24, 300, 5200); x *= np.exp(-tt(x) * 28); b = np.sin(2 * np.pi * 88 * tt(x)) * np.exp(-tt(x) * 28); put(t, x / np.abs(x).max() * .8 + b * .7, vol)                             # the same, right now
def slide(t, sec=.35, vol=.22): x = noise(sec, 900, 6500); x *= np.sin(np.pi * np.clip(tt(x) / sec, 0, 1)) ** 1.3 * (1 + .35 * np.sin(2 * np.pi * 23 * tt(x))); put(t, x, vol)                              # paper over paper
def pencil(t0, t1, vol=.22, strokes=3): x = noise(t1 - t0, 1800, 7800); k = tt(x); put(t0, x * (.35 + .65 * np.abs(np.sin(np.pi * strokes * k))) * np.minimum(1, k * 20) * np.minimum(1, (t1 - t0 - k) * 20), vol)
def marker(t0, t1, vol=.22): x = noise(t1 - t0, 1500, 6000); k = tt(x); sq = np.sin(2 * np.pi * (1150 + 160 * np.sin(2 * np.pi * 7 * k)) * k) * .12 * np.abs(x).max(); put(t0, (x + sq) * (.6 + .4 * np.sin(2 * np.pi * 11 * k)) * np.minimum(1, k * 25) * np.minimum(1, (t1 - t0 - k) * 25), vol)   # felt tip
# air, light, weight
def whoosh(t, sec=.5, vol=.3, lo=200, hi=2200): x = noise(sec, lo, hi); put(t, x * np.sin(np.pi * np.clip(tt(x) / sec, 0, 1) ** 1.4) ** 2, vol)
def shimmer(t, sec, vol=.2): x = noise(sec, 5200, 11500); k = tt(x) / sec; put(t, x * np.sin(np.pi * np.clip(k, 0, 1)) ** 1.5 * (.55 + .45 * np.sin(2 * np.pi * 15 * tt(x))), vol)
def boom(t, sec=1.8, vol=.8): k = np.arange(int(sec * SR)) / SR; low = np.sin(2 * np.pi * np.cumsum(38 + 45 * np.exp(-k * 7)) / SR) * np.exp(-k * 2.6); r = noise(sec, 40, 900) * np.exp(-k * 2.2); put(t, low + r / np.abs(r).max() * .75, vol)
def rumble(t, sec, vol=.26): x = noise(sec, 50, 1300); k = tt(x) / sec; put(t, x * k ** .7 * np.minimum(1, (1 - k) * 12), vol)                  # an engine, growing
# old machines
def click(t, vol=.3): x = noise(.05, 900, 5000); put(t, x * np.exp(-tt(x) * 120), vol); y = noise(.06, 150, 900); put(t + .035, y * np.exp(-tt(y) * 90), vol)
def static(t, sec=.16, vol=.16): x = noise(sec, 700, 9000); put(t, x * np.exp(-tt(x) * 11), vol)
def projector(a, b, vol=.028): x = noise(b - a, 700, 4200); k = tt(x); put(a, x * (.15 + np.exp(-((k * 24) % 1) * 9)) * np.minimum(1, k * 20) * np.minimum(1, (k[-1] - k) * 20), vol)
def beeps(t0, t1, vol=.13):                                                                                                                      # a tone on an old radio
    h = noise(t1 - t0, 500, 3200); put(t0, h * np.minimum(1, tt(h) * 8) * np.minimum(1, (t1 - t0 - tt(h)) * 5), vol * .16); t = t0 + .05
    while t + .28 < t1: k = np.arange(int(.28 * SR)) / SR; put(t, np.sin(2 * np.pi * 1040 * k) * np.minimum(1, k * 150) * np.minimum(1, (.28 - k) * 150), vol); t += .56
def room(vol=.012): x = noise(END + .1, 90, 700)[:N]; fx[:] += x / np.abs(x).max() * vol
def tune(src, t0=0, t1=END, fade=.5, gain=1.0): _tunes.append((src, t0, t1, fade, gain))    # music.mp3 from its second src, heard from t0 to t1. Call it again to stop, skip and restart the music with the story

def mix(under=12, duck=5, effects=.36):
    """sound.wav = voice + sounds + music. The music sits `under` dB below the voice in pauses and `duck` dB lower while someone talks."""
    v = np.zeros(N); loud = .1; talk = np.zeros(N); est = C['estimated']
    if os.path.exists('voice/voice.wav') and not est:
        f = wave.open('voice/voice.wav'); assert (f.getsampwidth(), f.getnchannels(), f.getframerate()) == (2, 1, SR), 'voice.wav must be 48 kHz mono 16-bit: make it with voice.py'
        x = np.frombuffer(f.readframes(f.getnframes()), '<i2')[:N] / 32768; v[:len(x)] = x; v *= .85 / np.abs(v).max(); loud = np.sqrt((v[np.abs(v) > .017] ** 2).mean())
        for c in C['words']: talk[int(max(0, c['a'] - .1) * SR):int((c['b'] + .15) * SR)] = 1
    else: print('no real voice yet: only sounds and music')
    talk = np.convolve(talk[::480], np.hanning(28) / np.hanning(28).sum(), 'same'); talk = np.interp(np.arange(N), np.arange(len(talk)) * 480, talk); m = np.zeros((2, N))
    if os.path.exists('music.mp3'):
        M = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', 'music.mp3', '-af', 'highpass=f=50,equalizer=f=2200:t=q:w=0.9:g=-4.5', '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, '<f4').reshape(-1, 2).T; M = M / np.sqrt((M ** 2).mean())
        for src, t0, t1, fade, gain in _tunes or [(0, 0, END, .6, 1.0)]:
            n = min(int((t1 - t0) * SR), M.shape[1] - int(src * SR), N - int(t0 * SR)); assert n > 0, f'the music has nothing at second {src}'
            if n < int((t1 - t0) * SR) - SR // 10: print(f'!! the music ends {t1 - t0 - n / SR:.1f} s too early')
            k = np.arange(n) / SR; m[:, int(t0 * SR):int(t0 * SR) + n] += M[:, int(src * SR):int(src * SR) + n] * np.minimum(1, k / .01) * np.minimum(1, (k[-1] - k) / fade) * gain
    else: print('no music.mp3: only voice and sounds')
    rest = np.stack([fx * effects * (1 - .3 * talk)] * 2) + m * loud * 10 ** ((-under - duck * talk) / 20); y = np.tanh((np.stack([v, v]) + rest) * 1.02) * .9; assert np.isfinite(y).all()
    o = wave.open('sound.wav', 'wb'); o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR); o.writeframes((y.T * 32767).astype('<i2').tobytes()); o.close(); w = talk > .9; d = lambda q: 20 * np.log10(np.sqrt((q ** 2).mean()) + 1e-9)
    print('sound.wav', round(END, 2), 's' + (f'; the voice is {d(v[w]) - d(rest[0][w]):.1f} dB louder than everything else while talking' if w.any() else ''))
