// node render.mjs 0.2 1.0 ...                draws those seconds into stills/
// node render.mjs --video [--jobs=4]         draws every frame into frames/, then silent.mp4
// Extra options for a quick look: --scale=.5 (smaller), --n=8 (short only: fewer light samples)
import { chromium } from 'playwright-core';
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { readdirSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.dirname(fileURLToPath(import.meta.url)), A = process.argv.slice(2), opt = (k, d) => A.find(a => a.startsWith(`--${k}=`))?.split('=')[1] ?? d;
const { format } = JSON.parse(await readFile(path.join(root, 'video.json'), 'utf8')), short = format === 'short';
const FPS = short ? 24 : 30, video = A.includes('--video'), scale = +opt('scale', 1), n = +opt('n', video ? 32 : 24), jobs = video ? +opt('jobs', short ? 3 : 4) : 1, out = path.join(root, video ? 'frames' : 'stills');
const end = JSON.parse(await readFile(path.join(root, 'cues.json'), 'utf8')).end;
const times = video ? Array.from({ length: Math.round(end * FPS) }, (_, i) => i / FPS) : A.filter(a => !a.startsWith('--')).map(Number);
if (!times.length || times.some(Number.isNaN)) throw Error('give the seconds to draw, or --video');
if (!(jobs >= 1 && scale > 0 && n >= 1)) throw Error('--jobs, --scale and --n must be numbers above 0');
await rm(out, { recursive: true, force: true }); await mkdir(out, { recursive: true });
const clipDir = path.join(root, 'clips'), clips = existsSync(clipDir) ? Object.fromEntries(readdirSync(clipDir).map(c => [c, readdirSync(path.join(clipDir, c)).length])) : {};
const types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.ttf': 'font/ttf' };
const gpu = { win32: ['--use-angle=d3d11'], darwin: ['--use-angle=metal'] }[process.platform] ?? [], start = Date.now(); let done = 0;
const launch = async () => { for (const channel of ['chrome', 'msedge']) try { return await chromium.launch({ channel, headless: true, args: [...gpu, '--enable-gpu', '--ignore-gpu-blocklist'] }); } catch (e) { if (channel === 'msedge') throw Error('Google Chrome or Microsoft Edge is needed to draw the pictures.\n' + e.message.slice(0, 400)); } };
async function work(job) {
  const b = await launch();
  try {
    const p = await b.newPage(), bad = []; p.on('console', m => m.type() === 'error' && bad.push(m.text().slice(0, 1500))); p.on('pageerror', e => bad.push(e.stack));
    const missing = []; await p.route('http://film.local/**', async r => { const f = path.join(root, decodeURIComponent(new URL(r.request().url()).pathname)); if (!f.startsWith(root + path.sep)) return r.abort(); try { await r.fulfill({ body: await readFile(f), contentType: types[path.extname(f).toLowerCase()] ?? 'application/octet-stream' }); } catch { if (!f.endsWith('favicon.ico')) missing.push(path.relative(root, f)); await r.fulfill({ status: 404 }); } });
    const check = () => { const e = bad.filter(e => !/404/.test(e)); if (e.length || missing.length) throw Error([...missing.map(m => 'missing file: ' + m), ...e].join('\n')); };
    await p.addInitScript(c => { window.CLIPS = c; }, clips);
    await p.goto(`http://film.local/index.html?scale=${scale}`); await p.waitForFunction(() => window.ready, null, { timeout: 45000 }).catch(() => { check(); throw Error('the page did not start'); });
    if (!job) await writeFile(path.join(root, 'shots.json'), JSON.stringify(await p.evaluate(() => window.shots ?? [])));
    for (let i = job; i < times.length; i += jobs) {
      const d = await p.evaluate(([t, n]) => picture(t, n), [times[i], n]); check();
      await writeFile(path.join(out, video ? `f${String(i).padStart(5, '0')}.jpg` : `t${times[i].toFixed(2).padStart(6, '0')}.jpg`), Buffer.from(d.split(',')[1], 'base64')); done++;
      if (video && done % 240 === 0) console.log(done, '/', times.length, ((Date.now() - start) / 1000).toFixed(0) + ' s');
    }
  } finally { await b.close(); }
}
await Promise.all(Array.from({ length: jobs }, (_, j) => work(j)));
console.log(done, 'pictures in', ((Date.now() - start) / 1000).toFixed(1), 's');
if (video) { const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(out, 'f%05d.jpg'), '-c:v', 'libx264', '-crf', '18', '-preset', 'veryfast', '-maxrate', '20M', '-bufsize', '40M', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(root, 'silent.mp4')], { stdio: 'inherit' }); if (r.status !== 0) throw Error('ffmpeg failed'); }
