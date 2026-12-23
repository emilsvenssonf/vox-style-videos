// The story of Bir Tawil. Every picture depends only on the time t, so any frame can be drawn on its own.
import * as geo from './mapdata.js';
import { paper, sheet, ribbon, hand, pencil, ruler, tent, hash } from './parts.js';
import { YELLOW, RED, BONE, LAND, SEA, INK, light, END, when as w, clamp, key, on, slap, pop, swing, reveal, hold, trace, add, place, desk, piece, label as stick, film } from './stage.js';

// ---- the set
desk(geo.box);
add(sheet(geo.land, paper(LAND, 'relief'), .05));
place(sheet(geo.egypt, paper(YELLOW, 'relief', '#6b3f00'), .05), .05); place(sheet(geo.sudan, paper(RED, 'relief', '#4d0f08'), .05), .05);
for (const [p, w] of [[geo.nile, .13], [geo.blueNile, .09], [geo.whiteNile, .09]]) add(ribbon(p, w, SEA, .02), 0, .1, 0);

// Bir Tawil and Hala'ib: loose pieces, each with a dark hole under it
const scrap = piece(geo.birTawil, paper(BONE, 'dots', '#7a5a35')), big = piece(geo.halaib, paper(BONE, 'dots', '#7a5a35'));
const tint = (pts, c, ink) => { const o = sheet(pts, paper(c, 'relief', ink), .03); o.visible = false; return add(o); };
const scrapY = tint(geo.birTawil, YELLOW, '#6b3f00'), scrapR = tint(geo.birTawil, RED, '#4d0f08'), bigY = tint(geo.halaib, YELLOW, '#6b3f00'), bigR = tint(geo.halaib, RED, '#4d0f08');

const straight = add(ribbon(geo.line1899, .075, INK, .05), 0, .1, 0), crooked = add(ribbon(geo.line1902, .075, '#8e1f14', .05), 0, .105, 0);
const glowS = add(ribbon(geo.line1899, .21, '#fff6d8', .03), 0, .1, 0), glowC = add(ribbon(geo.line1902, .21, '#fff6d8', .03), 0, .1, 0);
const ring = add(ribbon(Array.from({ length: 61 }, (_, i) => { const a = i / 60 * 6.6 + 1, r = 1.35 + .06 * Math.sin(a * 2.3); return [-.844 + Math.cos(a) * r * 1.1, -.12 + Math.sin(a) * r]; }), .2, INK, .06), 0, .11, 0);

const hE = add(hand(YELLOW, '#fbe7a8')), hS = add(hand(RED, '#f6d9cf'));
const pen = add(pencil(3)), rule = add(ruler(12.8));
const gone = w('11 And'), label = (text, size, x, z, yaw, a, b, opt) => stick(text, size, x, z, yaw, a, Math.min(b, gone), opt); // nothing but the map and the hands in the ending
label('800 SQ MILES', .125, -.84, .56, .03, w('0 800'), w('1 between'));
label('EGYPT', 1.35, -5.2, -5.2, .05, w('1 Egypt'), w('5 This'), light); label('SUDAN', 1.35, -5.4, 4.9, -.04, w('1 Sudan,'), w('5 This'), light);
label('1899', .62, -6.7, -1.25, .06, w('2 1899'), w('3 they')); label('1902', .42, -.75, -1.3, -.05, w('3 Three'), w('4 two'));
[['4 two', '5 This'], ['7 Egypt', '9 But'], ['10 So', '10 claim']].forEach(([a, b], i) => { label('EGYPT', .27, -.95, -2.0, .04, w(a), w(b) + (i === 0 ? .25 : 0), light); label('SUDAN', .27, -.95, .98, -.03, w(a) + .17, i === 2 ? gone : w(b) + .1, light); });
label('BIR TAWIL', .17, -.84, .68, -.04, w('5 Bir'), w('6 And') + .25);
label("HALA'IB", .25, 1.0, .5, .03, w('6 Hala'), w('9 But'));
label('10× BIGGER', .2, .35, -1.55, -.04, w('6 bigger'), w('7 picks'), light); label('RED SEA', .19, 2.12, -1.18, -.8, w('6 Red'), w('7 picks'), { bg: '#1f5058' });
const tents = [[-1.35, .32, .2], [-.62, .5, .17], [-.2, .35, .15], [.05, -.28, .19], [.62, -.55, .17], [.95, -.86, .2], [1.35, -.62, .16]].map(([x, z, s], i) => ({ o: add(tent(s, ['#f4ead2', '#d9c39a', '#b98d5b'][i % 3]), x, .11, z), i }));
const copies = [[.15, .15], [.95, .13], [1.75, .16], [.3, .42], [1.02, .43], [1.68, .42], [.75, .69], [1.42, .7], [1.1, .94], [1.15, 1.13]].map(([x, y], i) => { const o = sheet(geo.birTawil, paper(['#fff9ea', '#f3e4bf'][i % 2], 'dots', '#7a5a35'), .025); o.scale.set(.74, 1, .82); return { o: add(o), x, z: -y, i }; });

