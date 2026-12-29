"""Every number the text on the page uses, either worked out from the catalogue or taken from a source in sources.md."""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[1]
CAT = json.loads((ROOT / "data" / "catalogue.json").read_text(encoding="utf-8"))
PRICE = {p["id"]: p["price_cents"] for p in CAT["plans"]}
BILL = {b["id"]: b for b in CAT["bills"]}

USE_AVERAGE, USE_SMALL = 0.54, 0.70   # Funk via Versicherungsbote, 11 Dec 2025
INSURED_M = 2.72                      # PKV Rechenschaftsbericht 2026
ALAN_ARR_M, ALAN_MEMBERS_M = 787, 1.059  # solvency report 2025
ALAN_SIGNED_ARR_M = 880               # Q3 2026 letter
TEST_SIZE = 10_000                    # own threshold


def yearly(plan):
    return PRICE[plan] * 12 / 100


def break_even(plan, share):
    return yearly(plan) / share


osteo = BILL["osteopath"]["lines"]
FACTS = {
    "price_more": f"€{PRICE['more'] / 100:.2f}",
    "price_max": f"€{PRICE['max'] / 100:.2f}",
    "year_max": f"€{yearly('max'):.2f}",
    "year_more": f"€{yearly('more'):.2f}",
    "be_max_54": f"€{break_even('max', USE_AVERAGE):.0f}",
    "be_max_70": f"€{break_even('max', USE_SMALL):.0f}",
    "osteo_billed": f"€{sum(l['amount'] for l in osteo) / 100:.0f}",
    "osteo_paid": f"€{sum(min(l['amount'], l['table_max']) for l in osteo) / 100:.0f}",
    "alan_member": f"€{ALAN_ARR_M / ALAN_MEMBERS_M:.0f}",
    "tenth_revenue": f"€{INSURED_M / 10 * yearly('more'):.0f}m",
    "tenth_share": f"{INSURED_M / 10 * yearly('more') / ALAN_SIGNED_ARR_M * 100:.0f}%",
    "test_revenue": f"€{TEST_SIZE * yearly('more') / 1e6:.1f}m",
}

if __name__ == "__main__":
    for key, value in FACTS.items():
        print(f"{key:15} {value}")
    print("share of Alan's revenue per member", round(yearly("more") / (ALAN_ARR_M / ALAN_MEMBERS_M), 3))
