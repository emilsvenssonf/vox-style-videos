"""python finish.py: silent.mp4 + sound.wav -> the finished video, then measures it. Exits with an error if something is wrong."""
import json, re, subprocess, sys
import numpy as np
V, C = json.load(open('video.json', encoding='utf-8')), json.load(open('cues.json', encoding='utf-8')); out = re.sub(r'[<>:"/\\|?*]', '', V['title']).strip() + '.mp4'; run = lambda *a: subprocess.run(a, capture_output=True, text=True, encoding='utf-8', errors='replace')
r = run('ffmpeg', '-y', '-v', 'error', '-i', 'silent.mp4', '-i', 'sound.wav', '-c:v', 'copy', '-af', 'loudnorm=I=-16:TP=-2:LRA=9', '-ar', '48000', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', out)
if r.returncode: raise SystemExit('ffmpeg failed\n' + r.stderr[:600])
s = {x['codec_type']: x for x in json.loads(run('ffprobe', '-v', 'error', '-show_streams', '-of', 'json', out).stdout)['streams']}; v = s['video']; dur = [float(s[k]['duration']) for k in ('video', 'audio')]; bad = []; want = (1080, 1920) if V['format'] == 'short' else (1920, 1080)
if (v['width'], v['height']) != want: bad.append(f"the picture is {v['width']}x{v['height']}, not {want[0]}x{want[1]}: render again without --scale")
if max(abs(d - C['end']) for d in dur) > .15: bad.append(f"picture {dur[0]:.2f} s, sound {dur[1]:.2f} s, plan {C['end']:.2f} s: render and mix again after the last change to cues.json")
e = run('ffmpeg', '-hide_banner', '-nostats', '-i', out, '-af', 'ebur128=peak=true', '-f', 'null', '-').stderr; loud = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', e)[-1]); peak = float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', e)[-1])
if peak > -1: bad.append(f'the sound peaks at {peak} dB, it should stay below -1')
if not -19 < loud < -13: bad.append(f'the sound is {loud} LUFS, it should be near -16')
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', out, '-vf', 'fps=4,scale=48:48', '-pix_fmt', 'gray', '-f', 'rawvideo', '-'], capture_output=True).stdout; f = np.frombuffer(raw, np.uint8).reshape(-1, 48 * 48).astype(float); flat = [i / 4 for i in range(len(f)) if f[i].std() < 2.5]; still = [i / 4 for i in range(4, len(f)) if np.abs(f[i] - f[i - 4]).mean() < .12]
if len(flat) > 2: bad.append(f'empty pictures near {flat[:6]} s')
if len(still) > 6: bad.append(f'nothing moves near {still[:6]} s')
if C['estimated']: bad.append('the times are still guesses: there is no real voice in it')
print(f"{out}: {dur[0]:.2f} s, {v['width']}x{v['height']}, {v['r_frame_rate']} fps, {loud} LUFS, peak {peak} dB")
for b in bad: print('!!', b)
sys.exit(bool(bad))
