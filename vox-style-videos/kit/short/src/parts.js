// Everything on the desk: paper, strings, labels, hands, pencil, ruler, tents, boat, pin, tree, arrow. 1 unit = 100 km on the map.
import * as THREE from 'three';

export const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };       // the same number always gives the same "random" value
const crossSum = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);
const middle = p => { let A = 0, x = 0, y = 0; p.forEach((a, i) => { const b = p[(i + 1) % p.length], c = a[0] * b[1] - b[0] * a[1]; A += c; x += (a[0] + b[0]) * c; y += (a[1] + b[1]) * c; }); return [x / 3 / A, y / 3 / A]; };
// A shape can be one outline [[x, y], ...], one piece with holes [outline, hole, ...], or many pieces [[outline, hole, ...], ...].
const pieces = s => typeof s[0][0] === 'number' ? [[s]] : typeof s[0][0][0] === 'number' ? [s] : s;
export const outline = s => pieces(s).map(p => p[0]).reduce((a, b) => Math.abs(crossSum(b)) > Math.abs(crossSum(a)) ? b : a); // the outer edge of the biggest piece

const NOISE = /* glsl */`
varying vec2 vQ;
float h2(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * vn(p); p = mat2(1.6,1.2,-1.2,1.6) * p + 3.1; a *= .5; } return s; }`;

