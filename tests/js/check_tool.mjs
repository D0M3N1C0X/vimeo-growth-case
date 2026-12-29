// The tool's sentences and documents, without a browser: both examples, a service typed by hand and three awkward ones,
// in English and Italian. With a folder as argument it also writes each workbook there, for tests/test_tool_workbook.py.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { parseCsv } from "../../web/design/table.js";
import { word } from "../../web/design/docx.js";
import { writeXlsx } from "../../web/design/xlsx.js";
import { createI18n } from "../../web/design/i18n.js";
import { BASE, base, cast, compute, example, fresh, history, result, setSells, setValue } from "../../web/tool/case.js";
import { FIELDS, before, match } from "../../web/tool/history.js";
import { bridge } from "../../web/tool/engine.js";
import { decision, note, testPlan, workbook } from "../../web/tool/report.js";
import { TEXT } from "../../web/tool/text.js";
import { words } from "../../web/tool/words.js";

globalThis.document = { querySelectorAll: () => [] };
const here = new URL("../../web/tool/", import.meta.url), read = (f) => readFileSync(new URL(f, here), "utf8"), CFG = JSON.parse(read("tool.json"));
const { writeDocx, toHtml } = word({ ink: "14181D", soft: "62676F", line: "D3D5D8", fill: "FFECE6" });
const out = process.argv[2];

const keys = (d) => Object.keys(d).sort();
assert.deepEqual(keys(TEXT.en), keys(TEXT.it), "a text is missing in one language");
const holes = (s) => (JSON.stringify(s).match(/\{\w+\}/g) || []).sort();
for (const k of keys(TEXT.en)) assert.deepEqual([...new Set(holes(TEXT.en[k]))], [...new Set(holes(TEXT.it[k]))], `${k}: different placeholders`);
// every key the page asks for by name exists
for (const f of ["app.js", "words.js", "report.js", ...["data", "revenue", "bet", "test", "result", "documents"].map((v) => `ws/${v}.js`)])
  for (const [, k] of read(f).matchAll(/\bt\("(\w+)"/g)) assert.ok(k in TEXT.en, `${f} asks for the text "${k}"`);
for (const [, k] of read("index.html").matchAll(/data-i18n="(\w+)"/g)) assert.ok(k in TEXT.en, `index.html asks for "${k}"`);

function fromFile(S, name) {
  const t = parseCsv(read(name), FIELDS);
  S.file = { name, headers: t.headers, rows: t.rows, lines: t.lines, decimalComma: t.decimalComma };
  S.mapping = match(t.headers).mapping;
  return S;
}
const typed = (n, a, b, change = () => {}) => { const S = fresh(CFG); S.hand = true; S.typed = Object.fromEntries(BASE.map((k, i) => [k, [n, a, b][i]])); change(S); return S; };
const CASES = {
  vimeo: fromFile(example(CFG, "vimeo", "Vimeo"), "example_vimeo.csv"),
  app: fromFile(example(CFG, "app", "App"), "example_app.csv"),
  hand: typed(48_000, 96, 240),
  team: typed(90_000, 300, 9_000, (S) => { S.currency = "PLN"; setSells(S, CFG, "team"); setValue(S, "years", 5); }),
  never: typed(5_000, 120, 60),                                                                    // the higher plan is cheaper
  free: typed(5_000, 50, 400, (S) => { S.bet.outreach_cost = 0; S.bet.build_cost = 0; }),           // nothing to pay back
};
let seen = 0;
const summary = {};
for (const lang of ["en", "it"]) for (const [name, S] of Object.entries(CASES)) {
  const i18n = createI18n(TEXT, "en"), W = words(i18n, () => S), hist = history(S);
  if (lang === "it") { globalThis.document.documentElement = {}; i18n.set("it"); }
  cast(S, hist);
  if (hist) { S.to = hist.periods.at(-1); S.from = before(hist.periods, S.to, hist.months); }
  const x = compute(S, base(S, hist).value), p = { S, x, hist, rows: hist ? bridge(hist.rows, S.from, S.to) : null, r: result(S, x), W, today: W.date(new Date(Date.UTC(2027, 0, 4))) };
  const docs = [note(p), ...(x.be.state === "at" ? [testPlan(p)] : []), ...(p.r ? [decision(p)] : [])];
  for (const d of docs) {
    const html = toHtml(d);
    assert.doesNotMatch(html, /undefined|NaN|Infinity|\{\w+\}|\[object|null/, `${lang} ${name}: ${html.match(/.{40}(undefined|NaN|Infinity|\{\w+\}|\[object|null).{20}/)?.[0]}`);
    assert.ok(writeDocx(d, { title: d[0].h1, lang: "en-GB" }).length > 3000);
    seen++;
  }
  const book = workbook(p);
  assert.doesNotMatch(JSON.stringify(book), /undefined|NaN|\{\w+\}/, `${lang} ${name}: workbook`);
  for (const s of book) for (const row of s.rows) for (const c of row) if (c?.f) assert.ok(Number.isFinite(c.v), `${lang} ${name}: ${s.name} ${c.f} has no value`);
  if (out) writeFileSync(`${out}/${name}_${lang}.xlsx`, writeXlsx(book));
  if (lang === "en") summary[name] = { base: x.base, bet: x.bet, test: x.test, npv: x.npv, be: x.be, needed: x.designs.map((d) => d.needed) };
  seen++;
}
assert.deepEqual([CASES.never, CASES.free].map((S) => compute(S, base(S, null).value).be.state), ["never", "free"]);
assert.ok(Math.abs(summary.vimeo.npv - 2_211_137) < 1, "the Vimeo example no longer gives the memo's value");
if (out) writeFileSync(`${out}/summary.json`, JSON.stringify(summary));
console.log(`${keys(TEXT.en).length} texts in two languages, ${seen} documents and workbooks written`);
