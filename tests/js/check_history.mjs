// Reading a company's file: periods as people write them, files as Excel saves them, and what must stop the reading.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseCsv } from "../../web/design/table.js";
import { FIELDS, before, match, rate90, read, readPeriod, roles } from "../../web/tool/history.js";

const load = (text, how) => { const t = parseCsv(text, FIELDS), m = match(t.headers); return { ...read(t, m.mapping, how), missing: m.missing }; };
const codes = (h) => h.issues.map((i) => i.code);
let n = 0;
const test = (name, fn) => { fn(); n++; };

test("periods", () => {
  for (const [s, y, m, k] of [["2025", 2025, 1, 12], [2025, 2025, 1, 12], ["FY2025", 2025, 1, 12], ["2025Q3", 2025, 7, 3], ["Q3 2025", 2025, 7, 3], ["2025-Q3", 2025, 7, 3], ["T3 2025", 2025, 7, 3],
    ["3Q25", 2025, 7, 3], ["2025-07", 2025, 7, 1], ["07/2025", 2025, 7, 1], ["2025-07-31", 2025, 7, 1], ["31/07/2025", 2025, 7, 1], ["07/31/2025", 2025, 7, 1], ["Jul 2025", 2025, 7, 1], ["luglio 2025", 2025, 7, 1], ["lug-25", 2025, 7, 1], ["3° trimestre 2025", 2025, 7, 3]])
    assert.deepEqual(readPeriod(s), { year: y, month: m, months: k }, String(s));
  for (const s of ["", "n/a", "2025-13", "99/2025", "12", "Pro"]) assert.equal(readPeriod(s), null, s);
});
test("an Italian Excel file", () => {
  const h = load("Mese;Piano;Abbonati;Ricavi;Disdette\r\n01/2026;Base;1.200;9.588,50;40\r\n01/2026;Più;300;5.997,00;6\r\n02/2026;Base;1.250;9.987,00;42\r\n02/2026;Più;310;6.196,90;5\r\n");
  assert.deepEqual([h.issues, h.months, h.periods, h.plans], [[], 1, ["2026-01", "2026-02"], ["Base", "Più"]]);
  assert.deepEqual([h.rows[0].subscribers, h.rows[0].revenue], [1200, 9588.5]);
  assert.deepEqual(roles(h), { period: "2026-02", base: "Base", target: "Più" });
  assert.ok(Math.abs(rate90(h, "Base", "cancelled") - 82 / 2450 * 3) < 1e-12);
  assert.equal(rate90(h, "Base", "upgraded"), null);
});
test("quarter-end months are quarters, unless the person says otherwise", () => {
  const text = "month,plan,subscribers,revenue\n2025-03,A,10,100\n2025-06,A,11,110\n2025-09,A,12,120\n";
  const h = load(text);
  assert.deepEqual([h.months, h.periods, codes(h)], [3, ["2025Q1", "2025Q2", "2025Q3"], ["spaced"]]);
  assert.equal(load(text, { months: 1 }).months, 1);
});
test("totals are not a plan, repeated rows are added up, spellings are joined", () => {
  const h = load("period,plan,subscribers,revenue\n2025,Pro,10,100\n2025,pro ,5,50\n2025,Total,15,150\n2024,Pro,9,80\n");
  assert.deepEqual([h.plans, h.rows[0].subscribers, h.rows[0].revenue, codes(h).sort()], [["Pro"], 15, 150, ["total", "twice"]]);
  assert.deepEqual(h.issues.find((i) => i.code === "twice").rows, [3]);
});
test("what stops the reading names the rows", () => {
  const h = load("period,plan,subscribers,revenue\n2025,Pro,ten,100\nsoon,Pro,1,5\n2025,,1,5\n2024,Pro,9,\n2023,Pro,9,-4\n2022,Pro,8,70\n");
  assert.deepEqual(Object.fromEntries(h.issues.filter((i) => i.level === "stop").map((i) => [i.code, i.rows])), { noPeriod: [3], noPlan: [4], noRevenue: [5], figure: [2, 6] });
  assert.deepEqual(codes(load("period,plan,revenue\n2025,A,1\n2025Q1,A,1\n")), ["mixed"]);
  assert.deepEqual(load("when,who\n2025,A\n").missing, ["period", "plan", "revenue"]);
});
test("revenue without subscribers is kept, unsplit", () => {
  const h = load("period,plan,subscribers,revenue\n2024,Pro,9,80\n2025,Pro,9,90\n2024,Extras,,7\n2025,Extras,0,8\n");
  assert.deepEqual([h.rows.filter((r) => r.plan === "Extras").map((r) => r.subscribers), codes(h)], [[null, null], ["unsplit"]]);
});
test("the year before, when there is one", () => {
  assert.equal(before(["2024Q3", "2025Q1", "2025Q3"], "2025Q3", 3), "2024Q3");
  assert.equal(before(["2025Q1", "2025Q2"], "2025Q2", 3), "2025Q1");
  assert.equal(before(["2021", "2023", "2024"], "2024", 12), "2023");
});
test("the examples on the page", () => {
  const v = load(readFileSync(new URL("../../web/tool/example_vimeo.csv", import.meta.url), "utf8")), a = load(readFileSync(new URL("../../web/tool/example_app.csv", import.meta.url), "utf8"));
  assert.deepEqual([v.months, v.periods.length, roles(v)], [3, 6, { period: "2025Q3", base: "Self-Serve", target: "Vimeo Enterprise" }]);
  assert.deepEqual([a.months, a.periods.length, roles(a), a.issues], [1, 24, { period: "2026-12", base: "Basic", target: "Premium" }, []]);
  assert.deepEqual(load(readFileSync(new URL("../../web/tool/template.csv", import.meta.url), "utf8")).issues, []);
});
console.log(`${n} of ${n} reading tests pass`);
