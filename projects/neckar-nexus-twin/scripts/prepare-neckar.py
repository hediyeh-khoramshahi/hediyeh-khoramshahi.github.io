"""Prepare the Neckar Nexus twin data from official LGL LoD2 CityGML tiles and an OpenStreetMap snapshot.
Usage: python prepare-neckar.py <dir with LoD2_32_515_5404_2_bw.zip, LoD2_32_515_5406_2_bw.zip, osm-full.json, osm-poi.json> <out dir>
Adapted from the Augustenstraße Urban Twin pipeline (scripts/prepare-geodata.py)."""
import json, math, zipfile, re, collections, sys
from pathlib import Path
from xml.etree import ElementTree as ET
from pyproj import Transformer
from shapely.geometry import Polygon, LineString, Point, MultiPolygon, box
from shapely.ops import unary_union, polygonize, linemerge

P = Path(sys.argv[1]).resolve(); OUT = Path(sys.argv[2]).resolve(); OUT.mkdir(parents=True, exist_ok=True)
tr = Transformer.from_crs(4326, 25832, always_xy=True)
# Corridor axis along the Neckar in central Bad Cannstatt: König-Karls-Brücke area (south) to Mühlsteg area (north).
A_WGS = (9.2115, 48.8000); B_WGS = (9.2155, 48.8085)
a = tr.transform(*A_WGS); b = tr.transform(*B_WGS)
length = math.dist(a, b); ux = (b[0]-a[0])/length; uy = (b[1]-a[1])/length
origin = ((a[0]+b[0])/2, (a[1]+b[1])/2)
# shift the model 120 m west, across the axis, so both banks of the Neckar sit inside the extent
origin = (origin[0]-120*uy, origin[1]+120*ux)
limits = (-length/2-80, length/2+80, -450, 450)
def local(x, y):
    dx, dy = x-origin[0], y-origin[1]
    return (dx*ux+dy*uy, dx*uy-dy*ux)
def xy(lon, lat): return local(*tr.transform(lon, lat))
def r(v): return round(v, 2)
def pt(p): return [r(p[0]), r(p[1])]
def inside(p, m=0): return limits[0]-m <= p[0] <= limits[1]+m and limits[2]-m <= p[1] <= limits[3]+m
def mean(ps): return (sum(x[0] for x in ps)/len(ps), sum(x[1] for x in ps)/len(ps))
def strip(ps): return ps[:-1] if ps and ps[0] == ps[-1] else ps
FRAME = box(limits[0], limits[2], limits[1], limits[3])
def rings(geom, tol=0.6):
    """Exterior rings of a (multi)polygon clipped to the frame, as point lists."""
    g = geom.intersection(FRAME).simplify(tol)
    if g.is_empty: return []
    parts = [g] if g.geom_type == 'Polygon' else [x for x in getattr(g, 'geoms', []) if x.geom_type == 'Polygon']
    return [[pt(p) for p in list(x.exterior.coords)[:-1]] for x in parts if x.area > 4]

data = json.load(open(P/'osm-full.json'))
ts = data['osm3s']['timestamp_osm_base']
roads, trees, greens, bridges = [], [], [], []
water_parts = []
def width(t):
    try: return min(30, max(1.0, float(t.get('width', ''))))
    except: return {'trunk': 16, 'primary': 13, 'secondary': 12, 'tertiary': 9, 'residential': 8, 'living_street': 6, 'service': 3.5, 'footway': 1.6, 'path': 1.4,
                    'cycleway': 1.8, 'pedestrian': 6, 'steps': 1.8, 'unclassified': 7, 'track': 3}.get(t.get('highway'), 4.5)
def clip_line(ps):
    g = LineString(ps).intersection(FRAME)
    if g.is_empty: return []
    parts = [g] if g.geom_type == 'LineString' else [x for x in getattr(g, 'geoms', []) if x.geom_type == 'LineString']
    return [[pt(p) for p in x.coords] for x in parts if x.length > .5]
