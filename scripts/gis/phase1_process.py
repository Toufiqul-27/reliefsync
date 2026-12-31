"""Validate and preprocess ReliefSync Phase 1 data.

Run with .venv\\Scripts\\python.exe scripts/gis/phase1_process.py.
Outputs are deliberately limited to the Sylhet/Sunamganj pilot area.
"""
from __future__ import annotations

import json
import math
import re
import time
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import rasterio
from rasterio.mask import mask
from shapely.geometry import box, mapping, shape

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / "data" / "raw"
OUT = ROOT / "data" / "processed"
OUT.mkdir(parents=True, exist_ok=True)
BOUNDS = (24.4, 25.3, 91.0, 92.5)  # minlat, maxlat, minlon, maxlon


def read_json(path: Path):
    value = json.loads(path.read_text(encoding="utf-8-sig"))
    return repair_mojibake(value)


def repair_mojibake(value):
    """Repair UTF-8 text decoded once as Latin-1; leave normal text unchanged."""
    if isinstance(value, str):
        if any(token in value for token in ("à", "á", "â", "ã", "Ð", "Ñ")):
            try:
                repaired = value.encode("latin1").decode("utf-8")
                if repaired != value:
                    return repaired
            except (UnicodeEncodeError, UnicodeDecodeError):
                pass
        return value
    if isinstance(value, list): return [repair_mojibake(item) for item in value]
    if isinstance(value, dict): return {key: repair_mojibake(item) for key, item in value.items()}
    return value


