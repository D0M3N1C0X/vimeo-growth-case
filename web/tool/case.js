// What the person entered, turned into the case: which figures are theirs, which are estimates, and everything the
// sections and the documents show. Pure functions, no DOM; the arithmetic is in engine.js.
import * as E from "./engine.js";
import { read, roles } from "./history.js";

export const BASE = ["self_serve_subscribers", "self_serve_arpu", "enterprise_arpu"];
export const TESTS = ["baseline_upgrade_rate", "guardrail_churn", "guardrail_margin", "alpha", "power", "one_sided"];
// the assumptions in the order they are read, and what kind of figure each one is
export const KIND = { eligible_share: "pct", uplift: "pct", planned_uplift: "pct", upgrades_per_ae: "int", ae_cost: "money", entry_acv_share: "pct", retention: "pct",
  base_retention: "pct", gross_margin: "pct", outreach_cost: "money", build_cost: "money", years: "int", discount_rate: "pct",
  baseline_upgrade_rate: "pct", guardrail_churn: "pct", guardrail_margin: "pct", alpha: "pct", power: "pct", price_rise: "pct", price_loss: "pct", points_kept: "pct",
  self_serve_subscribers: "int", self_serve_arpu: "money", enterprise_arpu: "money" };
// smallest and largest value each can take
export const LIMIT = { eligible_share: [0.0001, 1], uplift: [0, 1], planned_uplift: [0, 1], upgrades_per_ae: [1, 1e5], ae_cost: [0, 1e8], entry_acv_share: [0.01, 3], retention: [0, 2],
  base_retention: [0, 1], gross_margin: [0.01, 1], outreach_cost: [0, 1e6], build_cost: [0, 1e10], years: [1, 5], discount_rate: [0, 1],
  baseline_upgrade_rate: [0, 0.5], guardrail_churn: [0, 0.9], guardrail_margin: [0.0001, 0.5], alpha: [0.001, 0.3], power: [0.5, 0.99], price_rise: [0, 2], price_loss: [0, 1], points_kept: [0, 1],
  self_serve_subscribers: [1, 1e10], self_serve_arpu: [0.01, 1e8], enterprise_arpu: [0.01, 1e9] };
export const clamp = (k, v) => { const [a, b] = LIMIT[k], x = Math.min(b, Math.max(a, v)); return ["years", "upgrades_per_ae", "self_serve_subscribers"].includes(k) ? Math.round(x) : x; };
export const assumptions = (S) => Object.keys(KIND).slice(0, 13).filter((k) => S.sells === "team" || !["planned_uplift", "upgrades_per_ae", "ae_cost"].includes(k));

const copy = (x) => JSON.parse(JSON.stringify(x));
export const fresh = (CFG) => ({ service: "", currency: "EUR", example: "", file: null, mapping: {}, months: 0, hand: false, base_plan: "", target_plan: "", period: "", from: "", to: "", typed: {},
  sells: "product", ...start(CFG, "product"), measured: {}, window: 0, counts: null });
// The starting estimates: the memo's for a sales team, the invented app's for a plan sold in the product.
function start(CFG, sells) {
  const x = copy(sells === "team" ? CFG.vimeo : CFG.app);
  return { bet: { base_retention: 1, ...x.bet }, ranges: x.ranges, test: x.test, lever: x.lever };
}
export function setSells(S, CFG, sells) {
  const x = start(CFG, sells), kept = (k) => S.measured[k];
  S.sells = sells;
  for (const k of Object.keys(x.bet)) if (!kept(k)) S.bet[k] = x.bet[k];
  for (const k of Object.keys(x.ranges)) if (!kept(k)) S.ranges[k] = x.ranges[k];
  for (const k of Object.keys(x.test)) if (!kept(k)) S.test[k] = x.test[k];
}
export function example(CFG, name, title) {
  const x = CFG[name], S = fresh(CFG);
  return { ...S, ...copy({ bet: x.bet, ranges: x.ranges, test: x.test, lever: x.lever, counts: x.counts }), service: title, example: name, sells: x.bet.sales_team ? "team" : "product",
    currency: name === "vimeo" ? "USD" : "EUR", typed: copy(x.base || {}), window: x.window };
}
export function setValue(S, k, v) {
  S.bet[k] = clamp(k, v);
  const r = S.ranges[k];
  // the low and high keep their distance from the value when it moves outside them
  if (r && (S.bet[k] < r[0] || S.bet[k] > r[1])) S.ranges[k] = [clamp(k, S.bet[k] * 0.6), clamp(k, S.bet[k] * 1.4)];
}

export function history(S) {
  if (!S.file || ["period", "plan", "revenue"].some((k) => !S.mapping[k])) return null;
  return read(S.file, S.mapping, { months: S.months });
}
// Who plays which part, when the file is new or its columns change.
export function cast(S, hist) {
  if (!hist?.rows.length) return;
  const r = roles(hist);
  if (!hist.plans.includes(S.base_plan)) { S.base_plan = r.base; S.target_plan = r.target; }
  if (S.target_plan && !hist.plans.includes(S.target_plan)) S.target_plan = "";
}
// The figures the case starts from: the file's, unless the person typed one.
export function base(S, hist) {
  const has = (plan, p) => hist.rows.some((r) => r.plan === plan && r.period === p && r.subscribers > 0);
  const period = hist?.rows.length ? [...hist.periods].reverse().find((p) => has(S.base_plan, p) && (!S.target_plan || has(S.target_plan, p))) ?? "" : "";
  const file = period ? E.start(hist.rows, period, hist.months, S.base_plan, S.target_plan) : {};
  return { period, file, value: Object.fromEntries(BASE.map((k) => [k, S.typed[k] ?? file[k] ?? null])) };
}

export function compute(S, b) {
  const bet = { ...S.bet, sales_team: S.sells === "team", uplift: S.bet.uplift }, test = S.test, [n0, n1] = E.line(b, bet);
  const m = E.model(bet, b), be = E.breakeven(b, bet), designs = E.designs(b, bet, test), enough = designs.find((d) => d.feasible);
  const window = S.window || enough?.window || 365;
  return { bet, base: b, test, m, be, npv: n0 + bet.uplift * (n1 - n0), at: (u) => n0 + u * (n1 - n0), sens: E.sensitivity(b, bet, S.ranges), joint: E.joint(b, bet, S.ranges),
    levers: E.levers(b, bet, S.lever), designs, enough, window, design: designs.find((d) => d.window === window) ?? null, deepest: Math.min(0, ...m.years.map((y) => y.cumulative)) };
}
// The counts of a finished test, or null while they are incomplete; { wrong } when they cannot be.
export function result(S, x) {
  const c = S.counts, n = (v) => v !== null && v !== undefined;
  if (!c || [c.control, c.treatment].some((g) => !g || !n(g[0]) || !n(g[1]) || g[0] < 1)) return null;
  if ([c.control, c.treatment].some((g) => g[1] > g[0] || (g[2] ?? 0) > g[0])) return { wrong: true };
  return { ...E.readout(x.base, x.bet, x.test, { control: [c.control[0], c.control[1], c.control[2] ?? null], treatment: [c.treatment[0], c.treatment[1], c.treatment[2] ?? null] }, x.window), window: x.window };
}
export const estimates = (S) => assumptions(S).filter((k) => !S.measured[k]).length;
