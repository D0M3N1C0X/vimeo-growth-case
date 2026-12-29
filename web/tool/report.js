// The documents: the case, the test plan and the decision as blocks for Word, and the model as a workbook with live
// formulas. No DOM: tests/js/check_tool.mjs writes them, and tests/test_tool_workbook.py recalculates the workbook.
import { assumptions, BASE, KIND } from "./case.js";

const own = (S, k, W) => W.t(S.measured[k] || BASE.includes(k) ? "nOurs" : "nEst");
const label = (S, k, W) => (BASE.includes(k) ? W.t(`b_${k}`) : W.t(`a_${k}`));
// name and figures of an assumption for a document, the currency beside the name
const line = (S, k, W, v, lohi) => { const money = KIND[k] === "money", f = (z) => (money ? W.n(z, Number.isInteger(z) ? 0 : 2) : W.value(k, z)); return [`${label(S, k, W)}${money ? `, ${S.currency}` : ""}`, f(v), ...(lohi ? lohi.map(f) : ["", ""]), own(S, k, W)]; };

export function note({ S, x, rows, r, W, today }) {
  const { t } = W, b = x.base, out = [{ h1: `${t("nTitle")}${S.service ? `: ${S.service}` : ""}` }, { small: `${t("nDraft", { d: today })}${S.example ? ` ${t("nExample")}` : ""}` }];
  out.push({ h2: t("nAnswer") }, { p: `**${W.answer(x)}**` }, { table: [[t("nFigure"), t("asValue")], [`${t("kNpv", { n: x.bet.years })}, ${S.currency}`, W.n(x.npv)], [t("kBe"), W.bar(x)], [t("kUp"), W.n(x.m.upgrades)]] },
    { p: `${t("kPay")}: ${x.m.payback_year ? t("yearN", { n: x.m.payback_year }) : t("notWithin", { n: x.bet.years })}. ${t("nDeep", { x: W.M(-x.deepest) })}` });
  if (rows?.length) out.push({ h2: t("nMoved") }, { p: W.moved(rows, S.from, S.to) }, { table: [[`${t("planCol")}, ${S.currency}`, t("volume"), t("price"), t("unsplit"), t("changeCol")], ...rows.map((q) => [q.plan, ...["volume", "price", "unsplit", "change"].map((k) => signed(q[k], W))])] });
  out.push({ h2: t("nBet") }, { p: t("nBetP", { e: W.n(x.m.eligible), s: W.n(b.self_serve_subscribers), base: W.plan("base"), target: W.plan("target"), x: W.arpu(b.self_serve_arpu), y: W.arpu(b.enterprise_arpu) }) }, { p: S.sells === "team" ? t("nTeam", { n: W.n(x.m.account_executives) }) : t("nProduct") });
  out.push({ table: yearly(x, S, W, true) });
  const top = x.sens[0];
  out.push({ h2: t("nMost") }, { p: `${t("nMostP", { a: t(`a_${top.driver}`), x: W.M(top.npv_low), y: W.M(top.npv_high) })} ${W.joint(x)}` });
  out.push({ h2: t("nTest") }, { p: W.test(x) });
  if (r && !r.wrong) out.push({ h2: t("nResult") }, { p: `**${t(`d_${r.decision}`)}.** ${t(`e_${r.decision}`)}` }, ...(r.decision === "none" ? [] : [{ p: `${t("rUp")}: ${W.up(r.uplift)}, ${t("rUpSub", { a: W.up(r.uplift_low), b: W.up(r.uplift_high) })}.` }]));
  out.push({ h2: t("nAssume") }, { table: [[t("asName"), t("asValue"), t("asLow"), t("asHigh"), t("nSource")], ...BASE.map((k) => line(S, k, W, b[k])),
    ...assumptions(S).map((k) => line(S, k, W, x.bet[k], S.ranges[k]))], widths: [38, 15, 12, 12, 14] });
  out.push({ h2: t("nLimits") }, { li: t("nL1") }, { li: t("nL2") }, { li: t("nL3") });
  return out;
}
export const LINES = (S) => ["net_revenue", "gross_profit", ...(S.sells === "team" ? ["sales_cost"] : []), "outreach_cost", "build_cost", "contribution", "cumulative"];
// Amounts in a document go in plain figures with the currency at the top, so that every currency lines up.
const signed = (v, W) => (v >= 0.5 ? "+" : "") + W.n(v);
export const yearly = (x, S, W, plain) => [[plain ? S.currency : "", ...x.m.years.map((y) => W.t("yearN", { n: y.year }))], ...LINES(S).map((k) => [W.t(`r_${k}`), ...x.m.years.map((y) => (plain ? W.n(y[k]) : W.E(y[k])))])];

