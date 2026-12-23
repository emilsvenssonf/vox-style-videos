# The SHORT format

A vertical paper map on a wooden desk, 1080x1920, 24 fps, 25-60 seconds. Paper pieces, hands and labels move on it while a voice tells one odd thing about a place. Everything is drawn in code (three.js), with real borders.

## Files in a project
| File | What it is |
|---|---|
| `script.txt` | one spoken line per line. Line 0 is the first |
| `cues.json` | when each word is spoken. Made by `voice.py`, never by hand |
| `map.py` -> `src/mapdata.js` | the map: land, countries, rivers, disputed areas |
| `src/scene.js` | **the story. This is the file you write.** The starter in it already runs |
| `src/parts.js` | paper things: sheets, strings, labels, hands, boat ... |
| `src/stage.js` | the engine: word times, movement, desk, camera, captions. Leave it alone |
| `sounds.py` | the sounds, on the same words as the pictures |

## Plan first
1. **One map, one moving thing.** Name the thing (a piece of land, a boat, a line) and follow it from start to end. If two things compete, cut one.
2. Write one row per line: what you see, what moves, on which word, how wide the camera is.
3. **First picture = last picture**, so the Short loops. `film()` does this. Let the last line lead back to the first.
4. Paper moves 12 times a second (the `t` in `pose(time, t)`), the camera moves on every picture. Keep it so: this is what makes it look handmade.
5. Captions are automatic: up to three words, the spoken one yellow. They fill y 1450-1570 of 1920.

## The map
`python map.py --center LON LAT --span KM --countries "Namibia" "Zambia" --rivers "Zambezi" --disputed "Bir Tawil" --split "Namibia" lon 20.99`
- `--span` is the width of the whole map in km (height = 1.4 times that). The widest shot shows about 0.3 x distance units across, 1 unit = 100 km. Distance 64 needs a span of about 2600 or more, plus what the camera pans.
- `--split` cuts a country along a straight line into `parts.Namibia = [west or south, east or north]`. Use it when a piece of a country has to move.
- It prints sizes and positions: use them to place cameras and labels. It is flat, so sizes far north or south of the centre are off. Never read an area for the script from it.
- `import * as geo`: `geo.land`, `geo.countries.Namibia`, `geo.parts`, `geo.disputed`, `geo.rivers.Zambezi[0]` (the main line, check its direction), `geo.box`, `geo.at(lon, lat)` -> `[x, y]`.
- **x runs east, y runs north. On the desk z = -y**, so south is +z, towards the viewer. Shapes and lines take `[x, y]`; positions, labels and cameras take `x, z`.
- Small details end at about 1 km. Rivers are rougher and can sit a few km from a border.

## stage.js
| Helper | What it does |
|---|---|
| `when('6 ten')`, `when('6 ten', 'b')` | second at which "ten" in line 6 starts, or ends. `'6 the#2'` = the second "the". The start of the word is enough |
| `END` | length of the film |
| `film({wide, home, arrive, leave, shots, pose, glow, headline})` | starts everything. Cameras are `[x, z, distance, elevation, turn]`, `shots` have the time in front. `glow: {shape, on, y}`: light around a shape, `on` = the loose piece it rides on. `headline: {lines: [2 lines], x, z, width, mark, out}` |
| `desk(geo.box)` | table, white frame, sea |
| `add(o, x, y, z)`, `place(sheet, y)` | put a thing on the desk; put a sheet at its own place on the map |
| `piece(shape, paper, y = .05, thick = .035)` | a loose piece with a dark hole under it. `y = .1` when it lies on top of a country. Its place is `userData.home` |
| `label(text, size, x, z, tilt, from, to, light)` | a strip that slaps down and leaves. size = letter height in units. `light` = white, `{bg, fg}` = your colours |
| `key([[time, a, b], ...], t)` | smooth values between times. Stops with an error when times are out of order |
| `slap(o, time, from, to, y, height)` | falls on the map, gone at `to` |
| `pop(o, time, from, to)` | stands up with a small bounce (tents, trees) |
| `reveal(line, time, from, to, gone)` | draws a ribbon or arrow, returns 0..1 |
| `trace(pencil, line, k, time, from, to, scale)` | the pencil follows the line while it is drawn |
| `hold(hand, time, x, y, z, scale, 'north' or 'south')` | puts the fingertip at x, z. North comes from the top of the screen |
| `swing(o, time, seed, amount)` | shaky hand-held tilt |
| `on(time, from, to)`, `twos`, `clamp`, `ease`, `lerp(a, b, k)`, `dist(time)` | small tools. `dist` = camera distance: multiply a size by it to keep it equally big on screen |
| `YELLOW RED BONE LAND SEA INK` | the colours |

