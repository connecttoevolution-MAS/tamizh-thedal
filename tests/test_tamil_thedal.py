import json
import os
import sys
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "web"))
sys.path.insert(0, os.path.join(ROOT, "local_admin"))

import dev_server
import auto_tag


class TestTamizhThedal(unittest.TestCase):
    def test_english_concept_expansion(self):
        horses = dev_server.expand_english_terms("horse")
        self.assertIn("குதிரை", horses)
        self.assertIn("புரவி", horses)

        caves = dev_server.expand_english_terms("cave")
        self.assertIn("குகை", caves)
        self.assertIn("முழை", caves)

        passthrough = dev_server.expand_english_terms("தமிழ்")
        self.assertEqual(passthrough, ["தமிழ்"])

    def test_noorpa_labs_schema(self):
        labs_path = os.path.join(ROOT, "web", "public", "grammar", "labs.json")
        with open(labs_path, "r", encoding="utf-8") as f:
            labs = json.load(f)

        payiram_stops = [s for s in labs["stops"] if s.get("land") == "Payiram"]
        self.assertGreaterEqual(len(payiram_stops), 2)
        for st in payiram_stops:
            self.assertEqual(st.get("lab"), "payiram")

        self.assertIn("payiramData", labs)
        self.assertGreaterEqual(len(labs["payiramData"]["sections"]), 3)
        self.assertGreaterEqual(len(labs["loomLines"]), 6)

    def test_noorpa_grammar_dataset(self):
        grammar_path = os.path.join(ROOT, "web", "public", "grammar", "grammar.json")
        with open(grammar_path, "r", encoding="utf-8") as f:
            data = json.load(f)

        sutras = data.get("sutras", [])
        self.assertGreater(len(sutras), 1500)
        books = {s.get("book") for s in sutras}
        self.assertIn("Tolkappiyam", books)
        self.assertIn("Nannool", books)

    def test_auto_tag_prompt_builder(self):
        prompt = auto_tag.build_prompt([("வேங்கை", "வேங்கை வீ உகுத்த கல் அறை")])
        self.assertIn("வேங்கை", prompt)
        self.assertIn("Flora", prompt)
        self.assertIn("Fauna", prompt)


if __name__ == "__main__":
    unittest.main()
