// The engine: word times, movement helpers, the desk, the camera, the picture and the captions. The story lives in scene.js.
import * as THREE from 'three';
import { paper, sheet, ribbon, strip, card, glow, hash } from './parts.js';

export const YELLOW = '#f2b91d', RED = '#c23a28', BONE = '#efe3c8', LAND = '#e2d5b8', SEA = '#4f8f97', INK = '#17130f';
export const light = { bg: '#fbf6e9', fg: INK };                                                  // a white label instead of a black one

// ---- word times. when('6 ten') = the moment "ten" is spoken in line 6 (lines count from 0), when('6 ten', 'b') = when it ends, when('6 ten#2') = the second "ten"
const cues = await (await fetch('cues.json')).json();
export const END = cues.end;
export const when = (k, side = 'a') => { const [, s, w, n] = k.match(/^(\d+)(?: (.+?))?(?:#(\d+))?$/) ?? []; const c = cues.words.filter(c => c.s === +s && (!w || c.w.toLowerCase().startsWith(w.toLowerCase())))[(n ?? 1) - 1]; if (!c) throw Error(`no word for cue "${k}"`); return c[side]; };

// ---- movement. Paper moves 12 times a second, the camera moves on every frame
export const twos = t => Math.floor(t * 12 + 1e-6) / 12, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = k => k * k * (3 - 2 * k), lerp = (a, b, k) => a + (b - a) * k;
export const key = (keys, t) => { for (let i = 1; i < keys.length; i++) if (keys[i][0] < keys[i - 1][0]) throw Error(`movement out of order at ${keys[i][0].toFixed(2)} s, after ${keys[i - 1][0].toFixed(2)} s`); if (t <= keys[0][0]) return keys[0].slice(1); for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) { const a = keys[i - 1], b = keys[i], k = ease((t - a[0]) / (b[0] - a[0])); return a.slice(1).map((v, j) => lerp(v, b[j + 1], k)); } return keys.at(-1).slice(1); };
export const drop = (t, t0) => [1, .3, 0, .07, 0][Math.min(4, Math.floor((twos(t) - twos(t0)) * 12 + .5))]; // how high a slapped-down paper is, step by step
export const on = (t, a, b = 1e9) => twos(t) >= twos(a) && twos(t) < twos(b);
export const slap = (o, t, a, b, y, high) => { o.visible = on(t, a, b); if (o.visible) { const k = drop(t, a); o.position.y = y + k * high; o.rotation.x = k * .5; } };
export const pop = (o, t, a, b) => { o.visible = on(t, a, b); o.scale.y = [.25, 1.25, .92, 1][clamp(Math.floor((t - twos(a)) * 12 + .5), 0, 3)] * o.scale.x; };
export const swing = (o, t, seed, amt) => { o.rotation.z = (hash(Math.floor(t * 12) + seed) - .5) * amt; };
export const reveal = (o, t, a, b, end = 1e9) => { const k = clamp((twos(t) - a) / (b - a)); o.visible = k > 0 && t < end; o.userData.reveal(k); return k; };
// A hand with its fingertip at x, z. from 'north' it comes in from the top of the screen, from 'south' from the bottom.
export const hold = (o, t, x, y, z, scale, from) => { const s = from === 'south'; o.position.set(x, y, z); o.scale.setScalar(scale); o.rotation.y = (s ? Math.PI : 0) + (hash(Math.floor(t * 6) + (s ? 5 : 1)) - .5) * .05 + (s ? -.1 : .1); };
// The pencil follows a line that is drawn to k (from reveal), and lifts off just before end.
export const trace = (pen, line, k, t, a, end, scale = 1) => { t = twos(t); pen.visible = on(t, a, end); const p = line.userData.tip(k), busy = k > 0 && k < 1, up = k >= 1 ? (t - end + .4) * 4 : k <= 0 ? .8 : 0; pen.scale.setScalar(scale); pen.position.set(p[0], .15 + Math.max(0, up), -p[1]); pen.rotation.set(.62 + (busy ? .06 * Math.sin(t * 40) : 0), 0, -.5 + (busy ? .07 * Math.cos(t * 31) : 0)); };

// ---- the set. x runs east, z runs south, y is height above the desk. The land's top is .05, a country on it .1
const scene = new THREE.Scene(); scene.background = new THREE.Color('#3b2a1c');
export const add = (o, x, y, z) => { if (x !== undefined) o.position.set(x, y, z); scene.add(o); return o; };
export const place = (o, y) => { o.userData.home.y = o.position.y = y; return add(o); };           // for a sheet: keeps its place on the map
// The wooden desk, the white frame and the sea, as big as the map's box
export function desk(B) {
  const slab = (w, h, mat, x, y, z) => { const o = add(sheet([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], mat, .04), x, y, z); o.children[0].material = mat; };
  const x = (B.x0 + B.x1) / 2, z = -(B.y0 + B.y1) / 2, w = B.x1 - B.x0, h = B.y1 - B.y0, table = Math.max(140, h * 4);
  slab(table, table, paper('#8a5f3c', 'wood'), 0, -.2, 0); slab(w + 1.5, h + 1.5, paper('#f3ead6'), x, -.1, z); slab(w, h, paper(SEA, 'sea'), x, -.04, z);
}
// A loose piece of the map and the dark hole under it, so that taking it away reads as a gap. y = .05 when the map has a gap there, .1 when it lies on top of a country
export function piece(shape, mat, y = .05, thick = .035) { place(sheet(shape, paper('#241914', 'hole', '#d8c49a'), .004), y); return place(sheet(shape, mat, thick), y); }
const labels = [];
// A label that slaps down at from and is gone at to. size = letter height in map units
export function label(text, size, x, z, yaw, from, to = 1e9, opt) { const o = add(strip(text, size, opt), x, .13, z); labels.push({ o, yaw, from, to, high: size * 6 }); return o; }

const SUN = 3.1, SKY = 1.15, sun = new THREE.DirectionalLight('#fff0d9', SUN); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; add(sun); scene.add(sun.target);
const sky = add(new THREE.HemisphereLight('#e9f0ff', '#8a6f52', SKY));

// ---- the film
let view; export const dist = t => view(t)[2];                                                    // how far away the camera is: grow things with it to keep them the same size on screen
/* wide, home: camera as [x, z, distance, elevation, turn]. The film starts on wide, is on home at arrive, leaves home at leave and ends on wide again, so it loops.
   shots: the cameras in between, each with its time in front. pose(time, t): puts every paper where it is, t = time in steps of 1/12 s.
   glow: { shape, on: the loose piece it rides on, y }. headline: { lines, x, z, width, mark: when the second line is highlighted, out: when it leaves } */
export function film({ wide, home, arrive, leave, shots, pose, glow: G, headline: H }) {
  const all = [[0, ...wide], [arrive, ...home], ...shots, [leave, ...home], [END, ...wide]];
  // zooming between wide and close multiplies the distance, so the speed looks even
  view = t => { if (t >= arrive && t <= leave) return key(all, t); const inn = t < arrive, k = inn ? 1 - (1 - t / arrive) ** 1.75 : ease((t - leave) / (END - leave)), a = inn ? wide : home, b = inn ? home : wide, d = a[2] * (b[2] / a[2]) ** k, f = (d - a[2]) / (b[2] - a[2]); return [lerp(a[0], b[0], f), lerp(a[1], b[1], f), d, lerp(a[3], b[3], k), lerp(a[4], b[4], k)]; };
  const shine = G && glow(G.shape), title = H && add(card(H.lines, H.width)), out = H?.out ?? arrive + 3, big = H ? H.width / 1.62 : 1;
  if (shine) { const o = sheet(G.shape, paper(BONE), .01); shine.position.set(o.position.x, G.y ?? .11, o.position.z); if (G.on) { shine.position.set(0, G.on.userData.thick + .01, 0); G.on.add(shine); } else add(shine); }
  const everything = time => {
    for (const l of labels) { slap(l.o, time, l.from, l.to, .13, l.high); l.o.rotation.y = l.yaw; }
    if (title) {                                                                                   // the headline lands when the opening zoom arrives
      title.visible = on(time, arrive - .1, out + .3); const td = drop(time, arrive - .1), go = key([[out - .1, 0], [out + .3, 4]], twos(time))[0];
      title.position.set(H.x, .135 + td * .8 * big, H.z - go * big); title.rotation.set(td * .5, -.025, 0); title.userData.mark(clamp((twos(time) - H.mark) / .45));
    }
    if (shine) {                                                                                   // a spark waits in the wide shot, then runs around the outline while the room gets darker. At the end it waits again
      const first = time < leave, run = ease(clamp((time - arrive + .45) / 1.15)), fade = first ? 1 - clamp((time - out) / .35) : clamp((time - leave) / .4), full = first ? run * fade : 0;
      shine.userData.set(first ? run : 0, fade * (1 + .14 * full * Math.sin(time * 6)), Math.max(1, dist(time) / 11)); sun.intensity = SUN * (1 - .38 * full); sky.intensity = SKY * (1 - .3 * full);
    }
    pose(time, twos(time));
  };
  const scale = +(new URLSearchParams(location.search).get('scale') ?? 1), W = Math.round(1080 * scale), h = Math.round(1920 * scale), draw = make(everything, W, h);
  const page = Object.assign(document.createElement('canvas'), { width: W, height: h }), x = page.getContext('2d'); document.body.append(page);
  window.picture = async (t, n) => { x.drawImage(draw(t, n), 0, 0); x.drawImage(over, 0, 0, W, h); const b = await new Promise(r => page.toBlob(r, 'image/jpeg', .96)), f = new FileReader(); return new Promise(r => { f.onload = () => r(f.result); f.readAsDataURL(b); }); };
  window.ready = true;
}

// ---- drawing: many slightly different pictures averaged = soft shadows, soft focus, smooth edges
function make(pose, W, H) {
  const gl = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }); gl.setPixelRatio(1); gl.setSize(W, H);
  const camera = new THREE.PerspectiveCamera(30, 9 / 16, .1, 400);
  const type = THREE.FloatType, one = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType }), sum = new THREE.WebGLRenderTarget(W, H, { type, depthBuffer: false });
  const quad = (fs, u, extra = {}) => { const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 v; ' + fs, depthTest: false, depthWrite: false, ...extra }), s = new THREE.Scene(); const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; s.add(q); return s; };
  const k = { value: 1 }, seed = { value: 0 }, flat = new THREE.Camera();
  const addUp = quad('uniform sampler2D a; uniform float k; void main(){ gl_FragColor = vec4(texture2D(a, v).rgb * k, 1.); }', { a: { value: one.texture }, k }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });
  const finish = quad(`uniform sampler2D a; uniform float seed; float h(vec2 p){ p = fract(p * vec2(.1031, .1030) + seed); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
    void main(){ vec3 c = texture2D(a, v).rgb; vec2 q = v - .5; c *= 1. - .55 * dot(q, q); c = c / (1. + max(vec3(0.), c - .8) * .5); c = mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c)); c = mix(c, c * c * (3. - 2. * c), .22); c += (h(gl_FragCoord.xy) - .5) * .035; gl_FragColor = vec4(c, 1.); }`, { a: { value: sum.texture }, seed });
  gl.autoClear = false; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; gl.outputColorSpace = THREE.LinearSRGBColorSpace;
  return function picture(t, N) {
    pose(t); const [x, z, d, el, az] = view(t), e = el * Math.PI / 180, a = az * Math.PI / 180, look = new THREE.Vector3(x, .1, z - d * .02), eye = new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(d).add(look);
    const c = sun.shadow.camera, r = d * .42; c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = d * 4 + 20; c.updateProjectionMatrix(); sun.shadow.normalBias = d * .0004;
    gl.setRenderTarget(sum); gl.setClearColor(0, 0); gl.clear(); k.value = 1 / N; seed.value = (Math.round(t * 24) % 97) / 97;
    const right = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a)), upv = new THREE.Vector3().crossVectors(eye.clone().sub(look).normalize(), right);
    for (let i = 0; i < N; i++) {
      const g = i * 2.39996, q = Math.sqrt((i + .5) / N), u = (i * .7548777) % 1, v = (i * .5698403) % 1, g2 = g * 1.7 + 1;
      camera.position.copy(eye).addScaledVector(right, Math.cos(g) * q * d * .0032).addScaledVector(upv, Math.sin(g) * q * d * .0032); camera.up.set(0, 1, 0); camera.lookAt(look); camera.setViewOffset(W, H, u - .5, v - .5, W, H); camera.near = d * .2; camera.far = d * 6; camera.updateProjectionMatrix();
      sun.target.position.copy(look); sun.position.set(-.62 + Math.cos(g2) * q * .075, 1, -.5 + Math.sin(g2) * q * .075).normalize().multiplyScalar(d * 1.5 + 10).add(look);
      gl.setRenderTarget(one); gl.clear(); gl.render(scene, camera); gl.setRenderTarget(sum); gl.render(addUp, flat);
    }
    gl.setRenderTarget(null); gl.render(finish, flat); captions(t); return gl.domElement;
  };
}

