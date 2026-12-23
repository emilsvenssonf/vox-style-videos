"""The voice. Lines come from script.txt (one spoken line per line), and every step ends in cues.json, the time of each word.
python voice.py estimate              no voice yet: guess the times, so the pictures can be built first
python voice.py takes RECORDING       a real recording (any format, retakes allowed): finds the last good take of every line -> voice/takes.json
python voice.py cut                   cuts voice/takes.json together -> voice/voice.wav + cues.json
python voice.py ready VOICE           a finished voiceover without retakes (Everygen): keeps its own pauses -> voice/voice.wav + cues.json
Pauses after a line: end it in script.txt with a number in square brackets, like  So why would anyone do that? [1.4]"""
import difflib, json, os, re, subprocess, sys, wave
import numpy as np
SR, HOLD, TAIL, GAP, PRE, POST = 48000, .35, 1.9, .3, .05, .1
sys.stdout.reconfigure(encoding='utf-8', errors='replace')
norm = lambda w: re.sub(r'[^a-z0-9]', '', w.lower())
def script():
    out = []
    for l in open('script.txt', encoding='utf-8'):
        l = l.strip()
        if not l: continue
        m = re.search(r'\[([\d.]+)\]\s*$', l); text = re.sub(r'\s*\[[\d.]+\]\s*$', '', l); out.append((text.split(), float(m[1]) if m else GAP))
    assert out, 'script.txt is empty'; return out
def save(words, end, estimated):
    for p, q in zip(words, words[1:]): assert q['a'] >= p['a'], f'"{q["w"]}" starts before "{p["w"]}"'
    json.dump(dict(estimated=estimated, end=round(end, 3), words=words), open('cues.json', 'w', encoding='utf-8'), ensure_ascii=False); print('cues.json:', len(words), 'words,', round(end, 2), 's,', 'ESTIMATED times' if estimated else 'real voice times')
    for s in range(words[-1]['s'] + 1): print(f'{s:2}', ' '.join(f"{w['w']} {w['a']:.2f}" for w in words if w['s'] == s))
def audio(path, *filters):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, *(['-af', ','.join(filters)] if filters else []), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True)
    if r.returncode: raise SystemExit('ffmpeg could not read ' + path + '\n' + r.stderr.decode(errors='replace')[:400])
    return np.frombuffer(r.stdout, '<f4').astype(np.float64)
def write(path, x):
    os.makedirs('voice', exist_ok=True); o = wave.open(path, 'wb'); o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR); o.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes()); o.close()

_model = None
def model():
    """faster-whisper: the big model on an NVIDIA card, else medium.en on the processor. Downloaded once (about 1.6 GB or 1.5 GB)."""
    global _model
    if _model: return _model
    from faster_whisper import WhisperModel
    def get(name, **k):
        try: return WhisperModel(name, local_files_only=True, **k)
        except Exception: print('downloading the speech model', name, '(only once)'); return WhisperModel(name, **k)
    def works(m): list(m.transcribe(np.zeros(16000, np.float32), language='en')[0]); return m
    try:
        import ctranslate2; assert ctranslate2.get_cuda_device_count(); _model = works(get('mobiuslabsgmbh/faster-whisper-large-v3-turbo', device='cuda', compute_type='float16'))
    except Exception: _model = get('medium.en', device='cpu', compute_type='int8', cpu_threads=min(16, os.cpu_count() or 4))
    return _model
def hear(x, start=0.):
    """Words in x as [start, end, word]."""
    from scipy.signal import resample_poly
    lead = 4000; y = resample_poly(x, 1, 3).astype(np.float32); y = np.concatenate([np.zeros(lead, np.float32), y / (np.abs(y).max() + 1e-9) * .9, np.zeros(8000, np.float32)])
    names = ' '.join(dict.fromkeys(w for l, _ in script() for w in l[1:] if w[:1].isupper() or w[:1].isdigit()))[:400]
    got = model().transcribe(y, language='en', word_timestamps=True, condition_on_previous_text=False, initial_prompt=names or None)[0]
    out = [[w.start - lead / 16000 + start, w.end - lead / 16000 + start, w.word.strip()] for s in got for w in s.words]; return [w for w in out if norm(w[2])]
def pieces(x, gap=.3):
    """Stretches of speech, split at silences. Each is heard on its own, because the speech model skips repeated sentences in one long file."""
    n = SR // 100; e = 20 * np.log10(np.sqrt((x[:len(x) // n * n].reshape(-1, n) ** 2).mean(1)) + 1e-7); on = e > max(np.percentile(e, 10) + 12, np.percentile(e, 95) - 38); out, i, g = [], 0, int(gap * 100)
    while i < len(on):
        if on[i]:
            j = i
            while j < len(on) and on[j:j + g].any(): j += 1
            while j > i and not on[j - 1]: j -= 1
            if j - i > 8: out.append((i / 100, j / 100))
            i = j
        i += 1
    return out
