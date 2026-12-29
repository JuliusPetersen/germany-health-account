/* Draws the plans, the bills and the break-even chart. The decisions come from engine.js. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var plans = CATALOGUE.plans, bills = CATALOGUE.bills, pot = CATALOGUE.pot_cents;
  var state = { plan: "account", open: "osteopath", out: {} };
  bills.forEach(function (b) { if (b.off_by_default) state.out[b.id] = true; });

  var euro = function (cents) { return "€" + (cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  var whole = function (cents) { return "€" + Math.round(cents / 100).toLocaleString("en-US"); };
  var day = function (iso) { var p = iso.split("-"); return Number(p[2]) + " " + ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][p[1] - 1]; };
  /* Builds an element. Text goes in as text, never as HTML. */
  function el(tag, attrs) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { if (attrs[k] !== null && attrs[k] !== false) node.setAttribute(k, attrs[k] === true ? "" : attrs[k]); });
    for (var i = 2; i < arguments.length; i++) if (arguments[i] !== null && arguments[i] !== undefined) node.append(arguments[i]);
    return node;
  }
  /* Set through the style object, because the page's security policy blocks style attributes. */
  function wide(node, share) { node.style.width = share * 100 + "%"; return node; }
  var plan = function () { return plans.find(function (p) { return p.id === state.plan; }); };

  function drawPlans() {
    plans.forEach(function (p) {
      var input = el("input", { type: "radio", name: "plan", value: p.id, checked: p.id === state.plan });
      input.addEventListener("change", function () { state.plan = p.id; draw(); });
      $("plans").append(el("label", { "class": "plan" }, input, el("b", {}, p.name), el("span", {}, p.price_label), el("small", {}, p.line), el("span", { "class": "pays", "data-pays": p.id })));
    });
  }

  function drawStack() {
    bills.forEach(function (b) {
      var box = el("input", { type: "checkbox", checked: !state.out[b.id], "aria-label": "Hand in " + b.label });
      box.addEventListener("change", function () { state.out[b.id] = !box.checked; state.open = b.id; draw(); });
      var button = el("button", { type: "button" });
      button.addEventListener("click", function () { state.open = b.id; draw(); showPaper(); });
      $("stack").append(el("li", { "data-bill": b.id }, el("label", {}, box), button));
    });
  }

  /* On narrow screens the bill sits below the list, so bring it into view. */
  function showPaper() {
    if ($("paper").getBoundingClientRect().top < $("stack").getBoundingClientRect().bottom) return;
    var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    $("paper").focus({ preventScroll: true });
    $("paper").scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
  }

  function reason(cut, item) {
    var rule = item.rule;
    if (cut.kind === "not_covered") return rule.why;
    if (cut.kind === "fee_table") return "The " + item.line.table + " stops at " + euro(cut.limit) + ".";
    if (cut.kind === "cap") {
      var label = plan().caps[rule.cap].label;
      return cut.limit === plan().caps[rule.cap].cents ? "The cap is " + label + "." : "The cap is " + label + ". " + euro(cut.limit) + " of it was left.";
    }
    return cut.limit === 0 ? "The pot is empty." : "Only " + euro(cut.limit) + " was left in the pot.";
  }

  function clauseBox(id) {
    var c = CATALOGUE.clauses[id], doc = CATALOGUE.documents[c.doc], german = Boolean(c.en);
    return el("details", {}, el("summary", {}, "Show the clause"), el("blockquote", {},
      el("span", { lang: german ? "de" : "en" }, c.quote),
      german ? el("span", {}, "In English: " + c.en) : null,
      el("small", {}, doc.title + (c.page ? ", p. " + c.page : ""))));
  }

  function drawPaper(bill, result) {
    var paper = $("paper"), list = el("ul", { "class": "lines" });
    paper.className = "paper " + bill.paper;
    bill.lines.forEach(function (line, i) {
      var item = result && result.lines[i], share = item && item.billed ? item.paid / item.billed : 0;
      var row = el("div", { "class": "row" }, wide(el("span", { "class": "mark" }), share),
        el("span", {}, line.text, el("small", { lang: "de" }, line.de)), el("span", { "class": "num" }, euro(line.amount)));
      var res = el("div", { "class": "res" });
      if (item) {
        res.append(el("p", {}, item.paid === item.billed ? "Paid in full." : item.paid === 0 ? "Not paid." : "Paid " + euro(item.paid) + "."));
        item.cuts.forEach(function (cut) { res.append(el("p", { "class": "cut" }, reason(cut, item))); });
        if (item.rule.note && item.paid > 0) res.append(el("p", {}, item.rule.note));
        if (item.rule.clause) res.append(clauseBox(item.rule.clause));
      }
      list.append(el("li", {}, row, res));
    });
    var total = el("div", { "class": "total" });
    if (result) {
      total.append(el("p", { "class": "sum" }, el("span", {}, "Paid by the plan"), el("span", { "class": "num" }, euro(result.paid))),
        el("p", { "class": "sum" }, el("span", {}, "Paid by Lena"), el("span", { "class": "num" }, euro(result.billed - result.paid))));
    } else {
      total.append(el("p", {}, "This bill is not handed in. Tick it in the list to see what the plan pays."));
    }
    total.append(el("small", {}, bill.price_note));
    paper.replaceChildren(el("header", {}, el("div", {}, el("h3", {}, bill.issuer), el("p", { lang: "de" }, bill.issuer_de)), el("p", {}, "Bill of " + day(bill.date) + " 2027")), list, total);
  }

  function draw() {
    var p = plan(), handedIn = bills.filter(function (b) { return !state.out[b.id]; });
    var year = BillTest.runYear(p, handedIn, pot), byId = {};
    year.results.forEach(function (r) { byId[r.bill.id] = r; });
    document.querySelectorAll("[data-notice]").forEach(function (n) { n.hidden = n.getAttribute("data-notice") !== p.id; });
    plans.forEach(function (q) {
      var other = BillTest.runYear(q, handedIn, pot);
      document.querySelector('[data-pays="' + q.id + '"]').textContent = "Pays " + whole(other.paid) + " of " + whole(other.billed) + (q.after || "");
    });

    var text = year.billed === 0 ? "Lena hands in nothing. " : p.name + " pays " + euro(year.paid) + " of the " + euro(year.billed) + " Lena hands in. ";
    text += year.potLeft === 0 ? "The pot is empty." : euro(year.potLeft) + " stays in the pot.";
    if (p.price_cents) text += " Her employer pays " + euro(p.price_cents * 12) + " in premiums for the year.";
    $("summary").textContent = text;
    $("bar").replaceChildren.apply($("bar"), year.results.filter(function (r) { return r.paid; }).map(function (r) {
      return wide(el("span", { "class": r.bill.id === state.open ? "open" : null, title: r.bill.label + ", " + euro(r.paid) }), r.paid / pot);
    }));

    bills.forEach(function (b) {
      var li = document.querySelector('[data-bill="' + b.id + '"]'), r = byId[b.id], current = b.id === state.open;
      li.className = [b.paper, current ? "current" : "", r ? "" : "out"].join(" ").trim();
      var button = li.querySelector("button");
      button.setAttribute("aria-pressed", String(current));
      var billed = b.lines.reduce(function (t, l) { return t + l.amount; }, 0);
      button.replaceChildren(el("span", {}, b.label), el("span", { "class": "num" }, euro(billed)),
        el("small", {}, day(b.date) + ", " + (r ? "plan pays " + euro(r.paid) : "not handed in")));
    });
    var open = bills.find(function (b) { return b.id === state.open; });
    drawPaper(open, byId[open.id]);
  }

  /* Break-even chart */
  var NS = "http://www.w3.org/2000/svg", narrow = window.matchMedia("(max-width: 40rem)");
  var size = function () { return { w: narrow.matches ? 360 : 560, h: narrow.matches ? 300 : 330, l: 46, r: 18, t: 34, b: 34 }; }, box = size();
  var series = [{ id: "max", color: "var(--line-max)" }, { id: "more", color: "var(--line-more)" }].map(function (s) {
    var p = plans.find(function (q) { return q.id === s.id; });
    return { id: s.id, color: s.color, name: p.name, price: p.price_cents };
  });
  var X = function (share) { return box.l + (share - 30) / 70 * (box.w - box.l - box.r); };
  var Y = function (cents) { return box.h - box.b - cents / 90000 * (box.h - box.t - box.b); };
  function svg(tag, attrs, text) {
    var node = document.createElementNS(NS, tag);
    Object.keys(attrs).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function drawChart() {
    box = size();
    var share = Number($("share").value), chart = svg("svg", { viewBox: "0 0 " + box.w + " " + box.h, role: "img", "aria-labelledby": "chart-t" });
    chart.append(svg("rect", { x: box.l, y: Y(90000), width: box.w - box.l - box.r, height: Y(60000) - Y(90000), fill: "#eef2f4" }));
    [0, 20000, 40000, 60000].forEach(function (v) {
      chart.append(svg("line", { x1: box.l, x2: box.w - box.r, y1: Y(v), y2: Y(v), stroke: v === 60000 ? "var(--ink)" : "var(--rule)", "stroke-width": 1 }));
      chart.append(svg("text", { x: box.l - 8, y: Y(v) + 4, "text-anchor": "end" }, whole(v)));
    });
    [30, 50, 70, 100].forEach(function (v) { chart.append(svg("text", { x: X(v), y: box.h - 10, "text-anchor": v === 100 ? "end" : v === 30 ? "start" : "middle" }, v + "%")); });
    chart.append(svg("text", { x: box.w - box.r - 6, y: Y(60000) - 8, "text-anchor": "end" }, "More than the whole pot"));
    chart.append(svg("line", { x1: X(share), x2: X(share), y1: Y(90000), y2: Y(0), stroke: "var(--ink)", "stroke-width": 1, "stroke-dasharray": "3 3" }));
    series.forEach(function (s) {
      var d = "";
      for (var v = 30; v <= 100; v += 1) { var c = BillTest.breakEven(s.price, v / 100); if (c <= 90000) d += (d ? "L" : "M") + X(v).toFixed(1) + " " + Y(c).toFixed(1); }
      chart.append(svg("path", { d: d, fill: "none", stroke: s.color, "stroke-width": 2.5 }));
      chart.append(svg("text", { x: X(100), y: Y(BillTest.breakEven(s.price, 1)) + (s.id === "max" ? -24 : 22), "text-anchor": "end", "class": "strong" }, s.name));
    });
    series.forEach(function (s) {
      var c = BillTest.breakEven(s.price, share / 100);
      if (c <= 90000) chart.append(svg("circle", { cx: X(share), cy: Y(c), r: 5.5, fill: s.color, stroke: "#fff", "stroke-width": 2 }));
    });
    $("chart").replaceChildren(chart);
    $("share-out").textContent = share + "%";
    var says = series.map(function (s) {
      var c = BillTest.breakEven(s.price, share / 100);
      return s.name + " brings in " + whole(c) + " for each of them" + (c >= pot ? ", more than the whole pot." : ".");
    });
    $("chart-text").textContent = "When " + share + "% claim, " + says.join(" ");
    chart.addEventListener("pointermove", function (e) { follow(e, chart); });
    chart.addEventListener("pointerdown", function (e) { follow(e, chart); });
  }
  function follow(e, chart) {
    var r = chart.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * box.w;
    var share = Math.round(30 + (x - box.l) / (box.w - box.l - box.r) * 70);
    share = Math.max(30, Math.min(100, share));
    if (e.type === "pointermove" && !e.buttons) return;
    if (share !== Number($("share").value)) { $("share").value = share; drawChart(); }
  }
  function drawTable() {
    var head = el("tr", {}, el("th", { scope: "col" }, "Share who claim")), body = el("tbody", {});
    series.forEach(function (s) { head.append(el("th", { scope: "col" }, s.name)); });
    [40, 51, 54, 60, 70, 80, 90, 100].forEach(function (v) {
      var tr = el("tr", {}, el("th", { scope: "row" }, v + "%"));
      series.forEach(function (s) { tr.append(el("td", { "class": "num" }, whole(BillTest.breakEven(s.price, v / 100)))); });
      body.append(tr);
    });
    $("chart-table").append(el("table", {}, el("thead", {}, head), body));
  }

  drawPlans(); drawStack(); draw(); $("tool").hidden = false;
  $("share").addEventListener("input", drawChart); drawChart(); drawTable();
  narrow.addEventListener("change", drawChart);
})();