def write_json(path: Path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def feature_name(feature):
    p = feature.get("properties", {})
    return str(p.get("shapeName") or p.get("name") or p.get("NAME_1") or p.get("NAME_2") or p.get("NAME_3") or "")


def pilot_features(path: Path):
    data = read_json(path)
    pilot = box(BOUNDS[2], BOUNDS[0], BOUNDS[3], BOUNDS[1])
    if path.name == "ADM2.geojson":
        return {"type": "FeatureCollection", "features": [f for f in data.get("features", []) if feature_name(f).casefold() in {"sylhet", "sunamganj"}]}
    if path.name == "ADM1.geojson":
        return {"type": "FeatureCollection", "features": [f for f in data.get("features", []) if feature_name(f).casefold() == "sylhet"]}
    if path.name == "ADM3.geojson":
        adm2 = read_json(RAW / "boundaries" / "ADM2.geojson")
        target = [shape(f["geometry"]) for f in adm2.get("features", []) if feature_name(f).casefold() in {"sylhet", "sunamganj"}]
        pilot = target[0].union(target[1]) if len(target) == 2 else pilot
    result = []
    for f in data.get("features", []):
        try:
            geom = shape(f["geometry"])
            if geom.is_valid and geom.intersects(pilot):
                result.append(f)
        except (KeyError, TypeError, ValueError):
            continue
    return {"type": "FeatureCollection", "features": result}


def coord_from_element(element):
    if "lat" in element and "lon" in element:
        return [float(element["lat"]), float(element["lon"])]
    if element.get("center"):
        return [float(element["center"]["lat"]), float(element["center"]["lon"])]
    return None


def filter_osm(path: Path):
    data = read_json(path)
    adm2 = read_json(RAW / "boundaries" / "ADM2.geojson")
    target = [shape(f["geometry"]) for f in adm2.get("features", []) if feature_name(f).casefold() in {"sylhet", "sunamganj"}]
    pilot = target[0].union(target[1]) if len(target) == 2 else box(BOUNDS[2], BOUNDS[0], BOUNDS[3], BOUNDS[1])
    elements = []
    for e in data.get("elements", []):
        c = coord_from_element(e)
        b = e.get("bounds")
        inside = c and pilot.contains(shape({"type": "Point", "coordinates": [c[1], c[0]]}))
        overlaps = b and pilot.intersects(box(b["minlon"], b["minlat"], b["maxlon"], b["maxlat"]))
        if inside or overlaps:
            elements.append(e)
    data["elements"] = elements
    return data


def population_rows(boundary_path: Path, raster_path: Path, label: str):
    boundaries = pilot_features(boundary_path)["features"]
    rows = []
    with rasterio.open(raster_path) as src:
        for f in boundaries:
            try:
                values, _ = mask(src, [mapping(shape(f["geometry"]))], crop=True, filled=False)
                arr = values[0]
                valid = arr.compressed().astype(float)
                total = float(valid.sum()) if valid.size else 0.0
                rows.append({"id": f["properties"].get("shapeID"), "name": feature_name(f), "level": label,
                             "populationEstimate": round(total, 2), "validCells": int(valid.size), "unit": "persons"})
            except ValueError:
                rows.append({"id": f["properties"].get("shapeID"), "name": feature_name(f), "level": label,
                             "populationEstimate": None, "validCells": 0, "unit": "persons", "warning": "no raster overlap"})
    return rows


def age_sex_rows(boundary_path: Path):
    boundaries = pilot_features(boundary_path)["features"]
    age_dir = RAW / "population" / "agesex"
    groups = {"childrenUnder5": ["00", "01"], "adults65Plus": ["65", "70", "75", "80", "85", "90"]}
    outputs = []
    with rasterio.open(age_dir / "bgd_t_00_2025_CN_1km_R2025A_UA_v1.tif") as ref:
        for f in boundaries:
            row = {"id": f["properties"].get("shapeID"), "name": feature_name(f), "level": "ADM2", "unit": "persons"}
            geom = [mapping(shape(f["geometry"]))]
            for key, ages in groups.items():
                total = 0.0
                for age in ages:
                    with rasterio.open(age_dir / f"bgd_t_{age}_2025_CN_1km_R2025A_UA_v1.tif") as src:
                        total += float(mask(src, geom, crop=True, filled=False)[0][0].compressed().sum())
                row[key] = round(total, 2)
            for sex in ("f", "m"):
                total = 0.0
                for age in ["00", "01", "05", "10", "15", "20", "25", "30", "35", "40", "45", "50", "55", "60", "65", "70", "75", "80", "85", "90"]:
                    with rasterio.open(age_dir / f"bgd_{sex}_{age}_2025_CN_1km_R2025A_UA_v1.tif") as src:
                        total += float(mask(src, geom, crop=True, filled=False)[0][0].compressed().sum())
                row[f"{sex}Population"] = round(total, 2)
            outputs.append(row)
    return outputs


def validate_raster(path: Path):
    with rasterio.open(path) as src:
        return {"path": str(path.relative_to(ROOT)), "valid": bool(src.crs), "crs": str(src.crs),
                "width": src.width, "height": src.height, "count": src.count, "dtype": src.dtypes[0],
                "nodata": src.nodata, "bounds": [src.bounds.left, src.bounds.bottom, src.bounds.right, src.bounds.top],
                "resolution": list(src.res), "finiteSample": bool(np.isfinite(src.read(1, window=((0, min(10, src.height)), (0, min(10, src.width))))).any())}


def main():
    started = time.perf_counter()
    manifest = {"generatedAt": datetime.now(timezone.utc).isoformat(), "pilotBounds": BOUNDS, "datasets": [], "missing": [], "invalid": [], "validated": []}
    candidates = [
        "boundaries/ADM1.geojson", "boundaries/ADM2.geojson", "boundaries/ADM3.geojson",
        "geo/roads.json", "geo/locations.json", "geo/hospitals.json", "geo/rivers.json", "geo/shelters.json",
        "weather/sylhet.json", "weather/sunamganj.json", "history/sylhet-weather.json", "history/sunamganj-weather.json",
        "history/sylhet-discharge.json", "history/sunamganj-discharge.json", "population/metadata.json",
        "population/bangladesh-2025-100m.tif", "population/bangladesh-2025-1km.tif",
    ]
    for rel in candidates:
        path = RAW / rel
        if not path.exists():
            manifest["missing"].append(rel); continue
        try:
            record = {"path": rel, "bytes": path.stat().st_size, "format": path.suffix.lower().lstrip(".")}
            if path.suffix.lower() == ".tif": record.update(validate_raster(path))
            else:
                value = read_json(path); record["jsonType"] = type(value).__name__
                if isinstance(value, dict) and "elements" in value: record["records"] = len(value["elements"])
                if isinstance(value, dict) and "features" in value: record["records"] = len(value["features"])
            manifest["datasets"].append(record); manifest["validated"].append(rel)
        except Exception as exc:
            manifest["invalid"].append({"path": rel, "error": f"{type(exc).__name__}: {exc}"})
    for path in sorted((RAW / "population" / "agesex").glob("*.tif")):
        try:
            record = validate_raster(path); record["bytes"] = path.stat().st_size
            manifest["datasets"].append(record); manifest["validated"].append(str(path.relative_to(ROOT)))
        except Exception as exc:
            manifest["invalid"].append({"path": str(path.relative_to(ROOT)), "error": f"{type(exc).__name__}: {exc}"})

    for level in ("ADM1", "ADM2", "ADM3"):
        fc = pilot_features(RAW / "boundaries" / f"{level}.geojson")
        write_json(OUT / "boundaries" / f"{level.lower()}-pilot.geojson", fc)
    for name in ("roads", "locations", "hospitals", "rivers", "shelters"):
        write_json(OUT / "osm" / f"{name}-pilot.json", filter_osm(RAW / "geo" / f"{name}.json"))
    write_json(OUT / "population" / "adm2-1km-estimates.json", population_rows(RAW / "boundaries" / "ADM2.geojson", RAW / "population" / "bangladesh-2025-1km.tif", "ADM2"))
    write_json(OUT / "population" / "adm2-100m-estimates.json", population_rows(RAW / "boundaries" / "ADM2.geojson", RAW / "population" / "bangladesh-2025-100m.tif", "ADM2"))
    write_json(OUT / "population" / "adm3-1km-estimates.json", population_rows(RAW / "boundaries" / "ADM3.geojson", RAW / "population" / "bangladesh-2025-1km.tif", "ADM3"))
    write_json(OUT / "population" / "adm2-agesex-estimates.json", age_sex_rows(RAW / "boundaries" / "ADM2.geojson"))
    write_json(OUT / "climate" / "historical.json", {k: read_json(RAW / "history" / f"{k}.json") for k in ("sylhet-weather", "sunamganj-weather", "sylhet-discharge", "sunamganj-discharge")})
    manifest["processingSeconds"] = round(time.perf_counter() - started, 3)
    manifest["methodology"] = {"population": "sum valid WorldPop 2025 1km raster cells intersecting each boundary; estimates are not victims or verified demand", "geometry": "WGS84 pilot bounding-box intersection; source geometries retained", "osm": "Overpass records whose point/way bounds overlap pilot bounds", "limitations": ["No 100m zonal aggregation in this first pass", "Age-sex rasters are validated by file inventory but not aggregated until age definitions are confirmed", "Climate files are preserved for schema-specific normalization"]}
    write_json(OUT / "dataset-manifest.json", manifest)
    print(json.dumps({"validated": len(manifest["validated"]), "missing": manifest["missing"], "invalid": manifest["invalid"], "processingSeconds": manifest["processingSeconds"]}, indent=2))


if __name__ == "__main__":
    main()
