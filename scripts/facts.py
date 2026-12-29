"""Every number the text on the page uses, either worked out from the catalogue or taken from a source in sources.md."""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[1]
CAT = json.loads((ROOT / "data" / "catalogue.json").read_text(encoding="utf-8"))
PRICE = {p["id"]: p["price_cents"] for p in CAT["plans"]}
BILL = {b["id"]: b for b in CAT["bills"]}

USE_600, USE_SMALL = 0.60, 0.70   # own assumption for a €600 pot, small companies from Funk via Versicherungsbote, 11 Dec 2025
INSURED_M = 2.72                      # PKV Rechenschaftsbericht 2026
ALAN_ARR_M, ALAN_MEMBERS_M = 787, 1.059  # solvency report 2025
ALAN_SIGNED_ARR_M = 880               # Q3 2026 letter
TEST_SIZE = 10_000                    # own threshold
CLAIM_LIMIT = 350                     # own threshold, euros a year per person who claims
COURSE_REST_M = 245 / 0.8 * 0.2       # prevention report 2026: €245m, if the funds pay 80% of the price


def yearly(plan):
    return PRICE[plan] * 12 / 100


def break_even(plan, share):
    return yearly(plan) / share


def lena(plan_id):
    """What a plan pays for Lena's year without whitening. A second, separate calculation next to engine.js."""
    plan = next(p for p in CAT["plans"] if p["id"] == plan_id)
    caps, left = {k: c["cents"] for k, c in plan.get("caps", {}).items()}, CAT["pot_cents"]
    for bill in sorted((b for b in CAT["bills"] if not b.get("off_by_default")), key=lambda b: b["date"]):
        for line in bill["lines"]:
            rule = plan["rules"][line["category"]]
            if rule.get("pays") is False:
                continue
            pay = min(line["amount"], left, line.get("table_max", left) if rule.get("table") else left, caps.get(rule.get("cap"), left))
            left -= pay
            if rule.get("cap"):
                caps[rule["cap"]] -= pay
    return (CAT["pot_cents"] - left) / 100


def billed(*categories):
    return sum(l["amount"] for b in CAT["bills"] for l in b["lines"] if l["category"] in categories) / 100


def fee(amount):
    """Admin fee of 8 to 10%, the range Alan's Canadian guide calls common."""
    return f"€{amount * 0.08:.0f} to €{amount * 0.10:.0f}"


LEFT = yearly("more") - USE_600 * CLAIM_LIMIT  # premium minus claims, per insured person
ILL_LOW = billed("medicine", "physio")
ILL_HIGH = ILL_LOW + billed("glasses", "osteopath")
osteo = BILL["osteopath"]["lines"]
FACTS = {
    "price_more": f"€{PRICE['more'] / 100:.2f}",
    "price_max": f"€{PRICE['max'] / 100:.2f}",
    "year_max": f"€{yearly('max'):.2f}",
    "year_more": f"€{yearly('more'):.2f}",
    "be_max_60": f"€{break_even('max', USE_600):.0f}",
    "be_max_70": f"€{break_even('max', USE_SMALL):.0f}",
    "be_more_60": f"€{break_even('more', USE_600):.0f}",
    "be_more_70": f"€{break_even('more', USE_SMALL):.0f}",
    "course_rest": f"€{COURSE_REST_M:.0f}m",
    "course_fee": f"€{COURSE_REST_M * 0.08:.0f}m to €{COURSE_REST_M * 0.10:.0f}m",
    "ill_low": f"€{ILL_LOW:.2f}",
    "ill_high": f"€{ILL_HIGH:.2f}",
    "ill_fee_low": fee(ILL_LOW),
    "ill_fee_high": fee(ILL_HIGH),
    "left_person": f"€{LEFT:.0f}",
    "left_person_70": f"€{yearly('more') - USE_SMALL * CLAIM_LIMIT:.0f}",
    "test_fee_same": f"€{TEST_SIZE * USE_600 * CLAIM_LIMIT * 0.10 / 1e6:.1f}m",
    "left_test": f"€{TEST_SIZE * LEFT / 1e6:.1f}m",
    "left_tenth": f"€{INSURED_M / 10 * LEFT:.0f}m",
    "test_fee": f"€{TEST_SIZE * CAT['pot_cents'] / 100 * 0.10 / 1e6:.1f}m",
    "lena_max": f"€{lena('max'):.0f}",
    "lena_more": f"€{lena('more'):.0f}",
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
