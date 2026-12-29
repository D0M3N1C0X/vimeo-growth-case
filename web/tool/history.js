// A company's file read as a history: one line per plan and period, with subscribers and revenue. Pure functions, no DOM;
// tests/js/check_history.mjs runs them on files as people save them.
import { matchColumns } from "../design/table.js";
import { numbers, plain } from "../design/values.js";

export const FIELDS = [
  ["period", true, ["periodo", "mese", "month", "quarter", "trimestre", "anno", "year", "date", "data", "esercizio", "fiscal period"]],
  ["plan", true, ["piano", "tier", "product", "prodotto", "segment", "segmento", "category", "categoria", "subscription", "abbonamento", "plan name", "nome piano", "pacchetto", "package"]],
  ["subscribers", false, ["average subscribers", "avg subscribers", "abbonati", "abbonati medi", "iscritti", "customers", "clienti", "accounts", "account", "users", "utenti", "paying users", "utenti paganti", "subs", "members", "active subscribers", "abbonati attivi"]],
  ["revenue", true, ["ricavi", "fatturato", "sales", "net revenue", "ricavi netti", "vendite", "entrate", "mrr", "turnover", "revenues", "income", "incassi"]],
  ["cancelled", false, ["cancelled subscribers", "canceled", "cancellations", "churned", "churn", "disdette", "disdetti", "cancellati", "cancellazioni", "abbandoni", "lost", "lost customers", "persi"]],
  ["upgraded", false, ["upgrades", "upgrade", "moved up", "passaggi", "passati al piano superiore", "passaggi di piano", "expansions"]],
].map(([key, required, aliases]) => ({ key, required, aliases }));
export const match = (headers, saved) => matchColumns(headers, FIELDS, saved);

const MONTHS = ["jan gen january gennaio", "feb february febbraio", "mar march marzo", "apr april aprile", "may mag maggio", "jun giu june giugno",
  "jul lug july luglio", "aug ago august agosto", "sep sept set sett september settembre", "oct ott october ottobre", "nov november novembre", "dec dic december dicembre"].map((x) => x.split(" "));
const century = (y) => (y < 100 ? 2000 + y : y), sane = (y) => y >= 1990 && y <= 2100;

// "2025", "Q3 2025", "2025-07", "07/2025", "Jul 2025", "2025-07-31", "31/07/2025" -> { year, month, months } or null.
// month is the first month of a quarter or a year; a date stands for its month until the distances say otherwise.
export function readPeriod(cell) {
  const s = String(cell ?? "").trim(), p = plain(s), make = (y, month, months) => (sane(century(y)) && month >= 1 && month <= 12 ? { year: century(y), month, months } : null);
  let m;
  if ((m = p.match(/^(?:fy ?|anno )?(\d{4})$/))) return make(+m[1], 1, 12);
  if ((m = p.match(/^(\d{4}|\d{2}) ?[qt] ?([1-4])$/))) return make(+m[1], +m[2] * 3 - 2, 3);
  if ((m = p.match(/^[qt] ?([1-4]) ?(\d{4}|\d{2})$/)) || (m = p.match(/^([1-4]) ?[qt] ?(\d{4}|\d{2})$/))) return make(+m[2], +m[1] * 3 - 2, 3);
  if ((m = p.match(/^([1-4]) trim(?:estre)? (\d{4})$/))) return make(+m[2], +m[1] * 3 - 2, 3);
  if ((m = p.match(/^(\d{4}) (\d{1,2})(?: \d{1,2}(?: \d\d \d\d(?: \d\d)?)?)?$/))) return make(+m[1], +m[2], 1);
  if ((m = p.match(/^(\d{1,2}) (\d{4})$/))) return make(+m[2], +m[1], 1);
  // day first, as in Europe; 07/31/2025 can only be the American order
  if ((m = p.match(/^(\d{1,2}) (\d{1,2}) (\d{4})$/))) return +m[2] > 12 ? make(+m[3], +m[1], 1) : make(+m[3], +m[2], 1);
  if ((m = p.match(/^([a-z]+) (\d{4}|\d{2})$/)) || (m = p.match(/^\d{1,2} ([a-z]+) (\d{4})$/))) return make(+m[2], MONTHS.findIndex((x) => x.includes(m[1])) + 1, 1);
  return null;
}
const index = (p) => p.year * 12 + p.month - 1;
const nameOf = (i, months) => { const y = Math.floor(i / 12), m = i % 12; return months === 12 ? String(y) : months === 3 ? `${y}Q${Math.floor(m / 3) + 1}` : `${y}-${String(m + 1).padStart(2, "0")}`; };

const TOTALS = new Set(["total", "totale", "totals", "totali", "grand total", "totale generale", "summe", "all plans", "tutti i piani", "tutti"]);

