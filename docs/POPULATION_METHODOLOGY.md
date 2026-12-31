# Packaged population methodology

The deployment asset `public/data/processed/population/adm2-worldpop-2020.json` contains estimates for Sylhet and Sunamganj ADM2. It was generated from WorldPop Bangladesh's `bgd_ppp_2020.tif` population-count raster (DOI `10.5258/SOTON/WP00645`, CC BY 4.0) and the simplified 2020 geoBoundaries ADM2 geometries (CC BY 3.0 IGO).

For each polygon, the processing masks raster cells by pixel-center inclusion and sums non-negative population-count values; the published estimate rounds that sum to the nearest person. The source raster is 5,596 x 7,272 cells with nominal 100 m spacing and nodata value -99,999. ADM2 values are estimates for distinct areas and should not be combined with any future ADM3 totals.

These are modeled 2020 estimates, not observed residents, confirmed disaster victims, verified relief demand, or evidence that a road or settlement is accessible. Raster uncertainty, boundary vintage, and center-based cell-edge effects should be disclosed with downstream use. The packaged JSON records valid and masked cell counts and source/licensing metadata.