// ---- captions: up to three words on a paper strip, the spoken word marked in yellow
const groups = []; cues.words.forEach((c, i) => { const g = groups.at(-1), p = cues.words[i - 1]; if (!g || g.length === 3 || p.s !== c.s || /[,.?!:;]$/.test(p.w) || g.map(q => q.w).join(' ').length + c.w.length > 17) groups.push([c]); else g.push(c); });
const over = Object.assign(document.createElement('canvas'), { width: 1080, height: 1920 });
function captions(t) {
  const x = over.getContext('2d'); x.clearRect(0, 0, 1080, 1920); const i = groups.findIndex((g, i) => t >= g[0].a - .04 && t < (groups[i + 1]?.[0].a ?? g.at(-1).b + .1) - .04); if (i < 0) return;
  const g = groups[i], words = g.map(c => c.w.replace(/[.,;:]$/, '')); x.font = '700 72px Arial'; x.textBaseline = 'middle'; x.textAlign = 'left';
  const gap = 24, ws = words.map(s => x.measureText(s).width), full = ws.reduce((a, b) => a + b, 0) + gap * (g.length - 1), Y = 1510;
  x.save(); x.translate(540, Y); x.rotate((hash(i) - .5) * .022); x.shadowColor = 'rgba(20,10,0,.5)'; x.shadowBlur = 18; x.shadowOffsetY = 9; x.fillStyle = '#fbf6e9'; x.fillRect(-full / 2 - 34, -62, full + 68, 124); x.shadowColor = 'transparent';
  let X = -full / 2; g.forEach((c, j) => { const now = t >= c.a - .04 && (j === g.length - 1 || t < g[j + 1].a - .04); if (now) { x.fillStyle = '#ffd42e'; x.fillRect(X - 11, -44, ws[j] + 22, 90); } x.fillStyle = INK; x.fillText(words[j], X, 5); X += ws[j] + gap; }); x.restore();
}
