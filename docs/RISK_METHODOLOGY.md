# Risk screening methodology

`src/core/riskEngine.js` produces an explicitly uncalibrated flood risk screening index. It combines recent/cumulative rainfall, historical rainfall percentile context, modelled discharge relative to a historical percentile, and elevation as contextual information. Thresholds and weights are configurable.

Missing indicators remain missing and reduce the completeness score; stale inputs are reported in `dataQuality`. Modelled discharge is labeled modelled and is never presented as measured water level. The engine does not infer flood extent, road blockage, or official warnings.
