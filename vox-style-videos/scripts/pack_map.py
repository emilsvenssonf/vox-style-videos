"""python pack_map.py FOLDER: rebuilds data/world.json from Natural Earth's GeoJSON files (public domain). Only needed to update the map data."""
import json, os, sys
src, here = sys.argv[1], os.path.dirname(os.path.abspath(__file__))
load = lambda n: json.load(open(os.path.join(src, n + '.geojson'), encoding='utf-8'))['features']
def pack(line, grid=100):                      # 0.01 degree grid, repeats dropped, stored as steps. Neighbours share the same points, so borders still match
    out, last = [], None
    for lon, lat, *_ in line:
        p = (round(lon * grid), round(lat * grid))
        if p == last: continue
        out += p if last is None else (p[0] - last[0], p[1] - last[1]); last = p
    return out
def rings(g): polys = [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']; return [r for r in ([pack(x) for x in p] for p in polys) if len(r[0]) >= 8]
def lines(g): return [pack(x) for x in ([g['coordinates']] if g['type'] == 'LineString' else g['coordinates'])]
name = lambda p, *k: next((str(p[x]).lstrip('\ufeff') for x in k if p.get(x)), '')
countries = [[name(f['properties'], 'NAME_EN', 'ADMIN'), f['properties']['ADM0_A3'], rings(f['geometry'])] for f in load('ne_10m_admin_0_countries')]
disputed = [[name(f['properties'], 'BRK_NAME', 'NAME'), f['properties']['ADM0_A3'], rings(f['geometry'])] for f in load('ne_10m_admin_0_disputed_areas')]
rivers = {}
for f in load('ne_50m_rivers_lake_centerlines'):
    n = name(f['properties'], 'name_en', 'name')
    if n and f['geometry']: rivers.setdefault(n, []).extend(lines(f['geometry']))
d = dict(about='Natural Earth 1:10m countries and disputed areas, 1:50m rivers (naturalearthdata.com). Public domain. Each line: first point as lon*100, lat*100, then steps. countries: [name, code, [[outline, holes...], ...]]', countries=countries, disputed=disputed, rivers=rivers)
out = os.path.join(here, '..', 'data', 'world.json'); json.dump(d, open(out, 'w', encoding='utf-8'), separators=(',', ':'), ensure_ascii=False); print(len(countries), 'countries,', len(disputed), 'disputed areas,', len(rivers), 'rivers,', os.path.getsize(out) // 1024, 'KB')