// Paper with fibres. kind: 'plain' | 'relief' (printed contour lines and hill shading) | 'dots' | 'sea' | 'wood' | 'hole' (dark, with thin diagonal lines)
export function paper(color, kind = 'plain', ink = '#2a2118') {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 1, metalness: 0 });
  m.onBeforeCompile = s => {
    s.uniforms.uInk = { value: new THREE.Color(ink) };
    s.vertexShader = 'varying vec2 vQ;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ = uv;');
    s.fragmentShader = NOISE + '\nuniform vec3 uInk;\n' + s.fragmentShader
      .replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
        float fib = vn(vQ * vec2(9., 60.)) * .4 + vn(vQ * vec2(70., 14.)) * .4 + vn(vQ * 160.) * .5;
        ${kind === 'wood' ? 'float g = fbm(vec2(vQ.x * .22, vQ.y * 2.6 + fbm(vQ * .3) * 2.)); diffuseColor.rgb *= .62 + .7 * g; diffuseColor.rgb *= 1. - .35 * smoothstep(.02, .0, abs(fract(vQ.y / 5.) - .5) * 1.);' : 'diffuseColor.rgb *= .93 + .1 * fib - .07 * fbm(vQ * .8);'}
        ${kind === 'relief' ? /* glsl */`
        float hh = fbm(vQ * .42 + 7.), e = .05;
        float hx = fbm((vQ + vec2(e, 0.)) * .42 + 7.) - hh, hy = fbm((vQ + vec2(0., e)) * .42 + 7.) - hh;
        diffuseColor.rgb *= clamp(1. + (hx * -7. + hy * 7.), .8, 1.14);
        float c = hh * 16., w = fwidth(c), l = 1. - smoothstep(w * .6, w * 1.5, abs(fract(c) - .5));
        diffuseColor.rgb = mix(diffuseColor.rgb, uInk, l * .36 * (1. - smoothstep(.25, .8, w)));` : ''}
        ${kind === 'dots' ? /* glsl */`
        vec2 g2 = mat2(.866, .5, -.5, .866) * vQ * 17.; float r = .1 + .26 * smoothstep(.35, .7, fbm(vQ * 1.7 + 2.));
        diffuseColor.rgb = mix(diffuseColor.rgb, uInk, .55 * (1. - smoothstep(r - .06, r + .06, length(fract(g2) - .5))));` : ''}
        ${kind === 'hole' ? /* glsl */`
        float ha = abs(fract((vQ.x + vQ.y) * 9.) - .5); diffuseColor.rgb = mix(diffuseColor.rgb, uInk, .3 * (1. - smoothstep(.07, .11, ha)));` : ''}
        ${kind === 'sea' ? /* glsl */`
        float wv = abs(fract(vQ.y * 2.2 + .12 * sin(vQ.x * 7.)) - .5);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.), .16 * (1. - smoothstep(.02, .06, wv)));` : ''}`)
      .replace('#include <normal_fragment_maps>', /* glsl */`#include <normal_fragment_maps>
        { float k = vn(vQ * 34.) + .6 * vn(vQ * 90.); vec2 gr = vec2(vn(vQ * 34. + vec2(.35, 0.)) + .6 * vn(vQ * 90. + vec2(.35, 0.)) - k, vn(vQ * 34. + vec2(0., .35)) + .6 * vn(vQ * 90. + vec2(0., .35)) - k);
          normal = normalize(normal + (viewMatrix * vec4(-gr.x, 0., gr.y, 0.)).xyz * .3); }`);
  };
  m.customProgramCacheKey = () => 'paper-' + kind;
  return m;
}

const lay = g => g.rotateX(-Math.PI / 2); // drawn in x/y, laid on the desk: y (north) becomes -z
// A sheet cut along a shape. Its origin is the middle of its biggest piece, so it can turn and flip in place.
export function sheet(pts, mat, thick = .03) {
  const c = middle(outline(pts)), v = r => r.map(p => new THREE.Vector2(p[0], p[1])), s = pieces(pts).map(([o, ...holes]) => { const q = new THREE.Shape(v(o)); q.holes = holes.map(h => new THREE.Path(v(h))); return q; });
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false, curveSegments: 1 });
  g.translate(-c[0], -c[1], 0); lay(g);
  const mesh = new THREE.Mesh(g, [mat, edgeMat]); mesh.castShadow = mesh.receiveShadow = true;
  const o = new THREE.Group(); o.add(mesh); o.position.set(c[0], 0, -c[1]); o.userData = { home: o.position.clone(), thick }; return o;
}
const edgeMat = new THREE.MeshStandardMaterial({ color: '#f6f0e2', roughness: 1 });

// A paper ribbon or string along points. userData.reveal(0..1) draws it on, userData.tip(0..1) is the point it has reached. dash = length of the dashes, 0 for a full line.
export function ribbon(points, width, color, h = .035, dash = 0) {
  const P = []; points.forEach((p, i) => { if (!i) return P.push(p); const q = points[i - 1], n = Math.max(1, Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]) / .06)); for (let k = 1; k <= n; k++) P.push([q[0] + (p[0] - q[0]) * k / n, q[1] + (p[1] - q[1]) * k / n]); });
  const v = [], ix = [], uv = [];
  P.forEach((p, i) => {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * width / 2, ny = (b[0] - a[0]) / l * width / 2;
    for (const [s, y] of [[1, h], [-1, h], [1, 0], [-1, 0]]) { v.push(p[0] + nx * s, y, -(p[1] + ny * s)); uv.push(p[0] + nx * s, p[1] + ny * s); }
    if (i) { const o = (i - 1) * 4, n = i * 4; if (dash && Math.floor(i * .06 / dash) % 2) ix.push(...Array(18).fill(0)); else ix.push(o, o + 1, n, o + 1, n + 1, n, o + 2, o, n + 2, o, n, n + 2, o + 1, o + 3, n + 1, o + 3, n + 3, n + 1); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  const mat = paper(color); mat.side = THREE.DoubleSide; const mesh = new THREE.Mesh(g, mat); mesh.castShadow = mesh.receiveShadow = true;
  mesh.userData = { points: P, reveal: k => g.setDrawRange(0, Math.round(k * (P.length - 1)) * 18), tip: k => P[Math.round(Math.min(1, Math.max(0, k)) * (P.length - 1))] };
  return mesh;
}

const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t; };

// Black-and-white print dots, like an old newspaper photo.
export function halftone(c, pitch = 11) {
  const x = c.getContext('2d'), d = x.getImageData(0, 0, c.width, c.height), a = d.data, W = c.width;
  for (let y = 0; y < c.height; y++) for (let i = 0; i < W; i++) {
    const k = (y * W + i) * 4; if (!a[k + 3]) continue;
    const lum = (a[k] * .3 + a[k + 1] * .59 + a[k + 2] * .11) / 255, u = (i + y) * .7071 / pitch, v = (i - y) * .7071 / pitch;
    const s = (Math.cos(u * 6.2832) + Math.cos(v * 6.2832)) / 4 + .5, ink = Math.min(1, Math.max(0, (s - lum * .98 + .1) * 3.2));
    a[k] = 247 - ink * 215; a[k + 1] = 241 - ink * 212; a[k + 2] = 228 - ink * 203;
  }
  x.putImageData(d, 0, 0);
}
// A cut-out with a white scissor edge. Lies flat; its origin is (ox, oy) of the drawing.
export function cutout(draw, w, h, width, { ox = .5, oy = .5, edge = 13, layers = 5, thick = .035 } = {}) {
  const a = canvas(w, h); draw(a.getContext('2d'), a);
  const b = canvas(w, h), x = b.getContext('2d');
  for (let i = 0; i < 40; i++) { const t = i / 40 * 6.2832, r = edge * (.8 + .35 * hash(Math.floor(i / 5))); x.drawImage(a, Math.cos(t) * r, Math.sin(t) * r); }
  x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fbf7ec'; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'source-over'; x.drawImage(a, 0, 0);
  const H = width * h / w, g = lay(new THREE.PlaneGeometry(width, H).translate((.5 - ox) * width, (oy - .5) * H, 0));
  const mat = new THREE.MeshStandardMaterial({ map: tex(b), alphaTest: .5, roughness: 1, side: THREE.DoubleSide });
  const o = new THREE.Group();
  for (let i = 0; i < layers; i++) { const m = new THREE.Mesh(g, mat); m.position.y = (i + 1) / layers * thick; m.castShadow = m.receiveShadow = true; o.add(m); }
  return o;
}

// The back of a hand reaching toward +y of the canvas (fingers down), in a coloured paper sleeve.
export function hand(sleeve, stripe, width = 1) {
  return cutout((x, c) => {
    const skin = (x0, x1, y) => { const g = x.createLinearGradient(x0, y, x1, y); g.addColorStop(0, '#6d6d6d'); g.addColorStop(.3, '#d9d9d9'); g.addColorStop(.62, '#c2c2c2'); g.addColorStop(1, '#4b4b4b'); return g; };
    const finger = (bx, by, tx, ty, r0, r1) => {
      const L = Math.hypot(tx - bx, ty - by); x.save(); x.translate(bx, by); x.rotate(Math.atan2(ty - by, tx - bx) - Math.PI / 2);
      x.beginPath(); x.moveTo(-r0, 0); x.bezierCurveTo(-r0 * 1.02, L * .45, -r1 * 1.12, L * .5, -r1, L - r1); x.arc(0, L - r1, r1, Math.PI, 0, true); x.bezierCurveTo(r1 * 1.12, L * .5, r0 * 1.02, L * .45, r0, 0); x.closePath();
      x.fillStyle = skin(-r0, r0, 0); x.fill(); x.strokeStyle = '#3a3a3a'; x.lineWidth = 5; x.stroke();
      x.strokeStyle = '#5a5a5a'; x.lineWidth = 5; for (const k of [.36, .4, .68, .71]) { x.beginPath(); x.ellipse(0, L * k, r1 * .6, 7, 0, .3, 2.84); x.stroke(); }
      x.beginPath(); x.roundRect(-r1 * .58, L - r1 * 1.75, r1 * 1.16, r1 * 1.5, r1 * .5); x.fillStyle = '#efefef'; x.fill(); x.strokeStyle = '#6f6f6f'; x.lineWidth = 4; x.stroke(); x.restore();
    };
    finger(640, 800, 800, 1085, 74, 47);                                                        // thumb
    finger(284, 985, 236, 1318, 56, 41); finger(394, 1010, 376, 1436, 60, 45); finger(506, 1010, 512, 1462, 61, 46); finger(612, 985, 642, 1390, 59, 45);
    x.beginPath(); x.moveTo(300, 480); x.bezierCurveTo(300, 640, 214, 800, 228, 990); x.bezierCurveTo(250, 1070, 640, 1080, 672, 990); x.bezierCurveTo(720, 830, 600, 660, 600, 480); x.closePath();
    x.fillStyle = skin(215, 690, 0); x.fill();
    x.lineCap = 'round'; for (const [a, b] of [[284, 300], [394, 390], [506, 500], [612, 590]]) { x.strokeStyle = 'rgba(70,70,70,.5)'; x.lineWidth = 9; x.beginPath(); x.moveTo(a, 960); x.quadraticCurveTo((a + b) / 2, 850, b * .5 + 225, 700); x.stroke(); const g = x.createRadialGradient(a, 985, 4, a, 985, 46); g.addColorStop(0, 'rgba(245,245,245,.75)'); g.addColorStop(1, 'rgba(245,245,245,0)'); x.fillStyle = g; x.fillRect(a - 50, 930, 100, 110); }
    halftone(c);
    x.fillStyle = '#f7f1e4'; x.fillRect(262, 440, 376, 74);                                      // cuff
    x.strokeStyle = '#1d1a17'; x.lineWidth = 4; x.strokeRect(262, 440, 376, 74); x.fillStyle = '#1d1a17'; x.beginPath(); x.arc(590, 477, 13, 0, 7); x.fill();
    x.fillStyle = sleeve; x.beginPath(); x.moveTo(236, 455); x.lineTo(664, 455); x.lineTo(720, 14); x.lineTo(180, 14); x.closePath(); x.fill();
    x.save(); x.clip(); x.fillStyle = stripe; for (let i = -2; i < 9; i++) { x.save(); x.translate(180 + i * 78, 0); x.transform(1, 0, .06 * (3 - i), 1, 0, 0); x.fillRect(0, 0, 16, 480); x.restore(); } x.restore();
  }, 900, 1500, width, { ox: .5, oy: 1430 / 1500, edge: 15 });
}

// A label strip. size = letter height in map units.
export function strip(text, size, { bg = '#17130f', fg = '#fbf4e2', font = '700 170px Arial', pad = 54 } = {}) {
  const p = canvas(8, 8).getContext('2d'); p.font = font; const w = Math.ceil(p.measureText(text).width) + pad * 2, h = 250;
  const c = canvas(w, h), x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, w, h);
  for (let i = 0; i < w * 3; i++) { x.fillStyle = `rgba(${hash(i) > .5 ? '255,255,255' : '0,0,0'},.045)`; x.fillRect(hash(i + .3) * w, hash(i + .7) * h, 2 + hash(i) * 14, 2); }
  x.font = font; x.fillStyle = fg; x.textBaseline = 'middle'; x.textAlign = 'center'; x.fillText(text, w / 2, h / 2 + 8);
  return board(c, w / h * size * 1.7, size * 1.7);
}
function board(c, W, H, thick = Math.max(.02, H * .035)) {
  const face = new THREE.MeshStandardMaterial({ map: tex(c), roughness: 1 }), g = new THREE.BoxGeometry(W, thick, H).translate(0, thick / 2, 0);
  const m = new THREE.Mesh(g, [edgeMat, edgeMat, face, edgeMat, edgeMat, edgeMat]); m.castShadow = m.receiveShadow = true;
  const o = new THREE.Group(); o.add(m); o.userData = { W, H }; return o;
}
// The headline card. mark(0..1) pulls a yellow highlighter across the second line.
export function card(lines, width) {
  const w = 1400, h = 620, c = canvas(w, h), x = c.getContext('2d'), n = 40;
  const draw = k => {
    x.fillStyle = '#fbf6e9'; x.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(90,70,40,${.03 + .04 * hash(i)})`; x.fillRect(hash(i + .1) * w, hash(i + .6) * h, 2 + hash(i + .2) * 12, 1.5); }
    x.font = '700 212px Georgia'; x.textBaseline = 'middle'; x.textAlign = 'center';
    const tw = x.measureText(lines[1]).width + 50; x.fillStyle = '#ffd42e'; x.beginPath(); const L = w / 2 - tw / 2, R = L + tw * k;
    if (k > 0) { for (let i = 0; i <= n; i++) x.lineTo(L + (R - L) * i / n, 352 + 7 * hash(i)); for (let i = n; i >= 0; i--) x.lineTo(L + (R - L) * i / n, 552 + 8 * hash(i + 50)); x.fill(); }
    x.fillStyle = '#17130f'; x.fillText(lines[0], w / 2, 178, w - 90); x.fillText(lines[1], w / 2, 446, w - 90);
  };
  draw(0); const o = board(c, width, width * h / w, .035), t = o.children[0].material[2].map; let last = 0;
  o.userData.mark = k => { k = Math.round(k * 24) / 24; if (k !== last) { last = k; draw(k); t.needsUpdate = true; } }; return o;
}

