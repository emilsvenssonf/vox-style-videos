// A STARTER to replace: four shots that work with any two-line script and no footage, to see that everything runs.
// A shot is [start, draw(t, T), 'fast'?]. t = seconds since the shot began, T = seconds since the video began. It ends where the next one starts.
// Take every start from a word: at(1, 'moon') is when "moon" is said in the second line (lines count from 0), at(1, 'moon', 'b') when it ends, at(1, -1) the last word.
// Cut about .06 s before the word. Real files: python bake.py, then film('NAME', t) for clips/NAME and (await images('p1.png')).p1 for img/p1.png.
import { at, ph, out, mix, layer, path, page, paper, marker, ring, arrow, table, card, year, planet, reveal, fadeOut, play } from './kit.js';

// A title page made in code. Only for your own words: never draw something that looks like a real document
const g = layer(1700, 2200); g.fillStyle = '#fff'; g.fillRect(0, 0, 1700, 2200); g.fillStyle = '#111'; g.textAlign = 'center';
g.font = '700 118px Playfair'; g.fillText('Your title goes here', 850, 900); g.font = '400 56px Playfair'; g.fillText('A starter page, made in code', 850, 1030); g.fillRect(650, 1110, 400, 4);
const PAGE = g.canvas, TITLE = [.203, .373, .797, .411];                               // the box around the title: [left, top, right, bottom], as parts of the page
const second = mix(at(0, 0), at(0, -1), .55), name = at(1, -1);

play([
  // a page: fast move in, slow drift, the marker runs over the title
  [0, t => { page(PAGE, path(t, [[0, .5, .5, 1.5], [.45, .5, .41, .85], [4, .5, .41, .78, 'slow']], out)); marker(TITLE, ph(t, .5, 1.1)); paper(); }, 'fast'],
  // the same page lands on the red table, then an arrow and a ring point at it
  [second, t => table(t, () => { card(PAGE, { from: [1300, 1800, .3], to: [1060, 560, -.04], k: out(ph(t, 0, .45)) }); arrow([330, 330], [520, 170], [690, 420], t - .5); ring(1040, 455, 265, 75, t - .8); }), 'fast'],
  // a year lands on its word
  [at(1, 0) - .06, t => { table(t, () => {}); year('1959', t - .1); }],
  // a name, letter by letter on black, then the fade at the end
  [Math.max(name, at(1, 0) + .5) - .06, (t, T) => { planet(layer(1, 1).canvas, t); reveal('Name', T - name); fadeOut(T); }],
]);
