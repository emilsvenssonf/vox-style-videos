"""Cuts the map for one Short out of world.json (Natural Earth, public domain) and writes src/mapdata.js.
python map.py --center LON LAT [--span KM] --countries "Namibia" "Botswana" [--rivers "Zambezi"] [--disputed "Bir Tawil"] [--split "Namibia" lon 20.99]
--span is the width of the whole paper map, its height is 1.4 times that. Make it a bit wider than the widest shot (default 2600).
--split cuts one country along a straight lon or lat line: parts["Namibia"] = [west or south side, east or north side].
world.json is found through the VOX_WORLD variable, "world" in video.json, or the skill's data folder."""
import argparse, difflib, json, math, os
here = os.path.dirname(os.path.abspath(__file__))
def world():
    v = json.load(open('video.json', encoding='utf-8')).get('world') if os.path.exists('video.json') else None
    for p in (os.environ.get('VOX_WORLD'), v, os.path.join(here, '..', '..', 'data', 'world.json')):
        if p and os.path.exists(p): return json.load(open(p, encoding='utf-8'))
    raise SystemExit('world.json not found: set VOX_WORLD to its path, or "world" in video.json')
def points(steps):
    x = y = 0; out = []
    for i in range(0, len(steps), 2): x += steps[i]; y += steps[i + 1]; out.append((x, y))
    return out
def near(poly, lon0):                                # a country across the date line moves over as a whole, so no edge runs round the world
    xs = [p[0] for p in poly[0]]; d = round((lon0 * 100 - (min(xs) + max(xs)) / 2) / 36000) * 36000
    return [[(x + d, y) for x, y in r] for r in poly]
def find(kind, names, table):
    got = {}
    for n in names:
        k = next((k for k in table if k.lower() == n.lower()), None)
        if k is None: raise SystemExit(f'no {kind} called "{n}". Close: {", ".join(difflib.get_close_matches(n, table, 5, .4)) or "none"}')
        got[k] = table[k]
    return got
def thin(line, tol):
    """Douglas-Peucker. tol(p) depends only on the point, so two neighbours drop the same points."""
    keep, todo = {0, len(line) - 1}, [(0, len(line) - 1)]
    while todo:
        a, b = todo.pop(); (ax, ay), (bx, by) = xy(line[a]), xy(line[b]); L = math.hypot(bx - ax, by - ay); best, at = 1, None
        for i in range(a + 1, b):
            x, y = xy(line[i]); k = 0 if L == 0 else max(0, min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / L / L)); d = math.hypot(x - ax - k * (bx - ax), y - ay - k * (by - ay)) / tol(x, y)
            if d > best: best, at = d, i
        if at: keep.add(at); todo += [(a, at), (at, b)]
    return [line[i] for i in sorted(keep)]
def thin_rings(rings, tol):
    """Cuts every outline where borders meet, thins each stretch once in one fixed direction, and joins them again: shared borders stay identical."""
    rings = [r[:-1] if r[0] == r[-1] else r for r in rings]; near_by = {}
    for r in rings:
        for i, p in enumerate(r): near_by.setdefault(p, set()).update((r[i - 1], r[(i + 1) % len(r)]))
    out = []
    for r in rings:
        cut = [i for i, p in enumerate(r) if len(near_by[p]) != 2]
        if not cut:                                  # an island or an enclave: start at its lowest point and split at the farthest one
            i = r.index(min(r)); r = r[i:] + r[:i]; cut = [0, max(range(len(r)), key=lambda j: (math.dist(r[j], r[0]), r[j]))]
        new = []
        for a, b in zip(cut, cut[1:] + [cut[0] + len(r)]):
            arc = [r[j % len(r)] for j in range(a, b + 1)]; flip = arc[0] > arc[-1] or (arc[0] == arc[-1] and arc[1] > arc[-2])
            t = thin(arc[::-1] if flip else arc, tol); new += (t[::-1] if flip else t)[:-1]
        out.append(new)
    return out
def side(ring, axis, v, keep_low):
    """The part of an outline on one side of a straight line (Sutherland-Hodgman)."""
    out, ins = [], lambda p: p[axis] <= v if keep_low else p[axis] >= v
    for a, b in zip(ring, ring[1:] + ring[:1]):
        if ins(a): out.append(a)
        if ins(a) != ins(b): k = (v - a[axis]) / (b[axis] - a[axis]); q = [a[0] + k * (b[0] - a[0]), a[1] + k * (b[1] - a[1])]; q[axis] = v; out.append(tuple(q))
    return out
area = lambda r: abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(r, r[1:] + r[:1]))) / 2
def halves(shape, axis, v, keep_low): return [p for p in ([s for s in (side(r, axis, v, keep_low) for r in poly) if len(s) > 2 and area(s) > 1e-5] for poly in shape) if p]
def inside(shape):
    for axis, v, low in ((0, X, True), (0, -X, False), (1, Y, True), (1, -Y, False)): shape = halves(shape, axis, v, low)
    return shape