def breath(x, a, b):
    """Moves the edges of a take past breaths and mouth noise: anything well below the level of the words."""
    n = SR // 100; y = x[int(a * SR):int(b * SR)]; e = 20 * np.log10(np.sqrt((y[:len(y) // n * n].reshape(-1, n) ** 2).mean(1)) + 1e-7); on = np.convolve(e > np.percentile(e, 80) - 22, np.ones(6), 'valid') >= 5; i = np.flatnonzero(on)
    return (max(a, a + i[0] / 100 - .04), min(b, a + (i[-1] + 6) / 100 + .1)) if len(i) else (a, b)
def inside(words, a, b): return [[min(max(s, a), b), min(max(e, a), b), w] for s, e, w in words]      # the speech model sometimes starts a word before the sound does
def times(want, got, a, b):
    """Gives every script word a time. Letters are matched, not words, so "codename" still finds "code name". Words heard differently share the time between their neighbours."""
    flat, L = [], [norm(w) for w in want]
    for s, e, w in got: n = norm(w); flat += [(c, s + (e - s) * k / len(n), s + (e - s) * (k + 1) / len(n)) for k, c in enumerate(n)]
    own = [i for i, n in enumerate(L) for _ in n]; hit = [[] for _ in L]; T = [None] * len(L)
    for m in difflib.SequenceMatcher(None, ''.join(L), ''.join(c for c, *_ in flat), autojunk=False).get_matching_blocks():
        for k in range(m.size): hit[own[m.a + k]].append(flat[m.b + k])
    for i, h in enumerate(hit):
        if h and len(h) >= len(L[i]) * .6: T[i] = [h[0][1], h[-1][2]]
    i = 0
    while i < len(want):
        if T[i]: i += 1; continue
        j = i
        while j < len(want) and not T[j]: j += 1
        s, e = T[i - 1][1] if i else a, T[j][0] if j < len(want) else b; c = np.linspace(s, max(e, s + .05), j - i + 1); print('  no exact match, placed between its neighbours:', ' '.join(want[i:j]))
        for k in range(i, j): T[k] = [c[k - i], c[k - i + 1]]
        i = j
    T[0][0] = a; T[-1][1] = max(b, T[-1][0] + .05)
    for k in range(len(T)):
        if k: T[k][0] = max(T[k][0], T[k - 1][0] + .02)
        T[k][1] = max(T[k][1], T[k][0] + .05)
    return T
POLISH = 'acompressor=threshold=-24dB:ratio=2.5:attack=8:release=120:makeup=2,loudnorm=I=-15:TP=-1.5:LRA=7'

def estimate():
    t, words = HOLD, []
    for s, (line, gap) in enumerate(script()):
        for w in line:
            n = 13 if re.fullmatch(r'\D*\d{3,}\D*', w) else len(w); a = t; t += .1 + n * .042; words.append(dict(s=s, w=w, a=round(a, 3), b=round(t, 3)))
            if re.search(r'[,;:.?!]["”]?$', w) and w is not line[-1]: t += .14
        t += gap
    save(words, words[-1]['b'] + TAIL, True)
def takes(path):
    x = audio(path, 'highpass=f=75'); P = pieces(x); print(len(P), 'stretches of speech,', round(len(x) / SR, 1), 's'); heard = []
    for i, (a, b) in enumerate(P):
        heard += [w + [i] for w in inside(hear(x[int(max(0, a - .08) * SR):int((b + .15) * SR)], max(0, a - .08)), a, b)]
    H, L, out, floor = [norm(h[2]) for h in heard], script(), [], 0
    for s, (line, gap) in enumerate(L):
        want = [norm(w) for w in line if norm(w)]; best = []
        for i in range(floor, len(H)):
            for n in range(max(1, len(want) - 3), len(want) + 4):
                if i + n > len(H): break
                r = difflib.SequenceMatcher(None, ''.join(want), ''.join(H[i:i + n]), autojunk=False).ratio()
                if r > .7: best.append((r, i, n))
        if not best: print(f'!! line {s} not found: {" ".join(line)}'); out.append(dict(line=s, start=None, end=None, gap=gap, score=0, script=' '.join(line), heard='')); continue
        top = max(r for r, *_ in best); late = max(i for r, i, n in best if r >= max(.8, top - .06) or r == top); r, i, n = max(b for b in best if abs(b[1] - late) <= 2)      # the last good take wins
        a, b = heard[i][0], heard[i + n - 1][1]; pa, pb = P[heard[i][3]], P[heard[i + n - 1][3]]
        if i == 0 or heard[i - 1][3] != heard[i][3]: a = pa[0]                       # the silence is a better edge than the speech model's guess
        if i + n == len(H) or heard[i + n][3] != heard[i + n - 1][3]: b = pb[1]
        a, b = breath(x, a, b); out.append(dict(line=s, start=round(a, 3), end=round(b, 3), gap=gap, score=round(r, 2), script=' '.join(line), heard=' '.join(h[2] for h in heard[i:i + n]))); floor = i + n
    json.dump(dict(recording=os.path.abspath(path), takes=out), open_voice('takes.json'), indent=1, ensure_ascii=False)
    for t in out: print(f"{t['line']:2} {t['start']}-{t['end']} {t['score']}{'  <- CHECK' if t['score'] < .95 else ''}  {t['heard']}")
    print('voice/takes.json written. Change start, end or gap there if a take is wrong, then: python voice.py cut')
