# GIS processing

Run `\.venv\Scripts\python.exe scripts/gis/phase1_process.py` from the repository root. The script reads only local files under `data/raw/` and writes reviewable artifacts under `data/processed/`.

The pilot is the union of the Sylhet and Sunamganj ADM2 geometries from `ADM2.geojson`. ADM1/ADM2/ADM3 boundaries are intersected with that union. OSM Overpass records are retained when their point, center, or way bounds intersect the same union. Source geometries and OSM attribution metadata are retained; no national-scale raw file is rewritten.

The manifest records file size, JSON record count, raster CRS, dimensions, nodata, bounds, resolution, and a finite-value sample. Missing and invalid files are separate from validated files. JSON is read as UTF-8 with BOM support and output is written as UTF-8 with Bengali text preserved.

The current run validates 77 local datasets and generates boundary, OSM, population, age-sex, and climate outputs. Raw PBF/ZIP data and `.venv` remain excluded from version control.