// ---- camera: [time, x, z, distance, elevation, turn]
const HOME = [-.844, .06, 6.7, 67, 0], WIDE = [-2.7, 2.6, 63, 74, -9], ARRIVE = w('0 800') - .1, LEAVE = w('11 away') + .25; // LEAVE is when the ending pulls back out, WIDE is the first and the last frame, ARRIVE is when the zoom arrives
const shots = [
  [w('1 It'), -.844, .04, 6.1, 65, 2],
  [w('1 between') + .1, -3.9, .9, 64, 73, -3], [w('1 and'), -3.7, .8, 60, 72, -1],
  [w('1 one') + .1, -.84, .15, 13.5, 64, 3], [w('1 other', 'b'), -.84, .15, 12.4, 64, 1],
  [w('2 British'), -6.6, -.1, 21, 60, -5], [w('2 drew'), -6.4, 0, 21, 60, -4], [w('2 line', 'b'), .4, 0, 19, 60, 5],
  [w('3 they') + .1, .2, -.25, 17, 62, 3], [w('3 tribes', 'b'), .5, -.35, 15.6, 62, -2],
  [w('4 two'), .45, -.25, 16.2, 58, -3], [w('4 trapped', 'b'), .45, -.25, 15.4, 57, 0],
  [w('5 Bir'), -.84, .2, 7.6, 63, 2], [w('6 And'), -.84, .2, 7.3, 63, 1],
  [w('6 ten'), 1.0, -.42, 13, 64, -2], [w('6 Red', 'b'), 1.15, -.45, 12.6, 64, 0],
  [w('7 straight'), .4, -.35, 15.6, 61, 2], [w('8 Sudan'), .5, -.35, 15, 61, 0], [w('8 crooked'), .45, -.15, 15.4, 61, -2], [w('9 But'), .5, -.15, 15, 61, 0],
  [w('9 hands'), -.8, .1, 8.6, 63, 2], [w('9 side', 'b'), -.8, .1, 8.2, 63, -1],
  [w('10 claim'), .35, -.05, 15.8, 60, -2], [w('10 one', 'b'), .4, .1, 15.4, 60, 1],
  [w('11 both'), -.844, .06, 7.4, 66, 1],
];