def open_voice(n): os.makedirs('voice', exist_ok=True); return open('voice/' + n, 'w', encoding='utf-8')
def cut():
    d = json.load(open('voice/takes.json', encoding='utf-8')); T, L = d['takes'], script(); bad = [t['line'] for t in T if t['start'] is None]; assert not bad, f'no take for line {bad}: record it, or change script.txt to what was said'
    assert [t['script'] for t in T] == [' '.join(l) for l, _ in L], 'script.txt changed after the takes were found: run takes again'
    x = audio(d['recording'], 'highpass=f=75'); level = lambda y: np.sqrt((y[np.abs(y) > np.abs(y).max() * .03] ** 2).mean()); parts = [x[int(max(0, t['start'] - PRE) * SR):int((t['end'] + POST) * SR)].copy() for t in T]; goal = np.median([level(p) for p in parts])
    out, spans, t = np.zeros(int((sum(q['end'] - q['start'] + q['gap'] for q in T) + HOLD + TAIL + 1) * SR)), [], HOLD
    for q, p in zip(T, parts):
        n = int(.03 * SR); p[:n] *= np.linspace(0, 1, n); p[-n:] *= np.linspace(1, 0, n); i = int((t - PRE) * SR); out[i:i + len(p)] += p * np.clip(goal / level(p), .5, 2); spans.append((t, t + q['end'] - q['start'])); t = spans[-1][1] + q['gap']
    end = spans[-1][1] + TAIL; finish(out[:int(end * SR)], spans, end)
def finish(x, spans, end):
    write('voice/raw_cut.wav', x); y = audio('voice/raw_cut.wav', POLISH); os.remove('voice/raw_cut.wav'); y = np.pad(y, (0, max(0, int(end * SR) - len(y))))[:int(end * SR)]; write('voice/voice.wav', y); words = []
    for s, ((line, _), (a, b)) in enumerate(zip(script(), spans)):
        lo = max(0, a - .12); got = [g for g in hear(y[int(lo * SR):int((b + .12) * SR)], lo)]; words += [dict(s=s, w=w, a=round(float(p), 3), b=round(float(q), 3)) for w, (p, q) in zip(line, times(line, got, a, b))]
    save(words, end, False)
def ready(path):
    x = audio(path, 'highpass=f=75'); L = script(); got = []
    for a, b in pieces(x): got += inside(hear(x[int(max(0, a - .08) * SR):int((b + .15) * SR)], max(0, a - .08)), a, b)
    if not got: raise SystemExit('no speech found in ' + path)
    flat = [w for l, _ in L for w in l]; T = times(flat, got, got[0][0], got[-1][1]); spans, i = [], 0
    for l, _ in L: spans.append((T[i][0], T[i + len(l) - 1][1])); i += len(l)
    said = difflib.SequenceMatcher(None, [norm(w) for w in flat], [norm(g[2]) for g in got], autojunk=False).ratio(); print('the voice matches the script:', f'{said:.0%}', '' if said > .9 else ' <- CHECK: listen to it, or change script.txt to what is said')
    out, new, t = np.zeros(len(x) + int((HOLD + TAIL + sum(g for _, g in L) + 1) * SR)), [], HOLD         # own pauses kept, longer ones added where script.txt asks
    for k, (a, b) in enumerate(spans):
        nxt = spans[k + 1][0] if k + 1 < len(L) else min(len(x) / SR, b + .3); own = nxt - b; seg = x[int(a * SR) - (int(PRE * SR) if a > PRE else 0):int((b + min(own, .25)) * SR)].copy(); m = int(.008 * SR); seg[:m] *= np.linspace(0, 1, m); seg[-m:] *= np.linspace(1, 0, m); i = int(t * SR) - (int(PRE * SR) if a > PRE else 0); out[i:i + len(seg)] += seg; new.append((t, t + b - a)); t += b - a + max(own if own < 1 else .5, L[k][1])
    end = new[-1][1] + TAIL; finish(out[:int(end * SR)], new, end)
if __name__ == '__main__':
    a = sys.argv[1:]
    if a[:1] == ['estimate']: estimate()
    elif a[:1] == ['takes'] and len(a) == 2: takes(a[1])
    elif a[:1] == ['cut']: cut()
    elif a[:1] == ['ready'] and len(a) == 2: ready(a[1])
    else: raise SystemExit(__doc__)
