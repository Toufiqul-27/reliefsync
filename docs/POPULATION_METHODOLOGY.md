# Population methodology

Population estimates use WorldPop Bangladesh 2025 constrained 1km rasters in their native CRS and units. For each administrative geometry, valid raster cells intersecting the geometry are masked and summed. ADM2 and ADM3 outputs are separate and must not be summed together.

Age-sex indicators use the 1km age-sex rasters. `childrenUnder5` sums the `00` and `01` bands. `adults65Plus` sums `65`, `70`, `75`, `80`, `85`, and `90`. Female and male totals sum all 20 available age bands for the respective sex. The interpretation of these band labels must be confirmed against the WorldPop release metadata before external publication.

These are modeled 2025 population estimates. They are not confirmed disaster victims, verified relief demand, or evidence that a road or settlement is accessible. Raster uncertainty, boundary vintage, cell-edge effects, and age-band definitions should be disclosed with any downstream use. The processing script records valid-cell counts and writes machine-readable JSON under `data/processed/population/`.