// ---- the paper: where everything is at time t
// hands: [time, tip x, tip z, height]. Off the table they wait 9 units away.
const PUSH = .17; // half the height of the scrap: where a fingertip touches its edge
const HX = -.844, HZ = .124, away = 5.5;
const scrapAt = [
  [0, HX, HZ, .1, 0], [w('0 no'), HX, HZ, .1, 0], [w('0 country'), HX, HZ + .02, .42, .09], [w('0 it'), HX, HZ + .02, .38, -.07], [w('1 It'), HX, HZ, .1, 0], [w('1 each'), HX, HZ, .05, 0], [w('1 one') + .1, HX, HZ + .85, .115, -.12], [w('1 belongs'), HX, HZ + .85, .115, -.12], [w('1 to') + .1, HX + .05, HZ - .8, .115, .1], [w('1 other') + .05, HX + .05, HZ - .8, .115, .1], [w('1 other', 'b') + .1, HX, HZ, .115, 0], [w('2 1899'), HX, HZ, .05, 0],
  [w('4 two'), HX, HZ, .05, 0], [w('4 pieces'), HX - .1, HZ + .1, .62, .1], [w('4 got'), HX - .08, HZ + .1, .55, -.06], [w('5 This'), HX, HZ, .05, 0],
  [w('10 claim', 'b'), HX, HZ, .05, 0], [w('10 piece', 'b'), HX - .1, HZ - 1.0, .115, .14], [w('11 And'), HX - .1, HZ - 1.0, .115, .14],
  [w('11 both'), HX, HZ - .1, .115, .05], [w('11 countries'), HX + .03, HZ + .3, .115, -.07], [w('11 keep'), HX - .02, HZ - .26, .115, .06], [w('11 pushing'), HX + .02, HZ + .2, .115, -.05], [w('11 it'), HX, HZ, .1, 0], [END, HX, HZ, .1, 0],
];
const bigAt = [
  [0, 0, 0, .05, 0], [w('4 pieces'), 0, 0, .05, 0], [w('4 of'), .12, -.08, .75, -.05], [w('4 got'), .1, -.08, .66, .04], [w('5 This'), 0, 0, .05, 0],
  [w('10 give'), 0, 0, .05, 0], [w('10 up'), 0, 0, .24, 0], [w('10 one', 'b'), .1, 1.45, .24, -.22], [w('11 that'), .1, 1.5, .24, -.22], [w('11 both'), .3, 5.4, .24, -.4], [w('11 both') + .01, 0, 0, .05, 0],
];

