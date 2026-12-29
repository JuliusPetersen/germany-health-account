# A year of German bills

Runs six German health bills through Alan's Canadian health spending account and three German tariffs, and shows line by line what gets paid and which clause decides.

Page: https://germany-health-account.bot-pulse.workers.dev

I built it in December 2026 for an internship application to Alan. It is independent work. Neither Alan nor any insurer named here asked for it, reviewed it or supported it.

## What it found

- **The account can't be copied.** German tax law treats bills refunded by the employer as wages. An insurance premium of up to €50 a month stays tax free. So the pot has to be insurance and Alan would carry the claims.
- **Most of the rules are already there.** Lena's bills need five checks that the Canadian account doesn't have. Four of them appear on Alan's own French help page about glasses.
- **Caps decide the price.** Continentale sells a €600 pot without caps for €27.10 a month. In the first year that covers every claim as long as no more than 54% of staff claim. At 70% the average payout has to stay below €465.
- **It is too small to open a country.** The capped pot brings €256.80 per person and year, about a third of Alan's average.

| Plan | Paid of €639.11 | Yearly premium |
|---|---|---|
| Canadian account | €600.00 | none, claims plus a fee |
| Choose Max | €593.16 | €325.20 |
| Choose More | €454.16 | €256.80 |
| Choose | €337.00 | €202.80 |

The whitening bill is left out here. You can add it on the page.

## How it decides

`data/catalogue.json` holds the bills, the plans and the clause behind each rule. `public/engine.js` takes the bills in date order and applies four limits to each line:

1. Is it covered at all?
2. Does a fee table set a maximum?
3. Is there a cap on this kind of bill, and how much of it is left?
4. How much is left in the pot?

All amounts are whole cents.

## Run it

Open `public/index.html` in a browser. It needs no server and loads nothing from other sites.

```bash
python3 scripts/build.py
python3 -m pytest
```

The first command copies the catalogue into the page after a change. The tests need `pytest` and either macOS or Node. They check the decisions against results worked out by hand, all 64 combinations of bills for each plan, every number in the text, and every quoted clause against the original document. The documents are not in this repository, so the quote tests are skipped until you save them as described in `sources.md`.

## What it does not show

- The person and the prices she pays are made up. The bills show which rules matter and say nothing about average claims.
- The three tariffs come from one insurer.
- The pot grows after years without claims, and Choose Max has an extra pot after accidents. Both are left out.
- The dental fee list has no item for whitening. I count the agreed price as payable, an insurer may cut it.
- Nobody at Alan, an insurer or a broker has reviewed it. I am not a tax adviser.

## License

MIT for the code. The quoted clauses belong to their publishers.
