import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { readXlsx, writeXlsx } from "../../web/design/xlsx.js";

const VIEWS = ["data", "revenue", "bet", "test", "result", "documents"];
const file = (text, name = "subscriptions.csv") => ({ name, mimeType: "text/csv", buffer: Buffer.from(text) });
// a small gym chain, as an Italian Excel saves it: semicolons, decimal commas, months, a total line
const GYM = "Mese;Abbonamento;Iscritti;Incassi;Disdette;Passaggi di piano\r\n"
  + [["11/2026", 4000, "119.600,00", 160, 20, 600, "35.940,00"], ["12/2026", 3900, "120.900,00", 156, 24, 640, "38.336,00"]].map(([m, n, r, c, u, n2, r2]) => `${m};Base;${n};${r};${c};${u}\r\n${m};Completo;${n2};${r2};12;\r\n${m};Totale;${n + n2};1,00;;\r\n`).join("");
let errors;
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("request", (r) => { const u = new URL(r.url()); if (/^http/.test(u.protocol) && u.origin !== "http://127.0.0.1:4173") errors.push(`left the page: ${r.url()}`); if (r.method() !== "GET") errors.push(r.method()); });
  page.on("dialog", (d) => d.accept());
});
test.afterEach(() => expect(errors).toEqual([]));

const open = async (page, lang = "en") => { await page.goto(`/tool/?lang=${lang}`); await expect(page.locator("body")).toHaveAttribute("data-ready", "1"); };
const go = (page, v) => page.locator(`#line [data-v="${v}"]`).click();
const load = async (page, name, lang) => { await open(page, lang); await page.locator(`#ex-${name}`).click(); await expect(page.locator("#view-revenue")).toBeVisible(); };
const set = async (page, id, v) => { await page.locator(`#${id}`).fill(String(v)); await page.locator(`#${id}`).press("Tab"); };
const saved = async (page, id) => { const [d] = await Promise.all([page.waitForEvent("download"), page.locator(`#${id}`).click()]); return { name: d.suggestedFilename(), bytes: await readFile(await d.path()) }; };