GREEN = {('leisure', 'park'), ('leisure', 'garden'), ('leisure', 'playground'), ('leisure', 'pitch'), ('landuse', 'grass'), ('landuse', 'recreation_ground'),
         ('landuse', 'meadow'), ('landuse', 'forest'), ('natural', 'wood'), ('natural', 'scrub'), ('natural', 'grassland'), ('landuse', 'allotments'), ('leisure', 'nature_reserve')}
for e in data['elements']:
    t = e.get('tags', {})
    if e['type'] == 'node' and t.get('natural') == 'tree':
        q = xy(e['lon'], e['lat'])
        if inside(q):
            try: h = float(t.get('height', 9))
            except: h = 9
            try: d = float(t.get('diameter_crown', 6))
            except: d = 6
            trees.append({'p': pt(q), 'h': r(min(25, max(2, h))), 'r': r(min(9, max(1, d/2))), 'estimatedHeight': 'height' not in t})
    elif e['type'] == 'way' and 'geometry' in e:
        ps = [xy(p['lon'], p['lat']) for p in e['geometry']]
        if 'highway' in t:
            for ch in clip_line(ps):
                rec = {'p': ch, 'name': t.get('name', ''), 'kind': t['highway'], 'w': r(width(t))}
                if t.get('bridge') in ('yes', 'viaduct'): rec['bridge'] = 1
                roads.append(rec)
                if t.get('bridge') in ('yes', 'viaduct') and t['highway'] not in ('service',):
                    bridges.append({'p': ch, 'name': t.get('bridge:name') or t.get('name', ''), 'kind': t['highway']})
        elif t.get('natural') == 'water' and len(ps) > 3:
            try:
                pg = Polygon(ps).buffer(0)
                if pg.intersects(FRAME): water_parts.append(pg)
            except Exception: pass
        elif any((k, t.get(k)) in GREEN for k in ('leisure', 'landuse', 'natural')) and len(ps) > 3:
            try:
                pg = Polygon(ps).buffer(0)
                if pg.intersects(FRAME):
                    for ring in rings(pg): greens.append({'name': t.get('name', ''), 'kind': t.get('leisure') or t.get('landuse') or t.get('natural'), 'p': ring})
            except Exception: pass
    elif e['type'] == 'relation' and t.get('natural') == 'water':
        outers = [LineString([xy(p['lon'], p['lat']) for p in m['geometry']]) for m in e.get('members', []) if m.get('role') == 'outer' and m.get('geometry')]
        inners = [LineString([xy(p['lon'], p['lat']) for p in m['geometry']]) for m in e.get('members', []) if m.get('role') == 'inner' and m.get('geometry')]
        po = list(polygonize(linemerge(outers))) if outers else []
        pi = list(polygonize(linemerge(inners))) if inners else []
        if po:
            g = unary_union(po)
            if pi: g = g.difference(unary_union(pi))
            if g.intersects(FRAME): water_parts.append(g)
water = unary_union(water_parts).buffer(0)
# The river itself: the largest water body in the frame (Neckar, including the lock canal); smaller ponds (Wilhelma) stay as water but not as "river".
river_parts = [g for g in (water.geoms if hasattr(water, 'geoms') else [water]) if g.intersection(FRAME).area > 20000]
river = unary_union(river_parts)
water_rings = rings(water, .5)
river_in = river.intersection(FRAME)
print('water area in frame m2', round(water.intersection(FRAME).area), 'river', round(river_in.area))
# distance bands from the river edge (land only), 100 m steps
land = FRAME.difference(water)
bands = {}
for d in range(100, 600, 100):
    bands[d] = rings(river.buffer(d, 16).intersection(land).buffer(0), 1.0)
