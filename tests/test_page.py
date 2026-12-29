"""The page may only show numbers that the calculation gives and clauses that are in the documents."""
import html
import json
import pathlib
import re
import sys

import pytest

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from facts import BILL, CAT, FACTS  # noqa: E402

PAGE = (ROOT / "public" / "index.html").read_text(encoding="utf-8")
CACHE = ROOT / ".cache" / "src"
PUBLIC_TEXT = [ROOT / "README.md", ROOT / "sources.md", *(ROOT / "public").glob("*.*ml"), *(ROOT / "public").glob("*.js"), ROOT / "data" / "catalogue.json"]


def squash(text):
    """PDF text breaks words and adds spaces, so compare letters and digits only."""
    return re.sub(r"[^0-9a-zäöüßàâçéèêëîïôùûœ§%]", "", html.unescape(text).lower())


def page_text(raw):
    raw = re.sub(r"<script.*?</script>|<style.*?</style>", " ", raw, flags=re.S)
    return squash(re.sub(r"<[^>]+>", " ", raw))


def test_every_number_in_the_text_matches_the_calculation():
    spans = re.findall(r'<span data-fact="([a-z0-9_]+)">([^<]+)</span>', PAGE)
    assert {key for key, _ in spans} == set(FACTS)
    for key, shown in spans:
        assert shown == FACTS[key], key


def test_catalogue_file_is_up_to_date():
    built = (ROOT / "public" / "catalogue.js").read_text(encoding="utf-8")
    assert json.loads(built[built.index("{"):built.rindex(";")]) == CAT


def test_rules_and_clauses_fit_together():
    used = set()
    for plan in CAT["plans"]:
        assert set(plan["rules"]) == {line["category"] for bill in BILL.values() for line in bill["lines"]}, plan["id"]
        for rule in plan["rules"].values():
            assert rule.get("pays") is not False or rule["why"]
            assert "cap" not in rule or rule["cap"] in plan["caps"]
            used.add(rule["clause"])
    assert used - {None} == set(CAT["clauses"])


@pytest.mark.parametrize("key", sorted(CAT["clauses"]))
def test_clause_is_in_the_document(key):
    clause = CAT["clauses"][key]
    name = CAT["documents"][clause["doc"]]["file"]
    path = next((p for p in CACHE.glob(name + ".*") if p.suffix in (".txt", ".html")), None)
    if path is None:
        pytest.skip("the insurer's document is not in the repository, see sources.md")
    raw = path.read_text(encoding="utf-8")
    if path.suffix == ".html":
        assert squash(clause["quote"]) in page_text(raw)
        return
    pages = re.split(r"=== PAGE \d+ ===", raw)
    assert squash(clause["quote"]) in squash(pages[clause["page"]]), f"not on page {clause['page']}"


def test_french_wording_is_on_the_help_page():
    path = CACHE / "alan_lunettes.html"
    if not path.exists():
        pytest.skip("page not saved here, see sources.md")
    text = page_text(path.read_text(encoding="utf-8"))
    cells = re.findall(r'<td data-label="Alan\'s French page" lang="fr">([^<]+)</td>', PAGE)
    assert len(cells) == 4
    for cell in cells:
        assert squash(cell) in text, cell


def test_local_files_exist_and_nothing_loads_from_elsewhere():
    for ref in re.findall(r'(?:href|src)="([^"#:]+)"', PAGE):
        assert (ROOT / "public" / ref).exists(), ref
    assert not re.findall(r'(?:src=|<link[^>]+href=)"https?:', PAGE)


def test_page_is_independent_and_not_indexed():
    assert '<meta name="robots" content="noindex">' in PAGE
    assert "Not commissioned or endorsed by Alan or any insurer named here." in PAGE


@pytest.mark.parametrize("path", PUBLIC_TEXT, ids=lambda p: p.name)
def test_no_private_data_or_working_notes(path):
    text = path.read_text(encoding="utf-8")
    assert not re.search(r"[\w.+-]+@[\w-]+\.[a-z]{2,}", text)
    for word in ["subagent", "fetch tool", "main session", "workflow", "/users/"]:
        assert word not in text.lower(), word
