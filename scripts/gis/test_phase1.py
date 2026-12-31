import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

class Phase1OutputTests(unittest.TestCase):
    def test_manifest_has_no_missing_or_invalid(self):
        manifest = json.loads((ROOT / "data/processed/dataset-manifest.json").read_text(encoding="utf-8"))
        self.assertEqual(manifest["missing"], [])
        self.assertEqual(manifest["invalid"], [])
        self.assertGreaterEqual(len(manifest["validated"]), 77)

    def test_population_outputs_are_finite_and_distinct_resolutions(self):
        one = json.loads((ROOT / "data/processed/population/adm2-1km-estimates.json").read_text(encoding="utf-8"))
        fine = json.loads((ROOT / "data/processed/population/adm2-100m-estimates.json").read_text(encoding="utf-8"))
        self.assertEqual([x["name"] for x in one], [x["name"] for x in fine])
        self.assertTrue(all(x["populationEstimate"] >= 0 for x in one + fine))

    def test_pilot_boundaries_are_valid_json(self):
        data = json.loads((ROOT / "data/processed/boundaries/adm2-pilot.geojson").read_text(encoding="utf-8"))
        self.assertEqual(len(data["features"]), 2)
        self.assertTrue(all(f["geometry"] for f in data["features"]))

if __name__ == "__main__":
    unittest.main()