# ------------- everyday places (POIs)
poi = json.load(open(P/'osm-poi.json'))
CAT = [
    ('food', lambda t: t.get('amenity') in ('cafe', 'restaurant', 'fast_food', 'ice_cream', 'bar', 'pub', 'biergarten', 'food_court')),
    ('community', lambda t: t.get('amenity') in ('community_centre', 'place_of_worship', 'social_facility', 'library', 'arts_centre', 'theatre', 'social_centre', 'cinema', 'townhall', 'events_venue', 'youth_centre') or t.get('social_facility')),
    ('education', lambda t: t.get('amenity') in ('school', 'kindergarten', 'college', 'university', 'childcare', 'music_school', 'language_school')),
    ('play', lambda t: t.get('leisure') in ('playground', 'pitch', 'sports_centre', 'fitness_station', 'park', 'garden') ),
    ('shop', lambda t: 'shop' in t and t['shop'] not in ('vacant',)),
    ('transit', lambda t: t.get('highway') == 'bus_stop' or t.get('railway') in ('tram_stop', 'station', 'halt')),
]
places = []; seen = set()
for e in poi['elements']:
    t = e.get('tags', {})
    lat = e.get('lat') or (e.get('center') or {}).get('lat'); lon = e.get('lon') or (e.get('center') or {}).get('lon')
    if lat is None: continue
    q = xy(lon, lat)
    if not inside(q): continue
    cat = next((c for c, f in CAT if f(t)), None)
    if not cat: continue
    key = (cat, t.get('name', ''), round(q[0]/15), round(q[1]/15)) if cat == 'transit' else (e['type'], e['id'])
    if key in seen: continue
    seen.add(key)
    dist = Point(q).distance(river)
    kind = t.get('amenity') or t.get('shop') or t.get('leisure') or t.get('railway') or t.get('highway')
    places.append({'p': pt(q), 'cat': cat, 'kind': kind, 'name': t.get('name', ''), 'd': round(dist)})

# playgrounds and pitches mapped as areas also count as everyday play places (at their centroid)
for gr in greens:
    if gr['kind'] in ('playground', 'pitch'):
        c = Polygon(gr['p']).centroid
        places.append({'p': pt((c.x, c.y)), 'cat': 'play', 'kind': gr['kind'], 'name': gr['name'], 'd': round(c.distance(river))})
# river crossings: bridge segments that actually span the river polygon, grouped by name
cross = {}
for br in bridges:
    ln = LineString(br['p'])
    if ln.intersects(river):
        nm = br['name'] or ('Footbridge' if br['kind'] in ('footway', 'path', 'cycleway') else 'Road bridge')
        cross.setdefault(nm, {'name': nm, 'kind': br['kind'], 'p': br['p']})
crossings = list(cross.values())
# statistics per walking band: green share of land within the band, from mapped green polygons
green_union = unary_union([Polygon(gr['p']).buffer(0) for gr in greens if len(gr['p']) > 2])
band_stats = {}
for d in range(100, 600, 100):
    zone = river.buffer(d, 16).intersection(land)
    band_stats[str(d)] = {'landM2': round(zone.area), 'greenM2': round(zone.intersection(green_union).area)}
frame_land = round(land.area)

print('places', collections.Counter(p['cat'] for p in places)); print('crossings', [c['name'] for c in crossings]); print(band_stats)
# side of river: which bank a point is on (left/west vs right/east bank) using the river centre line
river_lines = [LineString([xy(p['lon'], p['lat']) for p in e['geometry']]) for e in data['elements']
               if e['type'] == 'way' and e.get('tags', {}).get('waterway') == 'river' and e.get('tags', {}).get('name') == 'Neckar' and 'geometry' in e]
centre = linemerge(unary_union(river_lines))
street = {'source': '© OpenStreetMap contributors, ODbL 1.0', 'timestamp': ts, 'originUtm': pt(origin), 'north': pt((uy, -ux)), 'east': pt((ux, uy)), 'epsg': 25832,
          'bounds': [r(v) for v in limits], 'corridorLength': r(length), 'roads': roads, 'treeFeatures': trees, 'greens': greens, 'water': water_rings,
          'bands': {str(k): v for k, v in bands.items()}, 'bandStats': band_stats, 'frameLandM2': frame_land, 'crossings': crossings, 'places': places,
          'centerWgs84': [round((A_WGS[1]+B_WGS[1])/2, 6), round((A_WGS[0]+B_WGS[0])/2, 6)]}