export function testPlan({ S, x, W, today }) {
  const { t } = W, d = x.design, at = { base: W.plan("base"), target: W.plan("target"), b: W.bar(x), w: x.window, m: W.pct(x.test.guardrail_margin * x.window / 90, 2) };
  return [{ h1: `${t("pTitle")}${S.service ? `: ${S.service}` : ""}` }, { small: `${today}. ${t("pSub")}${S.example ? ` ${t("nExample")}` : ""}` }, { h2: t("pQ") }, { p: t("pQP", at) },
    { h2: t("pWho") }, { p: t("pWhoP", { ...at, n: W.n(d.available), m: d.needed ? W.n(d.needed) : "–" }) }, { p: t("pHow") }, { p: t("pWhen", at) },
    { h2: t("pMeasure") }, { li: t("pM1", at) }, { li: t("pM2", at) }, { li: t("pM3") },
    { h2: t("setT") }, { table: [[t("nFigure"), t("asValue")], ...["baseline_upgrade_rate", "guardrail_churn", "alpha", "power"].map((k) => [t(`t_${k}`), W.value(k, x.test[k])]), [t("t_one_sided"), t(x.test.one_sided ? "one" : "two")]] },
    { h2: t("pRule") }, { li: t("pR1") }, { li: t("pR2") }, { li: t("pR3", at) }, { li: t("pR4") }, { h2: t("pSign") }, { table: W.table("pSignRow") }, { p: t("pPriv") }];
}

export function decision({ S, x, r, W, today }) {
  const { t } = W, c = S.counts, row = (g) => [t(g), W.n(c[g][0]), W.n(c[g][1]), W.pct(c[g][1] / c[g][0], 2), c[g][2] === null || c[g][2] === undefined ? "–" : W.n(c[g][2])];
  return [{ h1: `${t("cTitle")}${S.service ? `: ${S.service}` : ""}` }, { small: `${today}.${S.example ? ` ${t("nExample")}` : ""}` }, { table: [[t("group"), t("accounts"), t("upgrades"), "%", t("cancels")], row("control"), row("treatment")] },
    { p: `${t("lasted")} ${x.window} ${t("daysU")}.` }, ...(r.decision === "none" ? [] : [{ table: [[t("nFigure"), t("cMeasured"), t("asLow"), t("asHigh")], [t("rUp"), W.up(r.uplift), W.up(r.uplift_low), W.up(r.uplift_high)], [`${t("rNpv")}, ${S.currency}`, W.n(r.npv), W.n(r.npv_low), W.n(r.npv_high)]] }, { p: `${t("kBe")}: ${W.bar(x)}. ${t("rP")}: ${W.p(r.p_one_sided)}.` }]),
    { h2: t("cRule") }, { p: `**${t(`d_${r.decision}`)}.** ${t(`e_${r.decision}`)}${r.few && r.decision !== "none" ? ` ${t("few")}` : ""}${r.guarded ? "" : ` ${t("unguarded")}`}` },
    { h2: t("cDecision") }, { p: t("cDecisionP") }, { h2: t("cNext") }, { table: W.table("cNextRow") }, { h2: t("cChange") }, { p: t("cChangeP") }];
}