## parts.js
| Part | Arguments |
|---|---|
| `paper(color, kind, ink)` | kinds: `plain`, `relief` (land), `dots` (loose pieces), `sea`, `wood`, `hole` |
| `sheet(shape, paper, thick)` | one outline, one piece with holes, or many pieces |
| `ribbon(points, width, color, height, dash)` | river, border, string. `userData.reveal(k)`, `userData.tip(k)` |
| `arrow(points, width, color, height, dash)` | the same with a head |
| `cutout(draw, w, h, width, {ox, oy, edge, layers, thick})` | anything you draw on a canvas, cut out with a white edge. `halftone(canvas)` first makes it look like newspaper |
| `hand(sleeve, stripe, width)`, `boat(width, flag)`, `pin(size, color)`, `tree(size, color)`, `tent(size, color)` | ready-made things |
| `pencil(length)`, `ruler(length)`, `strip(text, size, colors)`, `card([line, line], width)`, `glow(shape)` | used by the helpers above, or on their own |
| `outline(shape)`, `hash(n)` | the outer edge as points; a fixed "random" number 0..1. Never use `Math.random` |

Heights: land .05, countries .1, rivers and lines .1-.12, labels .13, hands and boats .12-.5.

## Recipes
| Story beat | Shot |
|---|---|
| Opening, first 1.5 s | wide (distance 60-75) with a waiting spark, zoom to the place, light runs around it, headline card lands. Distance home = shape width / 0.23 |
| "It lies between A and B" | pull out to 50-60, two labels on their two words |
| A year | black label with only the year, on its word |
| Someone draws a border | ruler slides in, `reveal` + `trace`, distance 17-21 |
| Two countries, a deal | a hand from the north, one from the south, a paper between them |
| Land changes hands | `piece` goes up or is pushed by a hand, or a sheet in the new colour slaps onto it |
| "X times bigger" | lay copies of the small shape on the big one |
| A journey or a plan | dashed `arrow`, camera moves along with its tip |
| Something blocks the way | go close (6-9), slap the obstacle down with `cutout`, let the moving thing stop and fall |
| Ending | the piece back in place, zoom out to the first picture |

Change the camera on most lines and let it drift a little while it stays: a still camera looks frozen.

## Mistakes we made
- **A moved piece must leave a dark hole.** Paper of the same colour under it looks as if nothing moved. `piece()` does it.
- **Open wide and zoom in with the light.** A static close-up as the first picture tells nobody where they are.
- **Labels**: check that they don't cover each other, a hand, or the captions (y 1450-1570), and that both ends stay inside the frame until they leave. End a label before the camera moves on.
- **Never paint a disputed area as belonging to one side without saying so**, in the voice or on a label. The map data shows who controls a place today, which is not a verdict, and not the borders of the past.
- Close shots of empty land look dead: add trees, or go wider.
- White things on white water, yellow on yellow: check the contrast in the stills.
- Big things in a close shot are huge in the next one: hide them before the camera goes, or size them with `dist(time)`.
- Two times that are close together can swap with a new voice. Then `key` stops with the seconds: move one of them to another word.
- Never keep a value from the picture before. Several browsers draw the frames in parallel.
