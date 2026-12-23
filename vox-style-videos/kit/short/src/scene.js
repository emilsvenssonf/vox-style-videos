// STARTER: a tiny finished story. Replace the set, the cameras and pose() with your own.
// Rule 1: every time comes from when('line word'), never from a typed second, because a new voice moves all the words.
// Rule 2: a picture depends only on the time, so any frame can be drawn on its own. Never keep anything from the frame before.
import * as geo from './mapdata.js';                                  // made by map.py
import { paper, sheet, hand } from './parts.js';
import { YELLOW, RED, LAND, light, END, when as w, key, hold, add, place, desk, piece, label, film } from './stage.js';

// ---- the set: desk, all land as background, then the countries of this story in strong colours
desk(geo.box);
add(sheet(geo.land, paper(LAND, 'relief'), .05));
place(sheet(geo.countries['South Africa'], paper(YELLOW, 'relief', '#6b3f00'), .05), .05);
const lesotho = piece(geo.countries.Lesotho, paper(RED, 'relief', '#4d0f08'), .05, .05), H = lesotho.userData.home;   // a loose piece with a dark hole under it
const push = add(hand('#1f5058', '#b9d6d4'));

// ---- cameras: x, z, distance, elevation, turn. The opening zooms from WIDE to HOME while the light runs round the shape
const HOME = [H.x, H.z - .4, 13, 66, 0], WIDE = [-1, 1, 62, 74, -8];
const ARRIVE = w('0 sits'), LEAVE = w('1 Africa', 'b') + .5;
const shots = [
  [w('0 another', 'b'), H.x, H.z - .4, 12, 65, 2],
  [w('1 Lesotho'), H.x, H.z, 15, 62, -3], [w('1 neighbour'), -2.4, .6, 38, 66, 2], [w('1 Africa', 'b'), -2.4, .6, 36, 66, 0],
];

// ---- labels: text, letter height, x, z, tilt, from, to
label('LESOTHO', .4, H.x, H.z + 1.75, -.03, w('1 Lesotho'), w('1 only'));
label('SOUTH AFRICA', .62, -3.1, 2.6, .04, w('1 South') - .1, LEAVE - .3, light);

// ---- where every paper is. time is exact, t is time in steps of 1/12 s: use t for anything that moves
function pose(time, t) {
  // the piece is lifted out and put back: [time, x, height, z, turn]
  const [x, y, z, turn] = key([[0, H.x, .05, H.z, 0], [w('1 It'), H.x, .05, H.z, 0], [w('1 Lesotho'), H.x, .8, H.z + .1, -.08], [w('1 and'), H.x, .7, H.z + .1, .05], [w('1 only'), H.x, .05, H.z, 0], [END, H.x, .05, H.z, 0]], t);
  lesotho.position.set(x, y, z); lesotho.rotation.y = turn;
  // a hand comes in from the top of the screen, presses the piece back in and leaves
  const [away] = key([[w('1 Lesotho', 'b'), 7], [w('1 only'), 0], [w('1 only', 'b'), 0], [w('1 neighbour', 'b'), 14]], t);
  hold(push, time, H.x, y + .1, H.z - away, 2.6, 'north'); push.visible = time > w('1 Lesotho', 'b') && away < 13;
}

film({ wide: WIDE, home: HOME, arrive: ARRIVE, leave: LEAVE, shots, pose, glow: { shape: geo.countries.Lesotho, on: lesotho },
  headline: { lines: ['A country in', 'a country'], x: H.x, z: H.z - 2.55, width: 3.1, mark: w('0 another'), out: w('1 It') } });
