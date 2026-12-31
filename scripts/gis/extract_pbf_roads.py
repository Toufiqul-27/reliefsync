"""Extract pilot roads from the downloaded Geofabrik PBF using pyosmium."""
import json
from pathlib import Path
import osmium

ROOT = Path(__file__).resolve().parents[2]; source = ROOT / "data/raw/geo/bangladesh-latest.osm.pbf"; out = ROOT / "data/processed/osm/roads-pilot-from-pbf.json"
BOX = (24.4, 25.3, 91.0, 92.5)

class Handler(osmium.SimpleHandler):
    def __init__(self): super().__init__(); self.elements = []
    def way(self, way):
        highway = str(way.tags.get("highway", ""))
        if not highway or highway in {"footway", "path", "steps", "pedestrian", "cycleway", "bridleway", "corridor", "construction", "proposed"}: return
        geometry = []
        try:
            for node in way.nodes:
                if not node.location.valid(): return
                geometry.append({"lat": node.location.lat, "lon": node.location.lon})
        except Exception: return
        if not geometry: return
        lats = [p["lat"] for p in geometry]; lons = [p["lon"] for p in geometry]
        if max(lats) < BOX[0] or min(lats) > BOX[1] or max(lons) < BOX[2] or min(lons) > BOX[3]: return
        self.elements.append({"type": "way", "id": way.id, "nodes": [n.ref for n in way.nodes], "geometry": geometry, "tags": dict(way.tags)})

h = Handler(); h.apply_file(str(source), locations=True); out.write_text(json.dumps({"source": str(source.relative_to(ROOT)), "elements": h.elements}, ensure_ascii=False), encoding="utf-8"); print(json.dumps({"ways": len(h.elements), "outputBytes": out.stat().st_size}))
