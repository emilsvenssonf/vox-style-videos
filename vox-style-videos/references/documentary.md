# The documentary format

1920x1080, 30 fps. Real film, real documents and big type, drawn on one canvas by `src/scene.js`. The numbers below were measured on a finished documentary of this kind.

## The look
- A new shot about every 2 seconds, most of them 1.5 to 3.3 s. Hard cuts only.
- Everything that stands still gets a slow push-in: 3-5% in 3 seconds.
- Yellow `#fdfd00` only points at things: marker, pen, a year, a letter that arrives. Never use it for decoration.
- Red paper table `#a24132`, with faint symbols. Years are 15% of the picture height, in the centre, in old-style numbers.
- Nearly every picture is real film or a real document. No burned-in captions. A small credit at the top left.
- Never the same kind of shot three times in a row. Use the TV and the table once or twice a minute.

## The project
| | |
|---|---|
| `script.txt`, `cues.json` | one spoken line per line (the first is line 0), and the time of each word |
| `src/scene.js` | your shots. It starts as a small starter that runs without footage: replace all of it |
| `src/kit.js`, `assets/` | the helpers, the font, the TV set and the paper. Normally left alone |
| `clips/NAME/`, `img/` | what `bake.py` makes from your downloads. Keep those in `footage/` |

## Shots
`play([[start, draw, 'fast'], ...])` runs the film. A shot ends where the next one starts, and shots must be more than .3 s apart. `draw(t, T)` gets `t` = seconds since the shot began and `T` = seconds since the video began. `'fast'` adds real motion blur in the first .62 s: use it for dives and landing cards.

```js
const I = await images('p3.png'), TITLE = [.337, .647, .688, .657];
play([
  [0, t => film('ships', t, { from: 2, look: BW, by: 'National Archives' })],
  [at(1, 'report') - .06, (t, T) => { page(I.p3, path(t, [[0, .5, .5, 1.2], [.4, .51, .65, .47], [3, .51, .65, .43, 'slow']])); marker(TITLE, ph(T, at(1, 'study'), at(1, 'flights', 'b'))); paper(); }, 'fast'],
]);
```

**Time**
- `at(line, word, side)`: when a word starts, or ends with `'b'`. The word can be its first letters, or its place: 0 is the first, -1 the last. The same word twice in a line: use the place.
- `ph(t, a, b)`: 0 to 1 between two seconds. `out(k)` lands softly, `io(k)` starts and lands softly. `mix(a, b, k)`, `clamp(x)`, `END`.

**Film**
- `film(clip, t, { from, speed, z: [1, 1.05], d: 3, cx, cy, look, by })`: full screen. `from` = second in the clip, `z` = push-in over `d` seconds, `cx`/`cy` = which part stays in view (0 left/top, 1 right/bottom), `look` = a CSS filter such as `BW`, `by` = the credit.
- `television(clip, t, { from, speed, z, by })`: the film on an old TV, always black-and-white, with static in the first moment.
- `await frame(clip, second)`: one picture of a clip, for a card.

`film` and `television` have to be awaited when something is drawn over them: `async (t, T) => { await film(...); year(...); }`.

**Type** (`s` = seconds since the word, so `T - at(...)`)
- `year(text, s)`: yellow, over any picture.
- `reveal(text, s, steps)`: a name, letter by letter, yellow and then white. `steps` = seconds for the whole word, or a list with the second of each letter when it is spelled out.
- `credit(text, 'dark')`: `'dark'` on white pages. `fadeOut(T)`: last in the last shot.

**Documents.** A camera is `[centre x, centre y, width seen]` and a box is `[left, top, right, bottom]`, all as parts of the page from 0 to 1.
- `path(t, [[second, x, y, width], ...], ease)`: the camera at `t`. A fifth value `'slow'` makes that part a steady drift.
- `page(img, camera)` first, then `focus(box, k)` (all but the box blurs), `marker(box, k, seed)`, and `paper(crumple)` last.
- `toBlack(box)` after `page()`: the page turns black and only the boxed words stay, in yellow. For the turn in the story.

