// Section 1: the file or three typed figures, the columns, the check, and where the case starts.
import { parseCsv, readTable, rememberMapping, savedMapping } from "../../design/table.js";
import { FIELDS, match } from "../history.js";
import { BASE, example, fresh, setSells } from "../case.js";
import { CURRENCIES } from "../words.js";

let editColumns = false;

function take(A, S, table, name) {
  S.file = { name, headers: table.headers, rows: table.rows, lines: table.lines, decimalComma: table.decimalComma };
  S.mapping = match(table.headers, savedMapping("subscriptions", table.headers)).mapping;
  editColumns = false;
}
export function start(A) {
  const { $, t } = A, drop = $("drop"), input = $("file");
  const load = async (f) => {
    try {
      const S = { ...fresh(A.CFG), service: A.S.example ? "" : A.S.service, currency: A.S.example ? "EUR" : A.S.currency };
      take(A, S, await readTable(f, { fields: FIELDS }), f.name);
      A.replace(S);
      guessSale(A);
      A.render();
      $("data-steps").scrollIntoView({ block: "start", behavior: "smooth" });
    } catch (e) { A.fail(t("eFile", { f: f.name, e: e.message })); }
    input.value = "";
  };
  input.addEventListener("change", () => input.files[0] && load(input.files[0]));
  drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.classList.add("is-over"); });
  drop.addEventListener("dragleave", () => drop.classList.remove("is-over"));
  drop.addEventListener("drop", (e) => { e.preventDefault(); drop.classList.remove("is-over"); if (e.dataTransfer.files[0]) load(e.dataTransfer.files[0]); });
  for (const [name, title] of [["vimeo", "Vimeo"], ["app", A.i18n.lang === "it" ? "App inventata" : "Invented app"]]) $(`ex-${name}`).addEventListener("click", async () => {
    const S = example(A.CFG, name, title);
    take(A, S, parseCsv(await fetch(`./example_${name}.csv`).then((r) => r.text()), FIELDS), `example_${name}.csv`);
    A.replace(S, true);
    A.go("revenue");
  });
  $("by-hand").addEventListener("click", () => {
    A.replace({ ...fresh(A.CFG), service: A.S.example ? "" : A.S.service, hand: true });
    A.render();
    $("c-self_serve_subscribers").focus();
  });
}
// A plan worth thousands a year is normally sold by a person; the choice is on the page and can be changed.
function guessSale(A) { if (A.base().value.enterprise_arpu > 2000) setSells(A.S, A.CFG, "team"); }

const listed = ({ W, t }, periods) => periods.slice(0, 6).map(W.period).join(", ") + (periods.length > 6 ? ` ${t("more", { n: periods.length - 6 })}` : "");
const options = (list, value) => list.map(([v, label]) => `<option value="${v}" ${String(v) === String(value) ? "selected" : ""}>${label}</option>`).join("");

