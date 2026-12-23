// The documentary engine. scene.js imports what it needs from here and ends with play(SHOTS). Every helper is explained in references/documentary.md.
// t = seconds since the shot started, T = seconds since the video started, k = progress from 0 to 1.
export const W = 1920, H = 1080, YELLOW = '#fdfd00', BW = 'grayscale(1)';
const cv = document.getElementById('c');
export const c = cv.getContext('2d', { alpha: false });

// ---------- timing: every time comes from cues.json, so a new voice moves everything
const cues = await (await fetch('cues.json')).json(), plain = w => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
export const END = cues.end;
export function at(line, word, side = 'a') { // when a word starts ('a') or ends ('b'). word = its text, its first letters, or its place in the line (0 first, -1 last)
  const l = cues.words.filter(k => k.s === line), k = typeof word === 'number' ? l.at(word) : l.find(k => plain(k.w) === plain(word)) ?? l.find(k => plain(k.w).startsWith(plain(word)));
  if (!k) throw Error(`no word "${word}" in line ${line} of script.txt (the first line is 0): ${l.map(k => k.w).join(' ') || 'there is no such line'}`); return k[side];
}
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, ph = (t, a, b) => clamp((t - a) / (b - a));
export const out = k => 1 - (1 - k) ** 3, io = k => k < .5 ? 8 * k ** 4 : 1 - 8 * (1 - k) ** 4; // land softly, start and land softly
const rnd = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }; // the same "random" every time, so frames can be drawn in any order

// ---------- pictures
export const layer = (w = W, h = H) => { const k = document.createElement('canvas'); k.width = w; k.height = h; return k.getContext('2d'); };
const load = async src => { const i = new Image(); i.src = src; await i.decode().catch(() => { throw Error('could not load ' + src); }); return i; };
export const images = async (...files) => Object.fromEntries(await Promise.all(files.map(async f => [f.replace(/\.\w+$/, ''), await load('img/' + f)]))); // files in img/, by name
const [TV, CRUMPLE, GRAIN, FIBRE] = await Promise.all(['tv', 'crumple', 'grain', 'fibre'].map(n => load(`assets/${n}.webp`)));
await Promise.all(['400', '700', '900'].map(w => document.fonts.load(w + ' 200px Playfair', 'A119')));
const L1 = layer(), L2 = layer(), cache = new Map();
export function frame(clip, sec) { // the picture of clips/NAME at that second, 24 per second
  const n = window.CLIPS[clip]; if (!n) throw Error(`no clip "${clip}": make it with python bake.py clip ${clip} ...`);
  const src = `clips/${clip}/${String(clamp(Math.floor(sec * 24) + 1, 1, n)).padStart(4, '0')}.jpg`;
  if (!cache.has(src)) { if (cache.size > 40) cache.delete(cache.keys().next().value); cache.set(src, load(src)); } return cache.get(src);
}

