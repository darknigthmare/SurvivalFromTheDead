"""Extract only feature geometry, widths and public elevations for the westward route."""
import hashlib
import json
from pathlib import Path
import sys
import osmium

folder = Path(sys.argv[1])
sources = {
    'utrecht_netherlands.osm.pbf': '8522f893d9c9c201d19d8fc0e39a038ad25fb21f6832370d4d257b4b495b9fa7',
    'monaco.osm.pbf': '36c0f0029ed838897322382611b67e8e5e7bcb07d5b17a25f3574dec54f1c23c',
    'N43E007.hgt': '10266c1825e5961f68ac06887276694c95627dcca38793547889691a6acf658c',
}
for src, digest in sources.items():
    if hashlib.sha256((folder / src).read_bytes()).hexdigest() != digest:
        raise ValueError(f'Unexpected input {src}')

features = dict(houses=[], roads=[], water=[], green=[], bridges=[])
slopes = dict(steps=[], tunnels=[], bridges=[], walls=[])
for n,file in enumerate(list(sources)[:2]):
    for w in osmium.FileProcessor(str(folder / file), osmium.osm.WAY | osmium.osm.NODE).with_locations():
        if not w.is_way() or not w.nodes or any(not p.location.valid() for p in w.nodes):
            continue
        t = w.tags
        road = t.get('highway')
        pts = [(p.lon, p.lat) for p in w.nodes]
        closed = len(pts) >= 4 and pts[0] == pts[-1]
        if len(pts) < 2:
            continue
        west, south, east, north = (7.417,43.737,7.429,43.745) if n else (5.045,52.095,5.142,52.103)
        if max(p[0] for p in pts) < west or min(p[0] for p in pts) > east or max(p[1] for p in pts) < south or min(p[1] for p in pts) > north:
            continue
        width = 10 if road in ['primary','secondary','trunk','motorway'] else 2 if road in ['path','footway','steps','cycleway'] else 6
        if n:
            if road == 'steps': slopes['steps'].append([width,pts])
            if t.get('barrier') in ['retaining_wall','wall']: slopes['walls'].append([0,pts])
            if road and t.get('tunnel') == 'yes': slopes['tunnels'].append([width,pts])
            if road and t.get('bridge') == 'yes': slopes['bridges'].append([width,pts])
            continue
        if closed and t.get('building'):
            levels = t.get('building:levels','')
            features['houses'].append([int(levels) if levels.isdigit() else 0,pts])
        elif road and t.get('tunnel') != 'yes':
            features['roads'].append([width,pts])
            if t.get('bridge') == 'yes': features['bridges'].append([width,pts])
        elif closed and (t.get('natural') == 'water' or t.get('waterway') == 'riverbank'):
            features['water'].append([0,pts])
        elif closed and (t.get('leisure') == 'park' or t.get('landuse') in ['grass','meadow','forest']):
            features['green'].append([0,pts])
for data, name in [(features, 'corridor'), (slopes, 'slopes')]:
    print(name, {k:len(v) for k,v in data.items()})
    (folder / (name+'.json')).write_text(json.dumps(data))
