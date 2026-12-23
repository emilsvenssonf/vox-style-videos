// "The Plan to Nuke the Moon", scenes 1 and 2: 22 shots in 46 s. README.md says how to build it.
import { W, H, BW, at, clamp, mix, ph, out, layer, images, film, television, year, reveal, fadeOut, credit, path, page, paper, marker, focus, toBlack, ring, arrow, table, card, planet, play } from './kit.js';
const I = await images('p1.png', 'p3.png', 'p5.png', 'moon.jpg');                     // pages 1, 3 and 5 of the report, and the Moon

const MOON = layer(1920, 1920); MOON.drawImage(I.moon, 0, 0, 1920, 1920);             // the photo is 10 pixels taller than wide

// boxes on the pages: [left, top, right, bottom] as parts of the page
const TITLE = [.3374, .6475, .6883, .6571], AIR = [.142, .186, .881, .212], TECH = [.3805, .8256, .6234, .8367];
const NAMES = [[.4844, .2449, .5688, .2545], [.3768, .2945, .6834, .3061], [.3768, .3087, .6865, .3206], [.3766, .323, .6857, .3356], [.3764, .3372, .6771, .3485], [.3764, .3515, .6771, .3633], [.4799, .3655, .5885, .3749]];
const COVER = [.108, .02, .787, .895];                                                // the bound cover inside scan 3: [left, top, width, height]
const IVY = 'Operation Ivy / National Archives', REEL = 'Universal Newsreel', GREY = 'grayscale(1) contrast(1.18) brightness(.92)';

play([
  // Scene 1: the hook
  [0, t => film('men', t, { from: 1.9, z: [1.04, 1.1], cy: .25, by: IVY })],
  [at(0, 'setting') - .06, t => film('sun', t, { from: 1.5, speed: 4.4, z: [1, 1.06], d: 2, cy: .8, by: IVY })],
  [at(0, 'on') - .04, (t, T) => { const z = 1 + t * .05; planet(MOON.canvas, t, { h: 910 * z, look: GREY, by: 'NASA' }); ring(W / 2 + 165 * z, H / 2 - 150 * z, 118, 104, T - at(0, 'moon')); }],
  [at(1, "isn't") - .04, t => { page(I.p1, path(t, [[0, .46, .52, 1.25], [.42, .495, .112, .52], [2, .495, .112, .485, 'slow']], out)); paper(.5); }, 'fast'],
  [at(2, 'there') - .1, (t, T) => table(t, () => {
    card(I.p5, { crop: [.02, .02, .94, .9], from: [2500, 560, .07], to: [1210, 560, .07], k: out(ph(t, -.05, .4)) });
    card(I.p3, { crop: COVER, from: [700, 1900, -.3], to: [1000, 575, -.035], k: out(ph(t, .1, .55)), h: 980 });
    arrow([240, 330], [440, 130], [600, 436], T - at(2, 'report'));
  }, ['atom', 'star', 'moon']), 'fast'],
  [at(2, 'with') - .06, t => { const k = clamp(t / 1.6); page(I.p3, [.51, mix(.462, .455, k), mix(.56, .5, k)]); paper(); credit('Air Force Special Weapons Center, 1959', 'dark'); }],
  [at(2, 'study') - .2, (t, T) => { // the marker runs over the title, then the page flips to black on "So"
    page(I.p3, [.5128, .6535, mix(.47, .4, clamp(t / 4))]); if (T > at(3, 'so') - .03) return toBlack(TITLE);
    marker(TITLE, ph(T, at(2, 'study') - .08, at(2, 'flights', 'b') - .1)); paper(out(ph(t, .1, 1)) * .8); }],
  [at(3, 'to') - .05, t => planet(MOON.canvas, t, { x: 860, y: 900, h: 1640 + t * 52, look: GREY, by: 'NASA' })],

  // Scene 2: the background
  [at(4, 'well') - .06, async (t, T) => { await film('liftoff', t, { from: .4, look: BW, z: [1.02, 1.09], cy: .45, by: REEL }); year('1957', T - at(4, '1957')); }],
  [at(4, 'the') - .06, t => television('new_title', t, { from: .3 })],
  [at(4, 'first') - .14, t => film('split', t, { from: .45, look: BW, z: [1.45, 1.6], d: 1.4, cx: .82, cy: .45, by: REEL })],
  [at(5, 'radio') - .06, t => film('rays', t, { from: 1.2, look: BW, z: [1.02, 1.08], by: REEL })],
  [at(5, 'could') - .06, t => film('orbit', t, { from: 1.98, speed: .55, look: BW, z: [1.03, 1.12], cy: .3, by: REEL })],
  [at(6, 'two') - .06, t => film('pad', t, { speed: .6, look: BW, z: [1.03, 1.08], cy: .1, by: REEL })],
  [at(6, 'america') - .06, t => film('pad', t, { from: 1, look: BW, z: [1.05, 1.2], cx: .62, cy: .6, by: REEL })],
  [at(7, 'it') - .06, t => film('blast', t, { from: 5, speed: 3.7, look: BW, cy: .7, by: REEL })],
  [at(7, 'ground', 'b') + .85, t => television('bust_title', t, { from: .4, z: 1.03 })],
  [at(8, 'so') - .06, async (t, T) => { await film('orbit', t, { from: 4.2, look: BW + ' brightness(.8) contrast(1.15)', z: [1.02, 1.08], cy: .8, by: REEL }); year('1958', T - at(8, '1958')); }],
  // three dives into the report
  [at(8, 'the') - .08, (t, T) => { page(I.p3, path(t, [[0, .52, .47, .5], [.34, .52, .2, .86], [2.4, .52, .2, .8, 'slow']])); focus(AIR, out(ph(t, .32, .6))); marker(AIR, out(ph(T, at(8, 'air') + .1, at(8, 'quietly') + .1)), 2); paper(); }, 'fast'],
  [at(8, 'team') - .1, t => { page(I.p5, path(t, [[0, .53, .7, .7], [.3, .531, .311, .47], [2, .531, .311, .44, 'slow']])); focus([.37, .243, .69, .376], out(ph(t, .28, .5))); NAMES.forEach((n, i) => marker(n, out(ph(t, .3 + i * .075, .48 + i * .075)), i + 3)); paper(); }, 'fast'],
  [at(8, 'chicago') - .16, t => { page(I.p3, path(t, [[0, .5, .45, .62], [.28, .503, .815, .44], [2, .503, .815, .41, 'slow']])); focus([.355, .768, .656, .839], out(ph(t, .26, .46))); marker(TECH, out(ph(t, .34, .78)), 11); paper(); }, 'fast'],
  [at(9, 'the') - .1, async (t, T) => { await film('dusk', t, { from: 1.2, z: [1.05, 1.14], d: 5, cy: .35, look: BW + ' brightness(.62) contrast(1.1)', by: IVY }); reveal('A119', T - at(9, 'a119') - .02, [0, .42, .7, .92]); fadeOut(T); }],
]);