**Red table**
- `table(t, () => { ... }, ['atom', 'star', 'moon'])`: pick 2-4 quiet symbols that fit the topic: `star`, `ring`, `cross`, `atom`, `moon`, `wave`, or your own `g => { ... }` that draws lines around 0,0.
- `card(img, { from: [x, y, turn], to: [x, y, turn], k, h, crop, border, crumple, cutout })`: a page or print slides in. `crop` = `[left, top, width, height]`. A photo print: `border: 28, crumple: .15`. A see-through PNG: `cutout: true`.
- `ring(x, y, rx, ry, s)`, `arrow(from, bend, to, s)`, `pen(points, k, width)`: yellow pen, in pixels.

**The rest**
- `planet(img, t, { x, y, h, look, by })`: one thing alone on black.
- `layer(w, h)`: an empty canvas for your own drawing. Its `.canvas` works everywhere an image does, also in `page()`: that is how to make a simple map or diagram. Write "Drawn map" in the credit.
- `c`, `W`, `H`, `YELLOW`, `grain(t, a)`, `vignette(a)`: for anything else on the canvas.

## bake.py
```
python bake.py clip NAME FILE START SECONDS [--crop auto|w:h:x:y] [--wide]
python bake.py page NAME FILE.pdf PAGE        (or an image instead of the PDF)
python bake.py still NAME IMAGE
```
- `clip` cuts off black bars, deinterlaces only when the film needs it, and cleans up old 4:3 film. Wide film stays as it is. Add 1 second to what the shot needs: after its last picture a clip stands still.
- `page` needs a scan: one picture per page. If it says there is none, save that page as a large PNG and give it that.
- To find START, make a contact sheet, one picture every 2 seconds, 10 in a row. This one starts at 60 s:
  `ffmpeg -ss 60 -t 100 -i FILE -vf "fps=1/2,scale=190:-2,tile=10x5" -frames:v 1 look.jpg`
- To find a box on a page, open `img/NAME.png` and divide the pixels by its width and height. Then draw a still and correct it.

## Which shot for which sentence
| The words | The shot |
|---|---|
| a date | film of that time, `year()` on the number |
| a name or code name | dark, grey film and `reveal()` |
| "there is a report" | the cover lands on the red table, `arrow()` on "report" |
| a title or quote | `page()` close up, `marker()` runs with the voice |
| who, where, which department | a dive: fast `path()`, then `focus()` and `marker()` |
| the news broke | the newsreel's own title on the `television()` |
| something happened | the film of it, full screen, no type |
| a place | a drawn map on `page()`, dive in, `ring()` |
| a size or number | a drawn diagram with a `pen()` line and the number |
| a thing or a person | a photo print on the table with a `ring()` |
| "but", "so why" | `toBlack()`, or one thing on black |

## Known mistakes
- **Headlines need time.** A shot people have to read stays on screen for at least 1.5 s after the voice stops. Ask for that pause in `script.txt`, like `[2.4]`.
- **Years come on the word**, not on the cut. `year()` already comes .06 s early.
- **Don't show the answer early.** A map label must not give away a name that the next line reveals.
- **Black-and-white film needs `look: BW`.** Old copies have colour fringes that you only see in the full size.
- **Crumpled paper is flat triangles with sharp folds.** Smooth, shiny bumps look like glass. Keep that in mind if you replace `assets/crumple.webp`.
- **The first pictures of a clip can belong to the shot before it**, or be half of a dissolve. Draw a still at the start of every film shot, and move START.
- **White edges.** A camera wider than 1 shows the end of the page. Fine for a document, wrong for a map.
- **Real film only.** Generated pictures are for props like the TV set, never for people, places, events, documents or headlines. No picture for a line? Use type, the table or a drawing that is clearly a drawing.
- **Rights are per film**, not per website. Check each one, and mute it.
