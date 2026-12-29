/* Run with: python3 -m pytest (which starts this file in JavaScriptCore) */
var failed = 0, passed = 0;
function check(name, got, want) {
  if (JSON.stringify(got) === JSON.stringify(want)) { passed++; return; }
  failed++; print("FAIL " + name + ": got " + JSON.stringify(got) + ", want " + JSON.stringify(want));
}
function throws(name, fn) { try { fn(); } catch (e) { passed++; return; } failed++; print("FAIL " + name + ": no error"); }
var plan = function (id) { return CATALOGUE.plans.filter(function (p) { return p.id === id; })[0]; };
var usual = CATALOGUE.bills.filter(function (b) { return !b.off_by_default; });
var run = function (id, bills) { return BillTest.runYear(plan(id), bills || usual, CATALOGUE.pot_cents); };
var paid = function (id, bills) { return run(id, bills).results.map(function (r) { return r.paid; }); };

/* Worked out by hand from the conditions */
check("max, bill by bill", paid("max"), [10136, 750, 38900, 3330, 6200, 0]);
check("more, glasses stop at 250", paid("more"), [10136, 750, 25000, 3330, 6200, 0]);
check("choose, tight caps", paid("choose"), [7500, 0, 20000, 0, 6200, 0]);
check("account, pot runs out at the osteopath", paid("account"), [10136, 750, 38900, 3330, 6884, 0]);
check("prevention account, only the course", paid("prevention"), [0, 0, 0, 0, 0, 3600]);
check("totals", ["account", "prevention", "max", "more", "choose"].map(function (id) { return run(id).paid; }), [60000, 3600, 59316, 45416, 33700]);

/* Whitening shares the cap with cleaning, and the pot limits it further */
var all = run("more", CATALOGUE.bills), white = all.results[5].lines[0];
check("whitening cap then pot", white.cuts, [{ kind: "cap", cents: 11136, limit: 14864 }, { kind: "pot", cents: 280, limit: 14584 }]);
check("more is empty with whitening", all.potLeft, 0);

/* Order of the list must not matter, the date does */
check("sorted by date", paid("max", usual.slice().reverse()), paid("max"));

/* Invariants over every plan and every selection of bills */
CATALOGUE.plans.forEach(function (p) {
  for (var mask = 0; mask < 128; mask++) {
    var chosen = CATALOGUE.bills.filter(function (_, i) { return mask & (1 << i); });
    var year = BillTest.runYear(p, chosen, 60000), ok = year.paid <= 60000 && year.paid <= year.billed && year.paid + year.potLeft === 60000;
    year.results.forEach(function (r) { r.lines.forEach(function (l) {
      var cut = l.cuts.reduce(function (t, c) { return t + c.cents; }, 0);
      ok = ok && l.paid >= 0 && l.paid + cut === l.billed;
    }); });
    check("invariants " + p.id + " " + mask, ok, true);
  }
});
check("no bills", BillTest.runYear(plan("max"), [], 60000).paid, 0);
check("empty pot", BillTest.runYear(plan("max"), usual, 0).paid, 0);

/* Break-even */
check("27.10 at 54%", Math.round(BillTest.breakEven(2710, 0.54) / 100), 602);
check("27.10 at 70%", Math.round(BillTest.breakEven(2710, 0.70) / 100), 465);
check("21.40 at 54%", Math.round(BillTest.breakEven(2140, 0.54) / 100), 476);

/* Bad input */
throws("share of zero", function () { BillTest.breakEven(2710, 0); });
throws("share above one", function () { BillTest.breakEven(2710, 1.2); });
throws("negative pot", function () { BillTest.runYear(plan("max"), usual, -1); });
throws("unknown category", function () { BillTest.runYear(plan("max"), [{ date: "2027-01-01", lines: [{ text: "x", amount: 1, category: "spa" }] }], 60000); });
throws("amount in euros", function () { BillTest.runYear(plan("max"), [{ date: "2027-01-01", lines: [{ text: "x", amount: 1.5, category: "glasses" }] }], 60000); });

print("passed " + passed + ", failed " + failed);
if (failed) quit(1);