// ---------- finish
export function grain(t, a) { const f = Math.floor(t * 24); c.save(); c.globalCompositeOperation = 'overlay'; c.globalAlpha = a; c.translate(-rnd(f) * 300, -rnd(f + 9) * 200); c.scale(1.3, 1.3); c.drawImage(GRAIN, 0, 0); c.restore(); }
export function vignette(a) { const v = c.createRadialGradient(W / 2, H / 2, 500, W / 2, H / 2, 1150); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,0,${a})`); c.fillStyle = v; c.fillRect(0, 0, W, H); }
export function fadeOut(T) { c.fillStyle = `rgba(0,0,0,${ph(T, END - .45, END - .1)})`; c.fillRect(0, 0, W, H); }
export function credit(text, dark) { c.save(); c.font = '600 25px "Segoe UI", Arial, sans-serif'; if (!dark) { c.shadowColor = 'rgba(0,0,0,.7)'; c.shadowBlur = 8; } c.fillStyle = dark ? 'rgba(20,20,20,.75)' : 'rgba(255,255,255,.92)'; c.textBaseline = 'top'; c.fillText(text, 56, 46); c.restore(); }

// ---------- film
export async function film(clip, t, { from = 0, speed = 1, z = [1, 1.05], d = 3, cx = .5, cy = .5, look = '', by } = {}) { // full screen, slow push-in, a little gate shake and flicker
  const img = await frame(clip, from + t * speed), s = Math.max(W / img.width, H / img.height) * mix(...z, clamp(t / d)), w = img.width * s, h = img.height * s, f = Math.floor(t * 24);
  c.save(); if (look) c.filter = look; c.drawImage(img, -(w - W) * cx + (rnd(f) - .5) * 2, -(h - H) * cy + (rnd(f + 5) - .5) * 3, w, h); c.restore();
  c.fillStyle = `rgba(255,255,255,${rnd(f + 7) * .025})`; c.fillRect(0, 0, W, H); vignette(.45); grain(t, .28); if (by) credit(by);
}
export async function television(clip, t, { from = 0, speed = 1, z = 1, by } = {}) { // assets/tv.webp is 2720x1530, its see-through screen is 179..1934 x 132..1411
  const img = await frame(clip, from + t * speed), q = W / 2720, sx = 179 * q, sy = 132 * q, sw = 1756 * q, sh = 1280 * q, f = Math.floor(t * 24), zoom = z + t * .034;
  const iw = Math.min(img.width, img.height * 4 / 3), ix = (img.width - iw) / 2; // a wide film loses its sides, the screen is 4:3
  c.save(); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.translate(W * .43, H * .5); c.scale(zoom, zoom); c.translate(-W * .43, -H * .5);
  c.filter = BW; for (let y = 0; y < sh; y += 4) { const v = y / sh * 2 - 1, w = sw * (1.02 + .035 * (1 - v * v)); c.drawImage(img, ix, y / sh * img.height, iw, 4 / sh * img.height + .5, sx - (w - sw) / 2, sy + y, w, 4.6); } c.filter = 'none'; // bulging glass
  c.fillStyle = 'rgba(0,0,0,.26)'; for (let y = 0; y < sh; y += 5) c.fillRect(sx - 20, sy + y, sw + 40, 2); // scan lines
  const band = sy + (t * .55 % 1.3 - .15) * sh, bg = c.createLinearGradient(0, band - 70, 0, band + 70); bg.addColorStop(0, 'rgba(255,255,255,0)'); bg.addColorStop(.5, 'rgba(255,255,255,.09)'); bg.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = bg; c.fillRect(sx, band - 70, sw, 140);
  if (t < .13) { c.save(); c.beginPath(); c.rect(sx, sy, sw, sh); c.clip(); c.filter = 'contrast(5) brightness(1.1)'; c.drawImage(GRAIN, rnd(f) * 900, rnd(f + 2) * 500, 640, 460, sx, sy, sw, sh); c.restore(); } // switched on: static
  const g = c.createRadialGradient(sx + sw / 2, sy + sh / 2, sh * .35, sx + sw / 2, sy + sh / 2, sw * .66); g.addColorStop(0, 'rgba(190,215,255,.05)'); g.addColorStop(1, 'rgba(0,0,0,.62)'); c.fillStyle = g; c.fillRect(sx - 20, sy - 20, sw + 40, sh + 40);
  c.drawImage(TV, 0, 0, W, H);
  c.globalCompositeOperation = 'screen'; const r = c.createLinearGradient(sx, sy, sx + sw * .5, sy + sh * .6); r.addColorStop(0, 'rgba(255,255,255,.13)'); r.addColorStop(.35, 'rgba(255,255,255,.02)'); r.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = r; c.beginPath(); c.moveTo(sx + 40, sy + 40); c.lineTo(sx + sw * .55, sy + 25); c.lineTo(sx + sw * .2, sy + sh * .75); c.lineTo(sx + 25, sy + sh * .8); c.fill(); // reflection
  c.restore(); vignette(.35); grain(t, .12); if (by) credit(by);
}

// ---------- big type over any picture. s = seconds since the word is said, so they stay hidden while it is negative
export function year(text, s) { // comes .06 s early, which reads as "on the word"
  s += .06; if (s <= 0) return; const z = 1 + s * .025;
  c.save(); c.translate(W / 2, H / 2 + 10); c.scale(z, z); c.globalAlpha = clamp(s * 3); c.font = '700 330px Playfair'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 26; c.fillStyle = YELLOW; c.fillText(text, 0, 0); c.restore();
}
export function reveal(text, s, steps = .7) { // letters one by one, each yellow first, then white. steps = seconds for the whole word, or the second of each letter
  const L = [...text], gap = 18, z = 1 + Math.max(0, s) * .018; c.save(); c.translate(W / 2, H / 2 + 12); c.scale(z, z); c.fontVariantNumeric = 'lining-nums'; c.textBaseline = 'middle'; c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 30;
  let size = 400, wide, sum; for (; size > 60; size -= 10) { c.font = `700 ${size}px Playfair`; wide = L.map(l => c.measureText(l).width); sum = wide.reduce((a, b) => a + b) + (L.length - 1) * gap; if (sum < 1600) break; } // long names get smaller letters
  let x = -sum / 2; L.forEach((l, i) => { const k = s - (Array.isArray(steps) ? steps[i] ?? steps.at(-1) : i / L.length * steps); if (k >= 0) { const w = out(ph(k, .12, .4)); c.fillStyle = `rgb(${mix(253, 255, w)},${mix(253, 255, w)},${mix(0, 255, w)})`; c.fillText(l, x, 0); } x += wide[i] + gap; }); c.restore();
}

// ---------- a document. A camera is [centre x, centre y, width seen] and a box is [left, top, right, bottom], all as parts of the page (0 to 1)
let P, V; // the page on screen and how it sits there: page() sets them, marker(), focus() and toBlack() use them
export function path(t, keys, ease = io) { // keys: [second, x, y, width], and 'slow' as a fifth value for a steady drift instead of a fast move
  let i = 0; while (i < keys.length - 2 && t >= keys[i + 1][0]) i++; const a = keys[i], b = keys[i + 1] ?? a, k = b === a ? 0 : ph(t, a[0], b[0]), e = b[4] === 'slow' ? k : ease(k); return [1, 2, 3].map(j => mix(a[j], b[j], e));
}
function sheet(g, filter) { g.save(); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); if (filter) g.filter = filter; g.drawImage(P, V.x, V.y, P.width * V.s, P.height * V.s); g.restore(); }
export function page(img, [x, y, w]) { const s = W / (w * img.width); P = img; V = { s, x: W / 2 - x * img.width * s, y: H / 2 - y * img.height * s }; V.X = f => V.x + f * img.width * s; V.Y = f => V.y + f * img.height * s; sheet(c); }
export function paper(crumple = .55) { c.save(); c.globalCompositeOperation = 'multiply'; c.drawImage(FIBRE, 0, 0); if (crumple > 0) { c.globalAlpha = crumple; c.drawImage(CRUMPLE, 0, 0); } c.restore(); } // last, over the page and the marker
export function marker([x0, y0, x1, y1], k, seed = 1) { // felt marker from left to right. Another seed gives another rough edge
  if (k <= 0) return; const a = V.X(x0), b = V.X(x1), y = V.Y(y0), h = V.Y(y1) - y, pad = h * .42, X0 = a - h * .5, X1 = mix(X0, b + h * .5, k), n = 26, edge = (i, o) => (rnd(i * 3.1 + seed * 17 + o) - .5) * h * .07;
  c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = YELLOW; c.beginPath();
  for (let i = 0; i <= n; i++) c.lineTo(mix(X0, X1, i / n), y - pad + edge(i, 0)); c.quadraticCurveTo(X1 + h * .16, y + h * .4, X1 - h * .05, y + h + pad);
  for (let i = n; i >= 0; i--) c.lineTo(mix(X0, X1, i / n), y + h + pad + edge(i, 50)); c.quadraticCurveTo(X0 - h * .14, y + h * .5, X0, y - pad); c.fill(); c.restore();
}
export function focus([x0, y0, x1, y1], k) { // everything outside the box goes out of focus
  if (k <= 0) return; const m = 26; sheet(L1, `blur(${(k * 11).toFixed(1)}px)`); c.drawImage(L1.canvas, 0, 0);
  sheet(L1); L2.save(); L2.clearRect(0, 0, W, H); L2.filter = 'blur(14px)'; L2.fillStyle = '#000'; L2.fillRect(V.X(x0) - m, V.Y(y0) - m, V.X(x1) - V.X(x0) + 2 * m, V.Y(y1) - V.Y(y0) + 2 * m); L2.filter = 'none'; L2.globalCompositeOperation = 'source-in'; L2.drawImage(L1.canvas, 0, 0); L2.restore(); c.drawImage(L2.canvas, 0, 0);
}
export function toBlack([x0, y0, x1, y1]) { // the page flips to black, only the words in the box stay, in yellow
  const x = V.X(x0) - 14, y = V.Y(y0) - 14, w = V.X(x1) - x + 14, h = V.Y(y1) - y + 14; sheet(L1, 'invert(1)'); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.drawImage(L1.canvas, x, y, w, h, x, y, w, h);
  c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = YELLOW; c.fillRect(x, y, w, h); c.restore();
}

// ---------- yellow pen. s = seconds since it starts drawing
export function pen(points, k, width = 11) { // a hand-drawn line, drawn on from its first point
  if (k <= 0) return; const len = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1])); let left = len.reduce((a, b) => a + b) * k;
  c.save(); c.strokeStyle = YELLOW; c.lineCap = c.lineJoin = 'round'; c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 8; c.lineWidth = width; c.beginPath(); c.moveTo(...points[0]);
  for (let i = 0; i < len.length && left > 0; i++) { const f = Math.min(1, left / len[i]); c.lineTo(mix(points[i][0], points[i + 1][0], f), mix(points[i][1], points[i + 1][1], f)); left -= len[i]; } c.stroke(); c.restore();
}
export const ring = (x, y, rx, ry, s) => pen(Array.from({ length: 80 }, (_, i) => { const a = -2.2 + i / 79 * 6.9, r = 1 + .035 * Math.sin(a * 2 + 1) + i / 79 * .07; return [x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r]; }), out(ph(s, 0, .42)), 12);
export function arrow(a, bend, b, s) { // from a to b, pulled towards bend. The head is a little uneven, as if drawn by hand
  pen(Array.from({ length: 40 }, (_, i) => { const k = i / 39, q = 1 - k; return [0, 1].map(j => q * q * a[j] + 2 * q * k * bend[j] + k * k * b[j]); }), out(ph(s, 0, .32)));
  const dir = Math.atan2(b[1] - bend[1], b[0] - bend[0]), turn = Math.sign((bend[0] - a[0]) * (b[1] - bend[1]) - (bend[1] - a[1]) * (b[0] - bend[0])) || 1, side = o => [b[0] + 78 * Math.cos(dir + Math.PI + o * turn), b[1] + 78 * Math.sin(dir + Math.PI + o * turn)];
  pen([side(-.49), b, side(.84)], out(ph(s, .3, .42)));
}

// ---------- red paper table
const SYMBOLS = { // faint line drawings, about 80 px. A function (g, i) that draws around 0,0 works too
  star: g => { g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, s = i % 2 ? 9 : i % 4 ? 22 : 38; g.lineTo(Math.cos(a) * s, Math.sin(a) * s); } g.closePath(); g.stroke(); },
  ring: g => { for (const r of [30, 17]) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); } },
  cross: g => { for (let i = 0; i < 2; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(-26, 0); g.lineTo(26, 0); g.stroke(); } },
  atom: g => { for (let i = 0; i < 3; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.ellipse(0, 0, 42, 15, 0, 0, 7); g.stroke(); } g.beginPath(); g.arc(0, 0, 6, 0, 7); g.fill(); },
  moon: g => { g.beginPath(); g.arc(0, 0, 28, .7, 5.6); g.quadraticCurveTo(-6, 0, 28 * Math.cos(.7), 28 * Math.sin(.7)); g.stroke(); },
  wave: g => { for (const y of [-12, 0, 12]) { g.beginPath(); g.moveTo(-36, y); g.bezierCurveTo(-18, y - 16, -18, y + 16, 0, y); g.bezierCurveTo(18, y - 16, 18, y + 16, 36, y); g.stroke(); } },
};
const cloths = new Map();
function cloth(symbols) {
  const id = symbols.join(); if (cloths.has(id)) return cloths.get(id);
  const g = layer(), l = g.createRadialGradient(W * .42, H * .36, 150, W / 2, H / 2, 1250); l.addColorStop(0, '#b84c3b'); l.addColorStop(.6, '#a24132'); l.addColorStop(1, '#702a20'); g.fillStyle = l; g.fillRect(0, 0, W, H); g.strokeStyle = g.fillStyle = 'rgba(255,214,190,.13)'; g.lineWidth = 3;
  for (let r = -1; r < 8; r++) for (let q = -1; q < 13; q++) { const n = symbols.length, i = ((q + r * 2) % n + n) % n, draw = SYMBOLS[symbols[i]] ?? symbols[i]; if (typeof draw !== 'function') throw Error(`no symbol "${symbols[i]}": use ${Object.keys(SYMBOLS).join(', ')}`); g.save(); g.translate(q * 165 + (r % 2 ? 82 : 0), r * 150 + 40); draw(g); g.restore(); }
  g.globalCompositeOperation = 'multiply'; g.drawImage(FIBRE, 0, 0); g.globalAlpha = .55; g.drawImage(CRUMPLE, 0, 0); cloths.set(id, g.canvas); return g.canvas;
}
export function table(t, draw, symbols = ['star', 'ring', 'cross']) { // draw() puts the cards, rings and arrows on it. All of it pushes in slowly
  const z = 1 + t * .035; c.drawImage(cloth(symbols), 0, 0); c.save(); c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-W / 2, -H / 2); draw(); c.restore(); vignette(.4); grain(t, .1);
}
export function card(img, { crop = [0, 0, 1, 1], to, from = to, k = 1, h = 900, border = 0, crumple = .45, cutout } = {}) { // slides from [x, y, turn] to [x, y, turn] as k goes 0 to 1. crop = [left, top, width, height]
  const [cx, cy, turn] = [0, 1, 2].map(i => mix(from[i] ?? to[i] ?? 0, to[i] ?? 0, k)), lift = 1 - k, ih = h - 2 * border, iw = crop[2] * img.width * ih / (crop[3] * img.height), w = iw + 2 * border;
  c.save(); c.translate(cx, cy); c.rotate(turn); c.shadowColor = 'rgba(30,5,0,.55)'; c.shadowBlur = 22 + 40 * lift; c.shadowOffsetX = 8 + 14 * lift; c.shadowOffsetY = 12 + 22 * lift;
  if (!cutout) { c.fillStyle = '#f6f2e8'; c.fillRect(-w / 2, -h / 2, w, h); c.shadowColor = 'transparent'; c.globalCompositeOperation = 'multiply'; }
  c.drawImage(img, crop[0] * img.width, crop[1] * img.height, crop[2] * img.width, crop[3] * img.height, -iw / 2, -ih / 2, iw, ih);
  if (!cutout) { c.globalAlpha = crumple; c.drawImage(CRUMPLE, 200, 0, Math.min(1720, 1080 * w / h), 1080, -w / 2, -h / 2, w, h); } c.restore();
}

// ---------- one thing alone on black: a planet, a coin, a cut-out object. h = its height on screen
export function planet(img, t, { x = W / 2, y = H / 2, h = 900, look = 'none', by } = {}) { const w = h * img.width / img.height; c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.save(); c.filter = look; c.drawImage(img, x - w / 2, y - h / 2, w, h); c.restore(); vignette(.35); grain(t, .2); if (by) credit(by); }

// ---------- the runner. A shot is [start, draw(t, T), fast]. It ends where the next one starts. fast = real motion blur in its first .62 s, for quick camera moves and landing cards
export function play(shots) {
  shots.forEach((s, i) => { if (!(s[0] >= 0) || (i && !(s[0] > shots[i - 1][0] + .3))) throw Error(`shot ${i} starts at ${s[0]}, too close to the one before it (${shots[i - 1]?.[0]})`); });
  const sum = layer(), scale = +new URLSearchParams(location.search).get('scale') || 1, small = scale === 1 ? null : layer(Math.round(W * scale), Math.round(H * scale)); window.shots = shots.map(s => +s[0].toFixed(3));
  window.picture = async T => {
    let i = shots.length - 1; while (i && T < shots[i][0]) i--; const [a, draw, fast] = shots[i], N = fast && T - a < .62 ? 8 : 1;
    for (let k = 0; k < N; k++) { const d = k / N * .5 / 30; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; await draw(T - a + d, T + d); if (N > 1) { sum.globalAlpha = 1 / (k + 1); sum.drawImage(cv, 0, 0); } }
    if (N > 1) c.drawImage(sum.canvas, 0, 0); small?.drawImage(cv, 0, 0, small.canvas.width, small.canvas.height); return (small?.canvas ?? cv).toDataURL('image/jpeg', .94);
  };
  window.ready = true;
}
