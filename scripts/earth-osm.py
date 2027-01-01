"""Collect OSM geometry only. No account data, addresses, identifiers or POIs."""
from pathlib import Path
import hashlib
import json
import sys
import osmium

# Coordinates are public deployment centres, never device positions.
sources = [
  ('nyc', 'New York', 'West Village', 40.7361, -74.0042, 246, 'nyc.osm.pbf',
   'fa53d4df3c721f1eee7cc541e0c169ea9acbc85a7e4c9cd02fe5e7f142bb4ca1'),
  ('monaco', 'Monaco', 'Monte-Carlo', 43.7410, 7.423, 400, 'monaco.osm.pbf',
   '36c0f0029ed838897322382611b67e8e5e7bcb07d5b17a25f3574dec54f1c23c'),
  ('utrecht', 'Utrecht', 'Wittevrouwen', 52.0990, 5.1351, 246, 'utrecht_netherlands.osm.pbf',
   '8522f893d9c9c201d19d8fc0e39a038ad25fb21f6832370d4d257b4b495b9fa7'),
  ('berlin', 'Berlin', 'Großer Stern', 52.5145, 13.3501, 128, 'berlin-siegessaeule.osm.gz',
   '5c5fee758b250e3506420767fed39452c4f2e69b1cbef25e27e9a73e6f38f9bd'),
]
folder = Path(sys.argv[1])
cities = {}
for key, city, place, lat, lon, extent, filename, digest in sources:
    path = folder / filename
    if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
        raise ValueError(f'Unexpected OSM extract {filename}')
    roads, houses = [], []
    dx, dz = (.007, .0052) if key == 'monaco' else (.006, .0036)
    for way in osmium.FileProcessor(str(path), osmium.osm.WAY | osmium.osm.NODE).with_locations():
        if not way.is_way() or not way.nodes or any(not n.location.valid() for n in way.nodes):
            continue
        building, road = way.tags.get('building'), way.tags.get('highway')
        if not building and not road:
            continue
        if not any(abs(n.lon - lon) < dx and abs(n.lat - lat) < dz for n in way.nodes):
            continue
        pts = [(n.lon, n.lat) for n in way.nodes]
        if building and len(pts) >= 4 and pts[0] == pts[-1]:
            levels = way.tags.get('building:levels', '')
            houses.append([int(levels) if levels.isdigit() else 0, pts])
        elif road and len(pts) > 1 and way.tags.get('tunnel') != 'yes':
            width = 10 if road in ['primary', 'secondary', 'trunk'] else 2 if road in ['path', 'footway', 'steps', 'cycleway'] else 6
            roads.append([width, pts])
    cities[key] = dict(city=city, place=place, lat=lat, lon=lon, extent=extent, roads=roads, houses=houses)
    print(key,len(houses),len(roads),flush=True)
(folder / 'geometry.json').write_text(json.dumps(cities))