def join(lines):
    """A river comes in stretches. Longest first, joined end to end: the first line is the main river."""
    todo, out = sorted(lines, key=len, reverse=True), []
    while todo:
        l = todo.pop(0)
        while True:
            m = next((m for m in todo if l[-1] in (m[0], m[-1]) or l[0] in (m[0], m[-1])), None)
            if not m: break
            todo.remove(m); l = l + (m if m[0] == l[-1] else m[::-1])[1:] if l[-1] in (m[0], m[-1]) else (m if m[-1] == l[0] else m[::-1])[:-1] + l
        out.append(l)
    return out

if __name__ == '__main__':
    P = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); P.add_argument('--center', nargs=2, type=float, required=True, metavar=('LON', 'LAT')); P.add_argument('--span', type=float, default=2600)
    for k in ('countries', 'rivers', 'disputed'): P.add_argument('--' + k, nargs='+', default=[], required=k == 'countries')
    P.add_argument('--split', nargs=3, action='append', default=[], metavar=('COUNTRY', 'lon|lat', 'DEGREES')); A = P.parse_args(); W = world()
    lon0, lat0 = A.center; kx, ky = 1.1132 * math.cos(math.radians(lat0)), 1.1106; X, Y = A.span / 200, A.span / 200 * 1.4
    xy = lambda p: ((p[0] / 100 - lon0) * kx, (p[1] / 100 - lat0) * ky); tol = lambda x, y: .005 + .004 * math.hypot(x, y)     # fine in the middle, where the camera gets close
    def shape(polys): return [near([q for q in map(points, poly) if len(q) > 3], lon0) for poly in polys]     # a tiny hole can shrink to one point on the 1 km grid
    def seen(poly): q = [xy(p) for p in poly[0]]; xs, ys = [p[0] for p in q], [p[1] for p in q]; return min(xs) < X and max(xs) > -X and min(ys) < Y and max(ys) > -Y
    C = {}
    for n, _, polys in W['countries']: C[n] = C.get(n, []) + [p for p in shape(polys) if seen(p)]
    D = {}
    for n, _, polys in W['disputed']: D[n] = D.get(n, []) + shape(polys)
    want, wantD = find('country', A.countries, C), find('disputed area', A.disputed, D); C = {n: s for n, s in C.items() if s}
    for n in want: assert n in C, f'{n} is outside the map: check --center and --span'
    flat = [r for s in [*C.values(), *wantD.values()] for poly in s for r in poly]; done = iter(thin_rings(flat, tol))
    fit = lambda s: inside([[[xy(p) for p in next(done)] for _ in poly] for poly in s]); C = {n: fit(s) for n, s in C.items()}; wantD = {n: fit(s) for n, s in wantD.items()}
    parts = {}
    for n, ax, v in A.split:
        n = next(iter(find('country in --countries', [n], {k: 1 for k in want}))); assert ax in ('lon', 'lat'), '--split needs lon or lat'; i = ax == 'lat'; at = xy((float(v) * 100,) * 2)[i]; parts[n] = [halves(C[n], int(i), at, True), halves(C[n], int(i), at, False)]
    R = {}
    for n, lines in find('river', A.rivers, W['rivers']).items():
        out = []
        for l in join([points(l) for l in lines]):
            run = []
            for p in map(xy, thin(l, tol)):
                if abs(p[0]) < X and abs(p[1]) < Y: run.append(p)
                elif run: out.append(run); run = []
            out.append(run)
        R[n] = sorted((r for r in out if len(r) > 1), key=len, reverse=True)
    def js(v): return json.dumps(v, separators=(',', ':'), ensure_ascii=False)
    def rnd(v): return [rnd(q) for q in v] if isinstance(v, (list, tuple)) else round(v, 3)
    os.makedirs('src', exist_ok=True)
    with open('src/mapdata.js', 'w', encoding='utf-8') as f:
        f.write(f'''// Made by map.py from Natural Earth (public domain). 1 unit = 100 km, x runs east, y runs north, (0, 0) is {lon0} E, {lat0} N. On the desk z = -y.
// A shape is [[outline, hole, ...], ...]. Fine for a story, not for navigation.
export const at = (lon, lat) => [(lon - {lon0}) * {kx:.5f}, (lat - {lat0}) * {ky}];
export const box = {{ x0: {-X}, x1: {X}, y0: {-Y:.3f}, y1: {Y:.3f} }};
export const land = {js(rnd([p for s in C.values() for p in s]))};
export const countries = {js({n: rnd(C[n]) for n in want})};
export const parts = {js({n: rnd(v) for n, v in parts.items()})};
export const disputed = {js({n: rnd(s) for n, s in wantD.items()})};
export const rivers = {js({n: rnd(r) for n, r in R.items()})};
''')
    for n, s in [*((n, C[n]) for n in want), *wantD.items()]: q = [p for poly in s for p in poly[0]]; print(f'{n}: {sum(area(p[0]) - sum(map(area, p[1:])) for p in s) * 1e4:,.0f} km2 on the map, x {min(p[0] for p in q):.1f} to {max(p[0] for p in q):.1f}, y {min(p[1] for p in q):.1f} to {max(p[1] for p in q):.1f}')
    for n, r in R.items(): print(f'{n}: {len(r)} lines, the first runs from', *('(%.1f, %.1f)' % p for p in (r[0][0], r[0][-1])))
    print('src/mapdata.js', os.path.getsize('src/mapdata.js') // 1024, 'KB')