(OUT/'streets-data.js').write_text('window.STREET_DATA='+json.dumps(street, separators=(',', ':'), ensure_ascii=False)+';\n')
print('roads', len(roads), 'trees', len(trees), 'greens', len(greens), 'bridges', len(bridges), 'water rings', len(water_rings))
# ------------- LoD2 CityGML
g = 'http://www.opengis.net/gml'; bns = 'http://www.opengis.net/citygml/building/1.0'; core = 'http://www.opengis.net/citygml/1.0'
tag = lambda n, s: f'{{{n}}}{s}'
surftypes = {'GroundSurface': 0, 'WallSurface': 1, 'RoofSurface': 2, 'ClosureSurface': 1, 'OuterCeilingSurface': 2, 'OuterFloorSurface': 0}
buildings = []; seenb = set(); sc = collections.Counter(); tiles = []
for fpath in sorted(P.glob('LoD2_32_515_*.zip')):
    tiles.append(fpath.stem)
    with zipfile.ZipFile(fpath) as z:
        for fname in z.namelist():
            if not fname.endswith('.gml') or not re.search(r'_(515|516)_(5404|5405|5406)_1_BW', fname): continue
            print('parsing', fname, flush=True)
            with z.open(fname) as f:
                for event, e in ET.iterparse(f, events=('end',)):
                    if e.tag != tag(core, 'cityObjectMember'): continue
                    bb = next(iter(e), None)
                    if bb is None or bb.tag not in [tag(bns, 'Building'), tag(bns, 'BuildingPart')]: e.clear(); continue
                    bid = bb.get(tag(g, 'id'), '')
                    if not bid or bid in seenb: e.clear(); continue
                    first = bb.find('.//'+tag(g, 'Polygon')+'//'+tag(g, 'posList'))
                    if first is None or not first.text: e.clear(); continue
                    v = list(map(float, first.text.split())); p0 = local(v[0], v[1])
                    if not inside(p0, 110): e.clear(); continue
                    raw = []; allxy = []; groundz = []
                    for s in bb.iter():
                        ty = surftypes.get(s.tag.rsplit('}', 1)[-1])
                        if ty is None: continue
                        for polygon in s.iter(tag(g, 'Polygon')):
                            txt = polygon.find('./'+tag(g, 'exterior')+'//'+tag(g, 'posList'))
                            if txt is None or not txt.text: continue
                            v = list(map(float, txt.text.split()))
                            if len(v) % 3 or len(v) < 9: continue
                            vv = strip([tuple(v[i:i+3]) for i in range(0, len(v), 3)])
                            if len(vv) < 3: continue
                            p3 = [(*local(x, y), z) for x, y, z in vv]
                            allxy += p3
                            if ty == 0: groundz.extend(p[2] for p in p3)
                            raw.append((ty, p3))
                    if not raw or not allxy or not inside(mean(allxy)): e.clear(); continue
                    base = min(groundz or [p[2] for p in allxy]); height = max(p[2] for p in allxy)-base
                    if height < .15 or height > 130: e.clear(); continue
                    seenb.add(bid)
                    ground = []; faces = []
                    for ty, p3 in raw:
                        l3 = [[r(p[0]), r(p[1]), r(p[2]-base)] for p in p3]
                        sc[ty] += 1
                        if ty == 0: ground.append(l3)
                        else: faces.append([ty, l3])
                    if not faces: e.clear(); continue
                    cen = mean(allxy)
                    buildings.append({'id': bid, 'center': pt(cen), 'height': r(height), 'elev': r(base), 'd': round(Point(cen).distance(river)), 'ground': ground, 'faces': faces})
                    e.clear()
print('buildings', len(buildings), 'surfaces', sum(sc.values()), flush=True)
(OUT/'buildings-data.js').write_text('window.BUILDING_DATA='+json.dumps({'source': '© Landesamt für Geoinformation und Landentwicklung Baden-Württemberg (LGL), Datenlizenz Deutschland – Namensnennung 2.0',
    'extracted': '2026-12-26', 'tiles': tiles, 'buildings': buildings, 'surfaceCount': sum(sc.values()),
    'coordinateSystem': 'ETRS89 / UTM 32N; elevations DHHN2016. Relative height shown over flattened ground.'}, separators=(',', ':'), ensure_ascii=False)+';\n')