for (const [device, viewport, colorScheme] of [["computer", { width: 1280, height: 900 }, "light"], ["phone", { width: 360, height: 740 }, "dark"]]) for (const lang of ["en", "it"]) test(`both examples, every section, ${device}, ${lang}`, async ({ page }) => {
  await page.setViewportSize(viewport);
  await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
  for (const name of ["vimeo", "app"]) {
    await load(page, name, lang);
    for (const v of VIEWS) {
      await go(page, v);
      await expect(page.locator(`#view-${v}`)).toBeVisible();
      if (v === "documents") for (const d of ["note", "plan", "record"]) { await page.locator(`#read-${d}`).click(); expect(await page.locator("#sheet").innerText()).not.toMatch(/\{\w+\}|undefined|NaN/); }
      expect(await page.locator("main").innerText()).not.toMatch(/\{\w+\}|undefined|NaN|\[object/);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${v} is wider than the screen`).toBeLessThanOrEqual(0);
      // no letter of a chart falls outside it, and no name runs under a figure
      expect(await page.evaluate(() => [...document.querySelectorAll("svg.chart")].filter((s) => s.clientWidth).flatMap((s) => { const b = s.getBoundingClientRect(); return [...s.querySelectorAll("text")].filter((t) => { const r = t.getBoundingClientRect(); return r.left < b.left - 1 || r.right > b.right + 1; }).map((t) => t.textContent); })), `${v}: cut chart text`).toEqual([]);
      expect(await page.evaluate(() => [...document.querySelectorAll("svg.chart")].filter((s) => s.clientWidth).flatMap((s) => { const t = [...s.querySelectorAll("text")].map((e) => [e.textContent, e.getBoundingClientRect()]); return t.flatMap(([a, p], i) => t.slice(i + 1).filter(([, q]) => Math.min(p.right, q.right) - Math.max(p.left, q.left) > 1 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 3).map(([b]) => `${a} / ${b}`)); })), `${v}: overlapping chart text`).toEqual([]);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map((x) => `${v}: ${x.id} ${x.nodes.slice(0, 3).map((n) => n.target).join(" ")}`)).toEqual([]);
    }
  }
});

test("Vimeo's numbers give the memo back", async ({ page }) => {
  await load(page, "vimeo");
  await expect(page.locator("#r-say")).toContainText("Q3 2024 and Q3 2025");
  await go(page, "bet");
  await expect(page.locator("#b-kpis")).toContainText("$2.21M");
  await expect(page.locator("#b-kpis")).toContainText("0.68%");
  await go(page, "test");
  await expect(page.locator("#t-say")).toContainText("180 days");
  await expect(page.locator("#t-say")).toContainText("20,982");
});

test("a company's own file: columns found, totals left out, and a case a hand calculation confirms", async ({ page }) => {
  await open(page);
  await page.locator("#file").setInputFiles(file(GYM));
  await expect(page.locator("#check")).toContainText("4 rows");
  await expect(page.locator("#p-base")).toHaveValue("Base");
  await expect(page.locator("#p-target")).toHaveValue("Completo");
  await expect(page.locator("#c-self_serve_subscribers")).toHaveValue("3900");
  await expect(page.locator("#c-self_serve_arpu")).toHaveValue("372");              // 120,900 / 3,900 x 12
  await expect(page.locator("#c-enterprise_arpu")).toHaveValue("718.8");            // 38,336 / 640 x 12
  await page.locator("#go").click();
  await expect(page.locator("#r-say")).toContainText("Nov 2026 and Dec 2026");
  await go(page, "bet");
  // one year, no discount, every subscriber eligible, 10% move up: 390 x (718.80 - 372) x half a year x 50% - 3,900 x 1 - 1,000
  for (const [k, v] of Object.entries({ eligible_share: 100, uplift: 10, entry_acv_share: 100, retention: 100, base_retention: 100, gross_margin: 50, outreach_cost: 1, build_cost: 1000, years: 1, discount_rate: 0 })) await set(page, `a-${k}`, v);
  await expect(page.locator("#b-years .tot")).toContainText("€28,913");
  await go(page, "test");
  await page.locator('[data-use="guardrail_churn"]').click();
  await expect(page.locator("#t-guardrail_churn")).toHaveValue("12");               // 316 of 7,900 a month, over three months
});

test("three typed numbers are enough, and an impossible case says so", async ({ page }) => {
  await open(page);
  await page.locator("#by-hand").click();
  await expect(page.locator("#go")).toBeDisabled();
  await set(page, "c-self_serve_subscribers", 48000); await set(page, "c-self_serve_arpu", 96); await set(page, "c-enterprise_arpu", 60);
  await expect(page.locator("#need")).toBeVisible();
  await page.locator("#go").click();
  await expect(page.locator("#view-bet")).toBeVisible();
  await expect(page.locator("#use")).toContainText("Never");
  await go(page, "test");
  await expect(page.locator("#t-sizes")).toBeHidden();
  await go(page, "documents");
  await expect(page.locator("#word-plan")).toBeDisabled();
  await go(page, "data");
  await set(page, "c-enterprise_arpu", 240);
  await go(page, "test");
  await expect(page.locator("#t-odds")).toBeVisible();
});

test("a bad file is refused with the lines to correct, and a file without the columns asks for them", async ({ page }) => {
  await open(page);
  await page.locator("#file").setInputFiles(file("period,plan,subscribers,revenue\n2026-01,A,10,100\nsoon,A,11,110\n2026-03,A,12,lots\n"));
  await expect(page.locator("#check")).toContainText("Rows: 3");
  await expect(page.locator("#go")).toHaveCount(0);
  await page.locator("#file").setInputFiles(file("when,x1,x2,x3\n2026-01,Basic,10,100\n2026-01,Pro,5,200\n", "odd.csv"));
  for (const [k, h] of [["period", "when"], ["plan", "x1"], ["subscribers", "x2"], ["revenue", "x3"]]) await page.locator(`#m-${k}`).selectOption(h);
  await expect(page.locator("#go")).toBeEnabled();
  await expect(page.locator("#p-target")).toHaveValue("Pro");
});

test("an Excel file works too, and what a cell contains is never run", async ({ page }) => {
  await open(page);
  const plan = '<img src=x onerror="document.title=1">';
  await page.locator("#file").setInputFiles({ name: "s.xlsx", mimeType: "application/octet-stream", buffer: Buffer.from(writeXlsx([{ name: "A", rows: [["Period", "Plan", "Subscribers", "Revenue"], ["2025", plan, 100, 1000], ["2026", plan, 90, 1000], ["2025", "Plus", 10, 400], ["2026", "Plus", 12, 500]] }])) });
  await page.locator("#go").click();
  await expect(page.locator("#r-table")).toContainText(plan);
  for (const v of VIEWS) await go(page, v);
  await page.locator("#read-note").click();
  await expect(page.locator("main img")).toHaveCount(0);
});

test("a click right after typing is not lost, and the measured result goes into the case", async ({ page }) => {
  await load(page, "app");
  await go(page, "bet");
  await page.locator("#a-uplift").fill("3");
  await go(page, "test");
  await expect(page.locator("#view-test")).toBeVisible();
  await go(page, "bet");
  await expect(page.locator("#a-uplift")).toHaveValue("3");
  await go(page, "result");
  await expect(page.locator(".verdict")).toHaveClass(/is-scale/);
  await page.locator("#n-apply").click();
  await go(page, "bet");
  await expect(page.locator("#o-uplift")).toBeChecked();
  await expect(page.locator("#a-uplift")).toHaveValue(/^4\.5/);
  await go(page, "result");
  await set(page, "n-treatment-1", 310);
  await expect(page.locator(".verdict")).toHaveClass(/is-stop/);
  await set(page, "n-treatment-1", 99999);
  await expect(page.locator("#n-out .warn")).toBeVisible();
});

test("the documents and the workbook download, and the workbook opens", async ({ page }) => {
  await load(page, "vimeo");
  await go(page, "documents");
  for (const [k, name] of [["note", "upgrade_case.docx"], ["plan", "test_plan.docx"], ["record", "decision.docx"]]) { const d = await saved(page, `word-${k}`); expect(d.name).toBe(name); expect(d.bytes.subarray(0, 2).toString()).toBe("PK"); }
  const x = await saved(page, "excel"), sheets = await readXlsx(x.bytes.buffer.slice(x.bytes.byteOffset, x.bytes.byteOffset + x.bytes.length));
  expect(JSON.stringify(sheets)).toContain("Net present value");
});

test("the working file needs its password and brings everything back", async ({ page }) => {
  await open(page);
  await page.locator("#file").setInputFiles(file(GYM));
  await page.locator("#service").fill("Palestre Riunite");
  await page.locator("#go").click();
  await go(page, "bet");
  await set(page, "a-uplift", 7);
  await page.locator("#save").click();
  await page.locator("#password").fill("una frase lunga"); await page.locator("#password-2").fill("una frase lunga");
  const f = await saved(page, "dialog-ok");
  expect(f.bytes.toString()).not.toMatch(/Palestre|Completo/);
  await page.locator("#clear").click();
  await expect(page.locator("#service")).toHaveValue("");
  await page.locator("#file-work").setInputFiles({ name: f.name, mimeType: "application/json", buffer: f.bytes });
  await page.locator("#password").fill("sbagliata!!"); await page.locator("#dialog-ok").click();
  await expect(page.locator("#dialog-error")).toBeVisible();
  await page.locator("#password").fill("una frase lunga"); await page.locator("#dialog-ok").click();
  await expect(page.locator("#a-uplift")).toHaveValue("7");
  await expect(page.locator("#service")).toHaveValue("Palestre Riunite");
});

test("the memo's own model still opens from its old links", async ({ page }) => {
  await page.route(/zgo\.at/, (r) => r.fulfill({ body: "", contentType: "text/javascript" }));       // the visit counter of that page
  await page.goto("/model/#uplift=2");
  await expect(page.locator("body")).toContainText("$");
  errors = errors.filter((e) => !/zgo\.at|404/.test(e));
});
