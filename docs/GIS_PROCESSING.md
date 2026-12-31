# GIS processing and deployment package

## Packaged pilot

The deployment catalog references three checked-in assets under `public/data/processed/`:

- `osm/roads-pilot.json`: bounded OSM API city extract with ordered node IDs, geometry, original way tags, retrieval metadata, attribution, and ODbL 1.0 license.
- `boundaries/adm2-pilot.geojson`: geoBoundaries 2020 Sylhet and Sunamganj ADM2 features with CC BY 3.0 IGO source metadata.
- `population/adm2-worldpop-2020.json`: WorldPop 2020 population-count raster sums for those ADM2 areas with CC BY 4.0 source metadata and method/limitations.

The map extract was requested for bbox `91.845,24.895,91.86,24.91` and filtered to routable highway ways using the existing road-class exclusions in `scripts/gis/extract_pbf_roads.py`. The package contains only the processed pilot assets; raw downloads, full-country extracts, and Python environments are excluded. Road access/oneway tags are retained, but turn restrictions, detailed vehicle profiles, live road conditions, and flood safety are not modeled.
