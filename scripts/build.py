"""Copies the rule catalogue into a script file, so the page also works when opened from disk."""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[1]
data = json.loads((ROOT / "data" / "catalogue.json").read_text(encoding="utf-8"))
text = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
(ROOT / "public" / "catalogue.js").write_text(f"/* Built from data/catalogue.json by scripts/build.py */\nvar CATALOGUE = {text};\n", encoding="utf-8")
print("public/catalogue.js written")