export function render(A) {
  const { S, t, esc, $, W } = A;
  $("file-name").textContent = S.file ? S.file.name : "";
  $("drop").classList.toggle("is-done", Boolean(S.file));
  $("example-note").hidden = !S.example;
  $("example-note").textContent = S.example ? t(S.example === "vimeo" ? "onVimeo" : "onApp") : "";
  if (!A.active()) { $("data-steps").innerHTML = ""; return; }
  let out = "", step = 2;
  const head = (title) => `<h2><span class="s-step">${step++}</span>${esc(title)}</h2>`;
  if (S.file) {
    const missing = FIELDS.filter((f) => f.required && !S.mapping[f.key]), edit = editColumns || missing.length;
    out += `<div class="s-card">${head(t("s2"))}${missing.length ? `<p class="s-sub">${esc(t("colMissing"))}</p>` : ""}${edit ? `<div class="s-map">${FIELDS.map((f) => `<div class="s-map-row${f.required && !S.mapping[f.key] ? " is-missing" : ""}"><label class="need" for="m-${f.key}">${esc(t(`f_${f.key}`))}${f.required ? "" : `<small>${esc(t("optional"))}</small>`}</label>
      <select class="s-select" id="m-${f.key}" data-map="${f.key}"><option value="">${esc(t("notInFile"))}</option>${S.file.headers.map((h) => `<option ${h === S.mapping[f.key] ? "selected" : ""}>${esc(h)}</option>`).join("")}</select></div>`).join("")}</div>`
      : `<span class="s-pill is-ok">${esc(t("colOk", { n: FIELDS.filter((f) => S.mapping[f.key]).length }))}</span> <button type="button" class="s-btn is-small" id="edit-columns">${esc(t("change"))}</button>`}</div>`;
    if (!missing.length) {
      const h = A.hist(), rowsOf = (r) => (r.length ? `<br><small>${esc(t("rowsAt", { r: r.slice(0, 8).join(", ") }))}${r.length > 8 ? ` ${esc(t("more", { n: r.length - 8 }))}` : ""}</small>` : "");
      out += `<div class="s-card" id="check">${head(t("s3"))}<p class="s-sub" role="status">${esc(A.stopped() ? t("readStop") : t("readOk", { r: W.n(h.rows.length), p: h.plans.length, n: h.periods.length, a: W.period(h.periods[0]), b: W.period(h.periods.at(-1)) }))}</p>
        ${h.months ? `<div class="row"><div class="s-field"><label for="per">${esc(t("perLen"))}</label><select id="per">${options([1, 3, 12].map((n) => [n, esc(t(`per${n}`))]), h.months)}</select></div></div>` : ""}
        ${h.issues.length ? `<ul class="checks" style="margin-top:16px">${h.issues.map((i) => `<li><span class="s-pill is-${i.level === "stop" ? "high" : "medium"}">${esc(t(i.level))}</span><p>${esc(t(`k_${i.code}`, { d: Array.isArray(i.detail) ? listed(A, i.detail) : i.detail }))}${rowsOf(i.rows)}</p></li>`).join("")}</ul>` : ""}</div>`;
    }
  }
  if (S.hand || (A.hist() && !A.stopped())) {
    const h = A.hist(), plans = h ? h.plans.filter((p) => h.rows.some((r) => r.plan === p && r.subscribers > 0)) : [];
    out += `<div class="s-card">${head(t("s4"))}<p class="s-sub">${esc(t("s4sub"))}</p><div class="s-fields">
      ${h ? `<div class="s-field"><label for="p-base">${esc(t("startPlan"))}</label><select id="p-base">${options(plans.map((p) => [esc(p), esc(p)]), esc(S.base_plan))}</select></div>
      <div class="s-field"><label for="p-target">${esc(t("higherPlan"))}</label><select id="p-target">${options([...plans.filter((p) => p !== S.base_plan).map((p) => [esc(p), esc(p)]), ["", esc(t("none"))]], esc(S.target_plan))}</select></div>` : ""}
      <div class="s-field"><label for="cur">${esc(t("currency"))}</label><select id="cur">${options(CURRENCIES.map((c) => [c, c]), S.currency)}</select></div></div>
      <div class="s-fields">${BASE.map((k) => `<div class="s-field"><label for="c-${k}">${esc(t(`b_${k}`))}</label>${A.field(`c-${k}`, k, round(A.base().value[k], k), `aria-describedby="s-${k}"`)}<small id="s-${k}"></small></div>`).join("")}</div>
      <h3 id="sells-t">${esc(t("sells"))}</h3><div class="sells" role="radiogroup" aria-labelledby="sells-t">${[["product", "sellsProduct"], ["team", "sellsTeam"]].map(([v, k]) => `<label><input type="radio" name="sells" id="sells-${v}" value="${v}" ${S.sells === v ? "checked" : ""}>${esc(t(k))}</label>`).join("")}</div><p class="note">${esc(t("sellsSub"))}</p></div>
      <p class="warn" id="need" role="status" hidden></p><div class="run"><button type="button" class="s-btn is-primary" id="go">${esc(t("go"))}</button></div>`;
  }
  $("data-steps").innerHTML = out;
  wire(A);
  if ($("go")) update(A);
}
const round = (v, k) => (v === null ? null : k === "self_serve_subscribers" ? Math.round(v) : Math.round(v * 100) / 100);

// The notes under the figures and the button, without touching the fields.
export function update(A) {
  const { S, t, esc, $, W } = A, b = A.base(), v = b.value;
  for (const k of BASE) {
    const own = S.typed[k] !== undefined, el = $(`s-${k}`);
    el.innerHTML = `${KIND_MONEY(k) ? `${esc(t("perYear", { c: S.currency }))}. ` : ""}${own ? esc(t(S.example === "vimeo" && v[k] === A.CFG.vimeo.base[k] ? "fromMemo" : "typed")) : b.file[k] ? esc(t("fromFile", { p: W.period(b.period) })) : ""}${own && b.file[k] ? ` <button type="button" class="s-btn is-link" data-back="${k}">${esc(t("backToFile"))}</button>` : ""}`;
  }
  document.querySelectorAll("[data-back]").forEach((x) => x.addEventListener("click", () => { delete S.typed[x.dataset.back]; A.update(); A.render(); $(`c-${x.dataset.back}`).focus(); }));
  const ok = A.ready(), note = !ok ? t("needBase") : v.enterprise_arpu <= v.self_serve_arpu ? t("dearer") : "";
  $("go").disabled = !ok;
  $("need").hidden = !note;
  $("need").textContent = note;
}
const KIND_MONEY = (k) => k !== "self_serve_subscribers";

function wire(A) {
  const { S, $ } = A, again = () => { const id = document.activeElement?.id; A.reread(); A.render(); if (id) $(id)?.focus(); };
  $("edit-columns")?.addEventListener("click", () => { editColumns = true; A.render(); });
  document.querySelectorAll("[data-map]").forEach((x) => x.addEventListener("change", () => { editColumns = true; S.mapping = { ...S.mapping, [x.dataset.map]: x.value }; rememberMapping("subscriptions", S.file.headers, S.mapping); again(); }));
  $("per")?.addEventListener("change", (e) => { S.months = +e.target.value; S.from = S.to = ""; again(); });
  $("p-base")?.addEventListener("change", (e) => { S.base_plan = e.target.value; if (S.target_plan === S.base_plan) S.target_plan = ""; delete S.typed.self_serve_subscribers; delete S.typed.self_serve_arpu; again(); });
  $("p-target")?.addEventListener("change", (e) => { S.target_plan = e.target.value; delete S.typed.enterprise_arpu; again(); });
  $("cur")?.addEventListener("change", (e) => { S.currency = e.target.value; again(); });
  document.querySelectorAll("[name=sells]").forEach((x) => x.addEventListener("change", () => { setSells(S, A.CFG, x.value); A.update(); }));
  for (const k of BASE) A.onField(`c-${k}`, k, (v) => { if (v === null) delete S.typed[k]; else S.typed[k] = v; A.update(); });
  $("go")?.addEventListener("click", () => A.go(A.rows() ? "revenue" : "bet"));
}
