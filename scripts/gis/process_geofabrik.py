"""Process the local Geofabrik Bangladesh shapefile archive into compact indexes.

The archive is read through GDAL's /vsizip/ virtual filesystem; it is never
extracted into Git or copied into the deployment bundle. Roads are inspected
and counted but the existing compact OSM graph remains the routing source.
"""
from pathlib import Path
import json, time, math
import geopandas as gpd
import pyogrio

ROOT = Path(__file__).resolve().parents[2]
ZIP = ROOT / "data/raw/geo/bangladesh-latest-free.shp.zip"
OUT = ROOT / "data/processed/geofabrik"
PILOT = (91.0, 24.4, 92.5, 25.3)  # minx,miny,maxx,maxy
SOURCE = {"name": "Geofabrik/OpenStreetMap", "url": "https://download.geofabrik.de/asia/bangladesh.html", "license": "OpenStreetMap ODbL", "archive": str(ZIP.relative_to(ROOT))}

def clean_json(value):
    if isinstance(value, float) and not math.isfinite(value):
        return None
    if isinstance(value, dict):
        return {key: clean_json(item) for key, item in value.items()}
    if isinstance(value, (list, tuple)):
        return [clean_json(item) for item in value]
    return value

def path(layer): return f"/vsizip/{ZIP.as_posix()}/{layer}.shp"
def read(layer, columns, bbox=None): return pyogrio.read_dataframe(path(layer), columns=columns, bbox=bbox)
def records(frame, kind):
    result = []
    for row in frame.itertuples(index=False):
        d = row._asdict(); geom = d.pop("geometry", None)
        if geom is None or geom.is_empty: continue
        point = geom if geom.geom_type == "Point" else geom.representative_point()
        result.append({"id": str(d.get("osm_id")), "name": d.get("name") or None, "nameBn": None, "type": d.get("fclass") or kind, "position": [round(point.y, 7), round(point.x, 7)], "source": "geofabrik-osm", "sourceId": str(d.get("osm_id")), "attributes": {k: v for k, v in d.items() if k not in {"osm_id", "name"} and v is not None}})
    return result
def write(name, data, coverage):
    OUT.mkdir(parents=True, exist_ok=True); value = {"schemaVersion": "1.0.0", "generatedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "coverage": coverage, "source": SOURCE, "records": data}
    target = OUT / name; target.write_text(json.dumps(clean_json(value), allow_nan=False, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8"); return target.stat().st_size

def main():
    started = time.perf_counter(); OUT.mkdir(parents=True, exist_ok=True)
    layers = {"places": "gis_osm_places_free_1", "pois": "gis_osm_pois_free_1", "roads": "gis_osm_roads_free_1", "waterways": "gis_osm_waterways_free_1", "transport": "gis_osm_transport_free_1"}
    counts = {k: pyogrio.read_info(path(v))["features"] for k, v in layers.items()}
    places = read(layers["places"], ["osm_id", "fclass", "name", "population", "geometry"])
    places = places[places["name"].notna()]
    national = records(places, "place")
    # POI layer is filtered to healthcare and emergency-relevant classes only.
    poi = read(layers["pois"], ["osm_id", "fclass", "name", "geometry"])
    useful = poi[poi["fclass"].fillna("").str.contains("hospital|clinic|doctors|pharmacy|fire_station|police|救", case=False, regex=True)]
    national += records(useful, "facility")
    dedup = {f"{r['type']}:{r['sourceId']}": r for r in national}
    # Attach only geometry-valid administrative identifiers; never join by name.
    points = gpd.GeoDataFrame(list(dedup.values()), geometry=gpd.points_from_xy([r["position"][1] for r in dedup.values()], [r["position"][0] for r in dedup.values()]), crs="EPSG:4326")
    for level in (1, 2, 3):
        boundary = gpd.read_file(ROOT / f"data/raw/boundaries/ADM{level}.geojson")[['shapeID', 'shapeName', 'geometry']]
        joined = gpd.sjoin(points[["id", "geometry"]], boundary, how="left", predicate="within").drop_duplicates("id")
        lookup = joined.set_index("id")[['shapeID', 'shapeName']].to_dict("index")
        for record in dedup.values():
            match = lookup.get(record["id"], {})
            record[f"adm{level}"] = {"id": match.get("shapeID"), "name": match.get("shapeName")} if match.get("shapeID") else None
    write("bangladesh-location-index.json", list(dedup.values()), "Bangladesh national; named places plus filtered emergency/health POIs")
    for name, layer, cols in [("pilot-facilities.json", "pois", ["osm_id", "fclass", "name", "geometry"]), ("pilot-waterways.json", "waterways", ["osm_id", "fclass", "name", "width", "geometry"]), ("pilot-transport.json", "transport", ["osm_id", "fclass", "name", "geometry"])]:
        frame = read(layers[layer], cols, PILOT); write(name, records(frame, layer), "Sylhet/Sunamganj pilot bounds")
    summary = {"generatedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "source": SOURCE, "crs": "EPSG:4326", "archiveBytes": ZIP.stat().st_size, "layerFeatureCounts": counts, "nationalLocationRecords": len(dedup), "processingSeconds": round(time.perf_counter() - started, 3), "roads": "inspected only; existing roads-pilot graph is reused"}
    (OUT / "manifest.json").write_text(json.dumps(summary, indent=2) + "\n", encoding="utf-8"); print(json.dumps(summary, indent=2))
if __name__ == "__main__": main()
