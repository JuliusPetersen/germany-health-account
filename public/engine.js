/* Decides each bill line under one plan. All money is in whole cents. No page code in here. */
(function (root) {
  "use strict";

  /**
   * Runs the bills in date order through a plan.
   * Each line passes four limits in this order: is it covered, the fee table, the cap, what is left in the pot.
   */
  function runYear(plan, bills, potCents) {
    if (!plan || !plan.rules) throw new Error("runYear needs a plan with rules");
    if (!Number.isInteger(potCents) || potCents < 0) throw new Error("The pot must be a whole number of cents");
    var potLeft = potCents;
    var capLeft = {};
    Object.keys(plan.caps || {}).forEach(function (key) { capLeft[key] = plan.caps[key].cents; });

    var ordered = bills.slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    var results = ordered.map(function (bill) {
      var lines = bill.lines.map(function (line) {
        var rule = plan.rules[line.category];
        if (!rule) throw new Error("No rule for " + line.category + " in " + plan.id);
        if (!Number.isInteger(line.amount) || line.amount < 0) throw new Error("Bad amount on " + line.text);
        var cuts = [];
        var payable = line.amount;
        var limit = function (kind, max) {
          if (payable > max) { cuts.push({ kind: kind, cents: payable - max, limit: max }); payable = max; }
        };
        if (rule.pays === false) {
          limit("not_covered", 0);
        } else {
          if (rule.table && line.table_max !== undefined) limit("fee_table", line.table_max);
          if (rule.cap) limit("cap", capLeft[rule.cap]);
          limit("pot", potLeft);
          if (rule.cap) capLeft[rule.cap] -= payable;
          potLeft -= payable;
        }
        return { line: line, rule: rule, billed: line.amount, paid: payable, cuts: cuts };
      });
      return { bill: bill, lines: lines, billed: sum(lines, "billed"), paid: sum(lines, "paid") };
    });
    return { results: results, billed: sum(results, "billed"), paid: potCents - potLeft, potLeft: potLeft };
  }

  function sum(items, key) { return items.reduce(function (total, item) { return total + item[key]; }, 0); }

  /** Average payout per person who claims at which a year of premiums is used up. Share is between 0 and 1. */
  function breakEven(monthlyCents, share) {
    if (!(share > 0 && share <= 1)) throw new Error("The share must be above 0 and at most 1");
    return monthlyCents * 12 / share;
  }

  root.BillTest = { runYear: runYear, breakEven: breakEven };
})(typeof globalThis !== "undefined" ? globalThis : this);