// table: what readTable gives. months: 1, 3 or 12 when the person said how long a period is.
// -> { rows: [{ plan, period, subscribers, revenue, cancelled, upgraded }], periods, months, told, plans, issues }
// issues: { level: "stop" | "look", code, rows (lines of the file), detail }
export function read(table, mapping, { months: said = 0 } = {}) {
  const issues = [], add = (level, code, rows = [], detail = "") => issues.push({ level, code, rows, detail });
  const col = (k) => table.rows.map((r) => (mapping[k] ? r[mapping[k]] : "")), at = (i) => table.lines?.[i] ?? i + 2;
  const when = col("period").map(readPeriod), plans = col("plan").map((v) => String(v ?? "").trim());
  const fig = Object.fromEntries(["subscribers", "revenue", "cancelled", "upgraded"].map((k) => { const c = col(k), f = numbers(c, table.decimalComma); return [k, c.map((v) => f(v))]; }));
  const bad = { noPeriod: [], noPlan: [], noRevenue: [], figure: [], total: [] }, keep = [];
  table.rows.forEach((_, i) => {
    if (TOTALS.has(plain(plans[i]))) { bad.total.push(at(i)); return; }
    let fine = true;
    const no = (k) => { bad[k].push(at(i)); fine = false; };
    if (!when[i]) no("noPeriod");
    if (!plans[i]) no("noPlan");
    if (fig.revenue[i] === null) no("noRevenue");
    else if (Object.values(fig).some((f) => f[i] === undefined || (f[i] !== null && f[i] < 0))) no("figure");
    if (fine) keep.push(i);
  });
  for (const k of ["noPeriod", "noPlan", "noRevenue", "figure"]) if (bad[k].length) add("stop", k, bad[k]);
  if (bad.total.length) add("look", "total", bad.total);
  const kinds = new Set(keep.map((i) => when[i].months));
  if (kinds.size > 1) add("stop", "mixed");
  if (!keep.length || kinds.size > 1) { if (!keep.length && !issues.some((x) => x.level === "stop")) add("stop", "empty"); return { rows: [], periods: [], months: 0, told: false, plans: [], issues }; }

  // months written every third month are quarters: the distance between periods says how long one is
  const starts = [...new Set(keep.map((i) => index(when[i])))].sort((a, b) => a - b), gaps = starts.slice(1).map((x, i) => x - starts[i]);
  const written = [...kinds][0], step = gaps.length ? Math.min(...gaps) : written;
  const guess = written === 1 && [3, 12].includes(step) && gaps.every((g) => g % step === 0) ? step : written, months = said || guess;
  if (guess !== written && !said) add("look", "spaced", [], String(guess));
  // the periods that should be there and are not, named so they can be found; the page writes them in its language
  const lost = starts.slice(1).flatMap((x, i) => Array.from({ length: Math.max(0, Math.ceil((x - starts[i]) / step) - 1) }, (_, j) => starts[i] + (j + 1) * step));
  if (lost.length) add("look", "gap", [], lost.map((i) => nameOf(i, written === 1 && months !== 1 ? months : written)));

  const merged = new Map(), twice = [], plus = (a, b) => (a === null && b === null ? null : (a ?? 0) + (b ?? 0));
  const spelled = new Map();                             // "Pro" and "pro " are one plan
  for (const i of keep) {
    const plan = spelled.get(plain(plans[i]) || plans[i]) ?? spelled.set(plain(plans[i]) || plans[i], plans[i]).get(plain(plans[i]) || plans[i]);
    const period = nameOf(index(when[i]), written === 1 && months !== 1 ? months : written), key = JSON.stringify([plan, period]);
    const row = { plan, period, ...Object.fromEntries(Object.entries(fig).map(([k, f]) => [k, f[i]])) }, old = merged.get(key);
    if (!old) { merged.set(key, row); continue; }
    twice.push(at(i));
    if ((old.subscribers === null) !== (row.subscribers === null)) row.subscribers = old.subscribers = null;
    for (const k of Object.keys(fig)) old[k] = plus(old[k], row[k]);
  }
  if (twice.length) add("look", "twice", twice);
  const rows = [...merged.values()], unsplit = [...new Set(rows.filter((r) => r.subscribers === null || (r.subscribers === 0 && r.revenue > 0)).map((r) => r.plan))];
  for (const r of rows) if (r.subscribers === 0 && r.revenue > 0) r.subscribers = null;
  if (unsplit.length) add("look", "unsplit", [], unsplit.join(", "));
  const periods = [...new Set(rows.map((r) => r.period))].sort();
  if (periods.length < 2) add("look", "one");
  return { rows, periods, months, told: guess !== written, plans: [...new Set(rows.map((r) => r.plan))], issues };
}

// The same period a year earlier when the file has it, so that a season is never mistaken for a trend; else the first.
export function before(periods, to, months) {
  const i = periods.indexOf(to), year = String(+to.slice(0, 4) - 1) + to.slice(4);
  return periods.includes(year) ? year : months === 12 && i > 0 ? periods[i - 1] : periods[0];
}

// The plan with the most subscribers, and the dearest of the others, in the last period that has both.
export function roles(hist) {
  for (const period of [...hist.periods].reverse()) {
    const here = hist.rows.filter((r) => r.period === period && r.subscribers > 0 && r.revenue > 0);
    if (!here.length) continue;
    const base = here.reduce((a, r) => (r.subscribers > a.subscribers ? r : a)), per = (r) => r.revenue / r.subscribers;
    const above = here.filter((r) => r !== base && per(r) > per(base));
    return { period, base: base.plan, target: above.length ? above.reduce((a, r) => (per(r) > per(a) ? r : a)).plan : "" };
  }
  return { period: hist.periods.at(-1) ?? "", base: "", target: "" };
}

// Share of a plan's subscribers that cancel or move up in 90 days, over its last twelve months; null when not in the file.
export function rate90(hist, plan, field) {
  const n = Math.max(1, Math.round(12 / hist.months)), last = hist.rows.filter((r) => r.plan === plan && r[field] !== null && r.subscribers > 0)
    .sort((a, b) => (a.period < b.period ? -1 : 1)).slice(-n);
  if (!last.length) return null;
  return last.reduce((s, r) => s + r[field], 0) / last.reduce((s, r) => s + r.subscribers, 0) / hist.months * 3;
}