// ---- the workbook ---------------------------------------------------------------------------------------------------
// Values on the page and formulas in the sheet are the same arithmetic written twice; the value beside each formula is
// the page's own, and CI recalculates the file and compares.
const L = (i) => String.fromCharCode(65 + i);
export function workbook({ S, x, hist, rows, r, W }) {
  const { t } = W, team = S.sells === "team", I = `'${t("x_inputs")}'!`, C = `'${t("x_case")}'!`, at = {}, sheets = [];
  const rate = (k) => ["uplift", "planned_uplift"].includes(k), ins = [[t("asName"), t("asValue"), t("asLow"), t("asHigh"), t("xUnit"), t("nSource")]];
  const put = (k, name, v, lohi, unit, src) => { ins.push([name, v, ...(lohi ?? ["", ""]), unit, src]); at[k] = `${I}$B$${ins.length}`; };
  const scale = (k, v) => ({ v: rate(k) ? v * 1000 : v, s: rate(k) || (S.bet[k] !== undefined && !Number.isInteger(v) && Math.abs(v) >= 3) ? "dec" : kind(k) === "pct" ? "p" : Number.isInteger(v) ? "int" : "dec" });
  const kind = (k) => (["eligible_share", "entry_acv_share", "retention", "base_retention", "gross_margin", "discount_rate"].includes(k) ? "pct" : "n");
  for (const k of BASE) put(k, label(S, k, W), scale(k, x.base[k]), null, k === "self_serve_subscribers" ? t("xNum") : S.currency, own(S, k, W));
  // the years are the columns of the case, so they are not a figure to change here
  for (const k of assumptions(S).filter((a) => a !== "years")) put(k, t(`a_${k}`), scale(k, x.bet[k]), S.ranges[k]?.map((v) => scale(k, v)), rate(k) ? t("xPer1000") : kind(k) === "pct" ? "0–1" : ["ae_cost", "outreach_cost", "build_cost"].includes(k) ? S.currency : t("xNum"), own(S, k, W));
  ins.push([]);
  for (const k of ["baseline_upgrade_rate", "alpha", "power"]) put(k, t(`t_${k}`), { v: x.test[k], s: "p" }, null, "0–1", W.t(S.measured[k] ? "nOurs" : "nEst"));

  // Case: one column per year, then the bar in closed form
  const n = x.bet.years, m = x.m, yrs = m.years, cs = [[S.service || t("nTitle"), ...yrs.map((y) => t("yearN", { n: y.year }))]], line = {};
  const lost = x.bet.cannibalised_self_serve ? 1 : 0, disc = yrs.map((y) => 1 / (1 + x.bet.discount_rate) ** y.year), pay = (rr, k) => yrs.map((_, i) => 0.5 + Array.from({ length: i }, (_, j) => rr ** (j + 1)).reduce((a, b) => a + b, 0))[k];
  const each = (k, name, v, f, s = "int") => { cs.push([name, ...yrs.map((y, i) => ({ v: v(y, i), f: f(L(i + 1), i), s }))]); line[k] = cs.length; };
  const one = (k, name, v, f, s = "int") => { cs.push([name, { v, f, s }]); line[k] = cs.length; };
  const ref = (k, c) => `${c}${line[k]}`, abs = (k) => `$B$${line[k]}`;
  one("eligible", t("xEligible"), m.eligible, `${at.self_serve_subscribers}*${at.eligible_share}`);
  one("upgrades", t("kUp"), m.upgrades, `${abs("eligible")}*${at.uplift}/1000`, "dec");
  one("acv", t("xAcv"), m.acv, `${at.enterprise_arpu}*${at.entry_acv_share}`, "dec");
  if (team) one("aes", t("xAes"), m.account_executives, `ROUNDUP(ROUND(${abs("eligible")}*${at.planned_uplift}/1000/${at.upgrades_per_ae},8),0)`);
  each("year", t("xYear"), (y) => y.year, (c, i) => (i ? `${L(i)}${cs.length + 1}+1` : "1"));
  each("weight", t("xWeight"), (_, i) => pay(x.bet.retention, i), (c, i) => (i ? `${L(i)}${cs.length + 1}+${at.retention}^(${ref("year", c)}-1)` : "0.5"), "p");
  each("would", t("xWould"), (_, i) => pay(x.bet.base_retention, i), (c, i) => (i ? `${L(i)}${cs.length + 1}+${at.base_retention}^(${ref("year", c)}-1)` : "0.5"), "p");
  each("net_revenue", t("r_net_revenue"), (y) => y.net_revenue, (c) => `${abs("upgrades")}*(${abs("acv")}*${ref("weight", c)}-${lost ? at.self_serve_arpu : 0}*${ref("would", c)})`);
  each("gross_profit", t("r_gross_profit"), (y) => y.gross_profit, (c) => `${ref("net_revenue", c)}*${at.gross_margin}`);
  if (team) each("sales_cost", t("r_sales_cost"), (y) => y.sales_cost, () => `${abs("aes")}*${at.ae_cost}`);
  each("outreach_cost", t("r_outreach_cost"), (y) => y.outreach_cost, () => `${abs("eligible")}*${at.outreach_cost}`);
  each("build_cost", t("r_build_cost"), (y) => y.build_cost, (_, i) => (i ? "0" : at.build_cost));
  each("contribution", t("r_contribution"), (y) => y.contribution, (c) => `${ref("gross_profit", c)}${team ? `-${ref("sales_cost", c)}` : ""}-${ref("outreach_cost", c)}-${ref("build_cost", c)}`);
  each("cumulative", t("r_cumulative"), (y) => y.cumulative, (c, i) => (i ? `${L(i)}${cs.length + 1}+${ref("contribution", c)}` : ref("contribution", c)));
  each("disc", t("xDisc"), (_, i) => disc[i], (c) => `1/(1+${at.discount_rate})^${ref("year", c)}`, "p");
  const span = (k) => `$B$${line[k]}:$${L(n)}$${line[k]}`, gain = yrs.reduce((s, y, i) => s + m.eligible * x.bet.gross_margin * (m.acv * pay(x.bet.retention, i) - lost * x.base.self_serve_arpu * pay(x.bet.base_retention, i)) * disc[i], 0);
  const fixed = yrs.reduce((s, y, i) => s + (y.sales_cost + y.outreach_cost + y.build_cost) * disc[i], 0);
  cs.push([]);
  one("npv", t("xNpv"), x.npv, `SUMPRODUCT(${span("contribution")},${span("disc")})`);
  one("gain", t("xGain"), gain, `${abs("eligible")}*${at.gross_margin}*(${abs("acv")}*SUMPRODUCT(${span("weight")},${span("disc")})-${lost ? at.self_serve_arpu : 0}*SUMPRODUCT(${span("would")},${span("disc")}))`);
  one("fixed", t("xFixed"), fixed, `SUMPRODUCT(${team ? `${span("sales_cost")}+` : ""}${span("outreach_cost")}+${span("build_cost")},${span("disc")})`);
  if (x.be.state === "at") one("be", t("xBe"), x.be.uplift * 1000, `${abs("fixed")}/${abs("gain")}*1000`, "dec");
  sheets.push({ name: t("x_case"), widths: [44, ...yrs.map(() => 16)], rows: cs }, { name: t("x_inputs"), widths: [44, 16, 14, 14, 26, 14], rows: ins });

  if (rows?.length) {
    const own2 = hist.rows, br = [[t("planCol"), `${t("accounts")} ${S.from}`, `${t("f_revenue")} ${S.from}`, `${t("accounts")} ${S.to}`, `${t("f_revenue")} ${S.to}`, t("volume"), t("price"), t("unsplit"), t("changeCol")]];
    const cell = (plan, p) => own2.find((q) => q.plan === plan && q.period === p);
    for (const q of rows) {
      const i = br.length + 1, a = cell(q.plan, S.from), b = cell(q.plan, S.to), split = a && b && a.subscribers > 0 && b.subscribers > 0;
      br.push([q.plan, { v: a ? a.subscribers ?? "" : 0, s: "int" }, { v: q.from, s: "int" }, { v: b ? b.subscribers ?? "" : 0, s: "int" }, { v: q.to, s: "int" },
        { v: q.volume, s: "int", f: split ? `(D${i}-B${i})*(C${i}/B${i}+E${i}/D${i})/2` : q.volume ? `E${i}-C${i}` : null }, { v: q.price, s: "int", f: split ? `(E${i}/D${i}-C${i}/B${i})*(B${i}+D${i})/2` : null },
        { v: q.unsplit, s: "int", f: q.unsplit ? `E${i}-C${i}` : null }, { v: q.change, s: "int", f: `F${i}+G${i}+H${i}` }]);
    }
    const z = br.length, sum = (c, v) => ({ v, s: "int", f: `SUM(${c}2:${c}${z})` }), S0 = (k) => rows.reduce((s, q) => s + q[k], 0);
    br.push([t("total"), "", sum("C", S0("from")), "", sum("E", S0("to")), sum("F", S0("volume")), sum("G", S0("price")), sum("H", S0("unsplit")), sum("I", S0("change"))]);
    sheets.push({ name: t("x_revenue"), widths: [26, 18, 18, 18, 18, 20, 26, 16, 16], rows: br });
  }
  if (x.be.state === "at") {
    const ts = [[t("dDays"), t("xControl"), t("xTreat"), t("xPerArm"), t("dNeed"), t("dHave")]], tail = x.test.one_sided ? 1 : 2;
    for (const d of x.designs) {
      const i = ts.length + 1, p0 = x.test.baseline_upgrade_rate * d.window / 90, p1 = p0 + x.be.uplift * d.window / 365;
      if (d.per_arm === null) continue;
      ts.push([d.window, { v: p0, s: "p", f: `${at.baseline_upgrade_rate}*A${i}/90` }, { v: p1, s: "p", f: `B${i}+${C}${abs("be")}/1000*A${i}/365` },
        { v: d.per_arm, s: "int", f: `ROUNDUP((NORMSINV(1-${at.alpha}/${tail})+NORMSINV(${at.power}))^2*(B${i}*(1-B${i})+C${i}*(1-C${i}))/(C${i}-B${i})^2,0)` }, { v: d.needed, s: "int", f: `2*D${i}` }, { v: d.available, s: "int", f: `${C}${abs("eligible")}` }]);
    }
    if (ts.length > 1) sheets.push({ name: t("x_test"), widths: [12, 26, 26, 16, 22, 16], rows: ts });
  }
  sheets.push({ name: t("x_draws"), widths: [44, 14, 14, 18, 18], rows: [[t("asName"), t("asLow"), t("asHigh"), t("atLow"), t("atHigh")], ...x.sens.map((s) => [t(`a_${s.driver}`), ...S.ranges[s.driver].map((v) => scale(s.driver, v)), { v: s.npv_low, s: "int" }, { v: s.npv_high, s: "int" }]), [], [{ v: t("xFixedNote"), s: "wrap" }]] });
  if (r && !r.wrong && r.decision !== "none") {
    const g = (k) => S.counts[k], z = `NORMSINV(1-${at.alpha})`;
    sheets.push({ name: t("x_result"), widths: [40, 24, 24], rows: [[t("resTitle"), t("control"), t("treatment")], [t("accounts"), g("control")[0], g("treatment")[0]], [t("upgrades"), g("control")[1], g("treatment")[1]], [t("cancels"), g("control")[2] ?? "", g("treatment")[2] ?? ""], [t("lasted"), x.window],
      ["%", { v: r.control_rate, s: "p", f: "B3/B2" }, { v: r.treatment_rate, s: "p", f: "C3/C2" }], [`${t("rUp")}, ${t("xPer1000")}`, { v: r.uplift * 1000, s: "dec", f: "(C6-B6)*365/B5*1000" }],
      [t("asLow"), { v: r.uplift_low * 1000, s: "dec", f: `B7-${z}*SQRT(B6*(1-B6)/B2+C6*(1-C6)/C2)*365/B5*1000` }], [t("asHigh"), { v: r.uplift_high * 1000, s: "dec", f: `B7+${z}*SQRT(B6*(1-B6)/B2+C6*(1-C6)/C2)*365/B5*1000` }],
      [t("rNpv"), { v: r.npv, s: "int", f: `B7/1000*${C}${abs("gain")}-${C}${abs("fixed")}` }], [t("cRule"), t(`d_${r.decision}`)]] });
  }
  return sheets;
}