export function pencil(len = 3) {
  const o = new THREE.Group(), r = len * .032, add = (g, c, y) => { const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: c, roughness: .55, flatShading: true })); m.position.y = y; m.castShadow = m.receiveShadow = true; o.add(m); };
  add(new THREE.ConeGeometry(r * .3, r * 1, 12).rotateX(Math.PI), '#1b1b1b', r * .5); add(new THREE.CylinderGeometry(r, r * .3, r * 2.6, 12), '#e3bd8b', r * 2.3);
  add(new THREE.CylinderGeometry(r, r, len * .8, 6), '#1f5c4d', r * 3.6 + len * .4); add(new THREE.CylinderGeometry(r * 1.05, r * 1.05, len * .05, 16), '#c9b27a', r * 3.6 + len * .82); add(new THREE.CylinderGeometry(r * .95, r * .95, len * .05, 16), '#d9776c', r * 3.6 + len * .87);
  return o; // the point is at the origin, pointing down
}
export function ruler(len) {
  const w = 3600, h = 260, c = canvas(w, h), x = c.getContext('2d'); x.fillStyle = '#d9a75e'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(120,70,20,${.05 + .08 * hash(i)})`; x.fillRect(hash(i + .4) * w - 300, hash(i + .9) * h, 300 + 700 * hash(i + .2), 2); }
  x.fillStyle = x.strokeStyle = '#2a1a0c'; x.font = '700 60px Arial'; x.textAlign = 'center'; for (let i = 0; i <= 120; i++) { const X = 30 + i * (w - 60) / 120, L = i % 10 ? i % 5 ? 34 : 56 : 86; x.fillRect(X - 2.5, 0, 5, L); if (i % 10 === 0 && i && i < 120) x.fillText(i / 10, X, 145); }
  return board(c, len, len * h / w, .09);
}
export function tent(size, color) {
  const o = new THREE.Group(), g = new THREE.ConeGeometry(size, size * 1.25, 4, 1).rotateY(Math.PI / 4).toNonIndexed(); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 1 })); m.position.y = size * .625; m.castShadow = m.receiveShadow = true; o.add(m);
  const d = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-.22, 0, .712, .22, 0, .712, 0, .72, .31].map(v => v * size), 3)), new THREE.MeshStandardMaterial({ color: '#2a2018', roughness: 1, side: THREE.DoubleSide })); d.geometry.computeVertexNormals(); o.add(d);
  return o;
}

// A folded paper boat, seen from the side and leaning up from the map. Its origin is the bottom of the hull.
export function boat(width = 1, flag = '#c23a28') {
  const o = cutout(x => {
    const face = (c, ...p) => { x.beginPath(); p.forEach(q => x.lineTo(...q)); x.closePath(); x.fillStyle = c; x.fill(); x.save(); x.clip(); };
    const print = (x0, y0, w, n, tilt) => { x.translate(x0, y0); x.rotate(tilt); x.fillStyle = 'rgba(40,34,28,.42)'; for (let i = 0; i < n; i++) for (let k = 0; k < w; k += 46) x.fillRect(k, i * 21, 20 + 22 * hash(i * 31 + k), 7); x.restore(); };
    x.fillStyle = flag; x.beginPath(); x.moveTo(500, 40); x.lineTo(640, 92); x.lineTo(500, 144); x.fill(); x.fillStyle = '#2a2118'; x.fillRect(492, 36, 12, 190);
    face('#f4ecd9', [500, 170], [500, 520], [250, 480]); print(250, 250, 330, 14, -.1); face('#cdbf9f', [500, 170], [750, 480], [500, 520]); print(470, 210, 330, 16, .12);
    face('#a99a7b', [60, 330], [500, 470], [940, 330], [760, 520], [240, 520]); x.restore();
    face('#fbf5e6', [60, 330], [500, 500], [500, 690], [250, 690]); print(60, 370, 460, 16, .3); face('#dccfb1', [940, 330], [750, 690], [500, 690], [500, 500]); print(500, 520, 460, 16, -.3);
    x.strokeStyle = '#6b5d45'; x.lineWidth = 5; x.beginPath(); for (const l of [[[500, 170], [500, 500]], [[60, 330], [500, 500], [940, 330]], [[500, 500], [500, 690]]]) l.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.stroke();
  }, 1000, 740, width, { oy: 690 / 740, edge: 13 });
  o.children.forEach(m => { m.rotation.x = .6; }); const g = new THREE.Group(); g.add(o); return g;
}
// A round-headed map pin. The point is at the origin.
export function pin(size = 1, color = '#c23a28') {
  const o = new THREE.Group(), add = (g, c, y, r) => { const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: c, roughness: r })); m.position.y = y; m.castShadow = m.receiveShadow = true; o.add(m); };
  add(new THREE.CylinderGeometry(size * .035, size * .012, size * .8, 10), '#b9b4aa', size * .4, .4); add(new THREE.SphereGeometry(size * .2, 32, 20), color, size * .9, .35); o.rotation.set(.18, 0, -.22); return o;
}
// A flat-topped little tree, to give life to empty land in close shots.
export function tree(size = .1, color = '#5f6d3a') {
  const o = new THREE.Group(), add = (g, c, y) => { const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: c, roughness: 1, flatShading: true })); m.position.y = y; m.castShadow = m.receiveShadow = true; o.add(m); };
  add(new THREE.CylinderGeometry(size * .06, size * .1, size * .7, 6), '#5b4028', size * .35); add(new THREE.IcosahedronGeometry(size * .6, 1).scale(1, .42, 1), color, size * .8); return o;
}
// A paper arrow along points. reveal(0..1) and tip(0..1) like ribbon.
export function arrow(points, width, color, h = .05, dash = 0) {
  const o = new THREE.Group(), line = ribbon(points, width, color, h, dash), w = width * 2, head = sheet([[-w * .5, w], [w * 1.3, 0], [-w * .5, -w]], paper(color), h + .01), { reveal, tip } = line.userData; o.add(line, head);
  o.userData = { ...line.userData, reveal: k => { reveal(k); const a = tip(Math.max(0, k - .02)), b = tip(k); head.visible = k > .02; head.position.set(b[0], 0, -b[1]); if (head.visible) head.rotation.y = Math.atan2(b[1] - a[1], b[0] - a[0]); } }; return o;
}

// Light that runs around an outline. set(k, strength, spread): k = how far around (0..1), spread grows with the camera distance.
export function glow(shape) {
  let pts = outline(shape); const c = middle(pts); if (pts.length > 160) pts = pts.filter((_, i) => i * 160 % pts.length < 160); // graphics cards allow only a few hundred points here
  const R = Math.max(8, 6 + Math.max(...pts.map(p => Math.hypot(p[0] - c[0], p[1] - c[1])))), P = [...pts, pts[0]].map(p => new THREE.Vector2(p[0] - c[0], p[1] - c[1])), n = P.length, S = [0]; for (let i = 1; i < n; i++) S.push(S[i - 1] + P[i].distanceTo(P[i - 1]));
  const u = { P: { value: P }, S: { value: S.map(s => s / S.at(-1)) }, k: { value: 0 }, power: { value: 0 }, spread: { value: 1 } };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 q; void main(){ q = vec2(position.x, -position.z); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 q; uniform vec2 P[${n}]; uniform float S[${n}]; uniform float k, power, spread;
      void main(){ float d = 1e3; vec2 tip = P[0];
        for (int i = 0; i < ${n - 1}; i++) { if (S[i] > k) break; vec2 a = P[i], b = mix(P[i], P[i + 1], clamp((k - S[i]) / (S[i + 1] - S[i]), 0., 1.)), e = b - a; tip = b; d = min(d, length(q - a - e * clamp(dot(q - a, e) / max(dot(e, e), 1e-6), 0., 1.))); }
        d /= spread; float t = length(q - tip) / spread, run = 1. - smoothstep(.96, 1., k);
        float line = (1. - smoothstep(.01, .024, d)) * 1.5 + .55 * exp(-d * 17.) + .1 * exp(-d * 4.5), spark = run * (2. * exp(-t * 18.) + .35 * exp(-t * 4.5));
        float far = 1. - smoothstep(${(R - 3).toFixed(2)}, ${R.toFixed(2)}, length(q)); gl_FragColor = vec4((vec3(1., .97, .86) * line + vec3(1., .98, .93) * spark) * power * far, 1.); }` });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(2 * R, 2 * R).rotateX(-Math.PI / 2), m); o.userData.set = (k, power, spread) => { u.k.value = k; u.power.value = power; u.spread.value = spread; o.visible = power > .001; }; return o;
}
