// Section 6: the case, the test plan and the decision in Word, the model in Excel.
import { word } from "../../design/docx.js";
import { writeXlsx } from "../../design/xlsx.js";
import { decision, note, testPlan, workbook } from "../report.js";

const { writeDocx, toHtml } = word({ ink: "14181D", soft: "62676F", line: "D3D5D8", fill: "FFECE6" });
const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document", XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
let open = "";
const parts = (A) => ({ S: A.S, x: A.x(), hist: A.hist(), rows: A.rows(), r: A.result(), W: A.W, today: A.W.date() });
const MAKE = { note, plan: testPlan, record: decision }, NAME = { en: { note: "upgrade_case", plan: "test_plan", record: "decision" }, it: { note: "caso_upgrade", plan: "piano_del_test", record: "decisione" } };
export function render(A) {
  const { t, esc, $ } = A, p = parts(A), can = { note: true, plan: p.x.be.state === "at", record: Boolean(p.r && !p.r.wrong) }, lang = A.i18n.lang;
  if (!can[open]) open = "";
  const why = { plan: p.x.be.state === "free" ? "testFree" : "testNever", record: "dRecNo" };
  const card = (k, title) => `<div class="doc"><h2>${esc(t(title))}</h2><p>${esc(t(can[k] ? `${title}Sub` : why[k]))}</p><div class="s-actions"><button type="button" class="s-btn is-small" id="read-${k}" aria-expanded="${open === k}" ${can[k] ? "" : "disabled"}>${esc(t(open === k ? "close" : "read"))}</button><button type="button" class="s-btn is-small" id="word-${k}" ${can[k] ? "" : "disabled"}>${esc(t("word"))}</button></div></div>`;
  $("view-documents").innerHTML = `<h1 class="view-title">${esc(t("doTitle"))}</h1><div class="s-card"><p class="s-sub">${esc(t("doSub"))}</p><div class="docs">${card("note", "dNote")}${card("plan", "dPre")}${card("record", "dRec")}
    <div class="doc"><h2>${esc(t("dXl"))}</h2><p>${esc(t("dXlSub"))}</p><div class="s-actions"><button type="button" class="s-btn is-small" id="excel">${esc(t("download"))}</button></div></div></div>
    ${open ? `<div class="sheet" id="sheet">${toHtml(MAKE[open](p))}</div>` : ""}</div>`;
  document.querySelectorAll("#sheet .s-table-wrap").forEach((w) => { w.tabIndex = 0; });        // wide tables scroll with the keyboard too
  for (const k of Object.keys(MAKE)) {
    $(`read-${k}`).addEventListener("click", () => { open = open === k ? "" : k; render(A); $(`read-${k}`).focus({ preventScroll: true }); $("sheet")?.scrollIntoView({ block: "start", behavior: "smooth" }); });
    $(`word-${k}`).addEventListener("click", () => { const blocks = MAKE[k](p); A.download(writeDocx(blocks, { title: blocks[0].h1, lang: lang === "it" ? "it-IT" : "en-GB" }), `${NAME[lang][k]}.docx`, DOCX); });
  }
  $("excel").addEventListener("click", () => A.download(writeXlsx(workbook(p)), `${lang === "it" ? "modello_upgrade" : "upgrade_model"}.xlsx`, XLSX));
}
export const update = render;
