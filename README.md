# A year of German bills

Runs seven German health bills through a health spending account as Alan's public Canadian guide describes it, a tax-free prevention account and three plans sold in Germany. It shows line by line what gets paid and which clause decides.

Page: https://germany-health-account.bot-pulse.workers.dev

I built it in December 2026 for an internship application to Alan. Research and code were done with Claude Code. It is independent work. Neither Alan nor any insurer named here asked for it, reviewed it or supported it.

## What it found

- **Copied as it is, the account would normally lose its tax advantage.** The general rule in German tax law is that bills refunded by the employer count as wages. A separate account for certified prevention would stay tax free, up to €600 a year.
- **One tax rule might save it for illness bills.** Under the wage tax guideline R 3.11, employers can support sick staff with up to €600 a year tax free if staff representatives are involved. Whether a yearly pot counts is open. A tax office can answer that for free. On the made-up bills only €40.80 clearly fits, or €524.80 if glasses and osteopathy count, so the fees would be small. The usual way to cover the rest is an insurance product, because a premium of up to €50 a month stays tax free.
- **Pots without caps look risky.** BarmeniaGothaer has pulled back from them. Continentale still sells a €600 pot without caps for €27.10 a month. If 60% of staff claim, which is my assumption, that brings in €542 for each of them. At 70% it is €465.
- **I would not launch now.** At Continentale's price the capped pot brings in €256.80 per person a year, about a third of Alan's signed premiums per insured person, which include life and disability cover. The page names three checks with limits instead. The tax question is a fourth, separate step, because it only decides about an extra without insurance.

| Plan | Paid of €675.11 | Yearly premium |
|---|---|---|
| Canadian account | €600.00 | none, claims plus a fee |
| Prevention account (not an Alan product) | €36.00 | none, claims plus a fee |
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

The first command copies the catalogue into the page after a change. The tests need `pytest` and either macOS or Node. They check the decisions against results worked out by hand, all 128 combinations of bills for each plan, every calculated number in the text, and every quoted clause against the original document. The documents are not in this repository, so the quote tests are skipped until you save them as described in `sources.md`.

## What it does not show

- The person and the prices she pays are made up. The bills show which rules matter and say nothing about average claims.
- The three plans come from one insurer.
- The pot grows after years without claims, and Choose Max adds €600 after a work accident with a hospital stay. Both are left out.
- The dental fee table has no item for whitening. I count the agreed price as payable. An insurer may not.
- Nobody at Alan, an insurer or a broker has reviewed it. I am not a tax adviser, and which bills count as illness is my own reading.

## License

MIT for the code. The quoted clauses belong to their publishers.