function pose(time, t) {
  const S = key(scrapAt, t), Q = key(bigAt, t), G = big.userData.home;
  scrap.position.set(S[0], S[2], S[1]); scrap.rotation.y = S[3]; big.position.set(G.x + Q[0], Q[2], G.z + Q[1]); big.rotation.y = Q[3];
  const lift = clamp((S[2] - .2) * 3), liftBig = clamp((Q[2] - .2) * 3); swing(scrap, time, 3, .22 * lift); swing(big, time, 8, .1 * liftBig); scrap.rotation.x = .16 * lift; big.rotation.x = .1 * liftBig;
  // coloured sheets land on the two pieces and ride along
  for (const [o, a, b, base] of [[bigY, w('7 gives'), w('8 picks'), big], [bigR, w('8 gives'), w('10 So'), big], [scrapR, w('9 hands'), w('9 other'), scrap], [scrapY, w('9 other'), w('10 So'), scrap]]) { slap(o, time, a, b, base.position.y + .037, 1.3); o.position.x = base.position.x; o.position.z = base.position.z; o.rotation.y = base.rotation.y; }

  if (time < w('4 two') || time >= w('11 both')) { bigY.visible = true; bigY.position.set(big.position.x, big.position.y + .037, big.position.z); bigY.rotation.set(0, big.rotation.y, 0); }
  const k1 = reveal(straight, time, w('2 drew'), w('2 line', 'b') - .15, gone), k2 = reveal(crooked, time, w('3 drew'), w('3 tribes'), gone);
  const flash = (o, spans) => { o.visible = spans.some(([a, b]) => on(time, a, b)); o.userData.reveal(1); o.position.y = .1; };
  flash(glowS, [[w('7 straight'), w('8 Sudan')], [w('9 each'), w('9 to')]]); flash(glowC, [[w('8 crooked'), w('9 But')], [w('9 to'), w('10 So')]]);
  const kr = clamp((t - w('1 between') - .1) / .5); ring.visible = kr > 0 && t < w('1 one'); ring.userData.reveal(kr);

  rule.visible = on(time, w('2 the'), w('3 they')); const R = key([[w('2 the'), 9], [w('2 British') + .12, 0], [w('3 Three'), 0], [w('3 they'), 9]], t); rule.position.set(-3.6, .12, .52 + R[0]); rule.rotation.y = R[0] * .02;
  if (t < w('3 Three')) trace(pen, straight, k1, time, w('2 British'), w('3 Three'), 1.25); else trace(pen, crooked, k2, time, w('3 later'), w('4 Between'), .9);

  for (const { o, i } of tents) { const a = w('3 crooked') + i * .13, b = w('4 Between') + i * .04; pop(o, time, a, b); o.rotation.y = hash(i) * 1.2 - .6; }
  for (const { o, x, z, i } of copies) { const a = w('6 ten') - .1 + i * .085, b = w('7 Egypt') + i * .03; slap(o, time, a, b, .1 + i * .012, 1.1); o.position.x = x; o.position.z = z; o.rotation.y = (hash(i + 4) - .5) * .3; }

  // hands. E comes from the north, S from the south. A pushing fingertip stays on the edge of the scrap.
  const N = S[1] - PUSH, D = S[1] + PUSH, far = 1.35;
  const pE = key([[0, 1], [w('1 and'), 1], [w('1 each'), 0], [w('1 says'), 0], [w('1 belongs') - .1, 1], [w('1 other') - .1, 1], [w('1 other') + .05, 0], [w('1 other', 'b') + .1, 0], [w('2 1899') + .1, 1], [w('11 And'), 1], [w('11 why'), 0], [w('11 countries'), 0], [w('11 countries') + .16, .22], [w('11 keep'), .22], [w('11 keep') + .1, 0], [w('11 pushing') + .05, 0], [w('11 away'), 1]], t)[0];
  const pS = key([[0, 1], [w('1 says'), 1], [w('1 belongs'), 0], [w('1 to') + .1, 0], [w('1 other'), 1], [w('11 that'), 1], [w('11 countries') - .05, .14], [w('11 countries') + .1, 0], [w('11 keep'), 0], [w('11 keep') + .16, .2], [w('11 pushing'), .15], [w('11 it') - .02, 0], [w('11 away') - .02, 0], [w('11 away') + .22, 1]], t)[0];
  const wide = t < w('2 1899') + .2 ? 1.7 : 1, reach = far * wide * 2.4;
  let E = [S[0] + .05, N - pE * reach, wide], F = [S[0] - .05, D + pS * reach, wide], hy = .12;
  if (t > w('2 1899') + .2 && t < w('11 And')) { // grabbing hands in the middle of the story
    const gE = key([[w('7 because'), 1], [w('7 Hala'), 0], [w('8 Sudan'), 0], [w('8 crooked'), 1], [w('10 So'), 1], [w('10 claim', 'b'), 0], [w('10 one'), 0], [w('11 And'), .8]], t)[0], gS = key([[w('8 because'), 1], [w('8 Hala'), 0], [w('9 But'), 0], [w('9 hands'), 1], [w('10 the'), 1], [w('10 give'), 0], [w('10 one', 'b'), 0], [w('11 And'), .8]], t)[0];
    const small = t > w('9 But'), pat = o => (on(time, w(o + ' Hala'), w(o + ' Hala') + .5) && Math.floor(t * 12) % 4 < 2 ? .12 : 0);
    E = small ? [S[0] + .05, S[1] - .06 - gE * away, 1.35] : [1.05, -.5 - gE * away, 1.7]; F = small ? [big.position.x + .15, big.position.z - .1 + gS * away, 1.7] : [1.0, -.42 + gS * away, 1.7]; hy = .2 + pat(t < w('8 Sudan') ? '7' : '8');
  }
  for (const [o, [x, z, s], from] of [[hE, E, 'north'], [hS, F, 'south']]) { hold(o, time, x, hy, z, s, from); o.visible = Math.abs(z) < away && time < LEAVE; }
}

film({ wide: WIDE, home: HOME, arrive: ARRIVE, leave: LEAVE, shots, pose, glow: { shape: geo.birTawil, on: scrap },
  headline: { lines: ['This land has', 'no country'], x: HX + .01, z: -1.05, width: 1.62, mark: w('0 no'), out: w('1 It') } });
