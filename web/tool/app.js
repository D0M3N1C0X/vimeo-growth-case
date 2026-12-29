// The page: what the person entered, kept in one object, and the six sections that show it. The arithmetic is in engine.js
// (checked against src/service.py), the reading of files in history.js. Nothing here talks to a server.
import { createI18n } from "../design/i18n.js";
import { clearMappings, download } from "../design/table.js";
import { workfile, MIN_PASSWORD } from "../design/workfile.js";
import { base, cast, compute, fresh, history, KIND, clamp, result } from "./case.js";
import { bridge } from "./engine.js";
import { TEXT } from "./text.js";
import { words } from "./words.js";
import { esc } from "./charts.js";
import { before } from "./history.js";
import * as data from "./ws/data.js";
import * as revenue from "./ws/revenue.js";
import * as bet from "./ws/bet.js";
import * as test from "./ws/test.js";
import * as res from "./ws/result.js";
import * as documents from "./ws/documents.js";

const CFG = await fetch("./tool.json").then((r) => r.json());
const VIEWS = { data, revenue, bet, test, result: res, documents }, wf = workfile("upgrade-case");
const i18n = createI18n(TEXT, "en"), t = i18n.t, $ = (id) => document.getElementById(id);
const A = { CFG, i18n, t, $, esc, download, S: fresh(CFG), view: "data" };
A.W = words(i18n, () => A.S);

// ---- the case, computed once until something changes ----------------------------------------------------------------
let hist, start, memo;
A.hist = () => (hist === undefined ? (hist = history(A.S)) : hist);
A.base = () => (start ??= base(A.S, A.hist()));
A.stopped = () => Boolean(A.hist()?.issues.some((i) => i.level === "stop"));
A.active = () => Boolean(A.S.file || A.S.hand);
A.ready = () => A.active() && !A.stopped() && Object.values(A.base().value).every((v) => v > 0);
A.x = () => (memo ??= compute(A.S, A.base().value));
A.result = () => result(A.S, A.x());
A.rows = () => { const h = A.hist(), { from, to } = A.S; return h && from && to && from !== to ? bridge(h.rows, from, to) : null; };
// After a new file or new columns: who plays which part, and which two periods are compared.
A.reread = () => {
  hist = start = memo = undefined;
  const h = A.hist();
  cast(A.S, h);
  start = undefined;
  if (h?.rows.length) {
    if (!h.periods.includes(A.S.to)) A.S.to = h.periods.at(-1);
    if (!h.periods.includes(A.S.from)) A.S.from = before(h.periods, A.S.to, h.months);
  }
};

// ---- what the page shows ----------------------------------------------------------------------------------------------
let dirty = false, fileName = "";
A.fail = (text) => { const m = $("error"); m.textContent = text || ""; m.className = `s-msg is-error${text ? " is-shown" : ""}`; if (text) m.scrollIntoView({ block: "center" }); };
A.render = () => { VIEWS[A.view].render(A); chrome(); };
// A figure changed: the results are drawn again, the fields stay where they are, so the keyboard and a click in
// progress never lose their place.
A.update = () => { start = memo = undefined; dirty = true; VIEWS[A.view].update(A); chrome(); };
A.replace = (S, clean) => { A.S = S; A.reread(); dirty = !clean; fileName = ""; $("service").value = S.service; A.fail(""); };
function chrome() {
  const ok = A.ready(), S = A.S;
  document.querySelectorAll("#line button").forEach((b) => {
    b.disabled = b.dataset.v !== "data" && !ok;
    if (b.dataset.v === A.view) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
  });
  document.querySelectorAll("[data-view]").forEach((v) => { v.hidden = v.dataset.view !== A.view; });
  const use = $("use");
  use.hidden = !ok || !["bet", "test"].includes(A.view);
  if (!use.hidden) { const x = A.x(); use.innerHTML = `<span>${esc(t("useNpv", { n: x.bet.years }))}: <b>${esc(A.W.M(x.npv))}</b></span><span>${esc(t("useBe"))}: <b>${esc(A.W.bar(x))}</b></span>`; }
  $("save").disabled = $("clear").disabled = !A.active();
  $("save-state").textContent = !A.active() || S.example ? "" : dirty ? t("unsaved") : fileName ? t("saved") : "";
  document.title = S.service ? `${S.service} · ${t("docTitle")}` : t("docTitle");
}
A.go = (view, push = true) => {
  if (!VIEWS[view] || (view !== "data" && !A.ready())) view = "data";
  A.view = view;
  chrome();                       // shown first, so that the charts know how wide they are
  A.render();
  if (push) { window.history.pushState({ view }, "", `#${view}`); scrollTo({ top: 0 }); }
  document.querySelector(`#line [data-v="${view}"]`).scrollIntoView({ block: "nearest", inline: "center" });
};
document.querySelectorAll("#line button").forEach((b) => b.addEventListener("click", () => A.go(b.dataset.v)));
addEventListener("popstate", () => A.go(location.hash.slice(1) || "data", false));
$("service").addEventListener("input", (e) => { A.S.service = e.target.value.trim(); dirty = true; chrome(); });
// a minus sign never ends a line, away from its figure
A.keep = (s) => s.replace(/([−+])(?=\S)/g, "$1\u2060");
A.width = (id) => Math.max(260, $(id).clientWidth);

// ---- fields -----------------------------------------------------------------------------------------------------------
// A figure to type: shares are shown as percentages. The value goes to `set`, already inside its limits.
A.field = (id, k, v, extra = "") => {
  const pct = KIND[k] === "pct", shown = v === null || v === undefined ? "" : pct ? +(v * 100).toPrecision(10) : +(+v).toPrecision(10);
  return `<span class="unit"><input type="number" inputmode="decimal" step="any" min="0" id="${id}" value="${shown}" ${extra}><span>${pct ? "%" : KIND[k] === "money" ? esc(A.S.currency) : ""}</span></span>`;
};
A.onField = (id, k, set) => $(id)?.addEventListener("change", (e) => {
  const raw = e.target.value.trim();
  if (raw === "" || !Number.isFinite(+raw)) { set(null); return; }
  const v = clamp(k, KIND[k] === "pct" ? +raw / 100 : +raw);
  e.target.value = KIND[k] === "pct" ? +(v * 100).toPrecision(10) : v;
  set(v);
});

// a small label beside the pointer, for the charts
const tip = $("tip");
document.addEventListener("pointermove", (e) => {
  const at = e.target.closest?.("[data-tip]");
  tip.hidden = !at;
  if (!at) return;
  tip.textContent = at.dataset.tip;
  const r = tip.getBoundingClientRect();
  tip.style.left = `${Math.max(4, Math.min(innerWidth - r.width - 8, e.clientX + 14))}px`;
  tip.style.top = `${e.clientY + 20 + r.height > innerHeight ? e.clientY - r.height - 12 : e.clientY + 20}px`;
});

// ---- the working file --------------------------------------------------------------------------------------------------
const dialog = $("dialog");
let onPassword = null;
function ask(title, text, twice, action) {
  $("dialog-title").textContent = $("dialog-ok").textContent = title;
  $("dialog-text").textContent = text;
  $("twice").hidden = $("password-help").hidden = !twice;
  $("password").value = $("password-2").value = "";
  $("password").autocomplete = twice ? "new-password" : "current-password";
  $("dialog-error").className = "s-msg is-error";
  onPassword = action;
  dialog.showModal();
}
$("dialog-cancel").addEventListener("click", () => dialog.close());
$("dialog-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  $("dialog-ok").disabled = true;
  try { await onPassword($("password").value); dialog.close(); } catch (err) {
    $("dialog-error").textContent = { short: t("eShort"), different: t("eDifferent"), format: t("e_format"), version: t("e_version"), password: t("e_password") }[err.message] || err.message;
    $("dialog-error").className = "s-msg is-error is-shown";
  } finally { $("dialog-ok").disabled = false; }
});
$("save").addEventListener("click", () => ask(t("lSaveT"), t("lSaveP"), true, async (pw) => {
  if (pw.length < MIN_PASSWORD) throw new Error("short");
  if (pw !== $("password-2").value) throw new Error("different");
  fileName = `${i18n.lang === "it" ? "caso_upgrade" : "upgrade_case"}.upgrade`;
  download(await wf.lock({ state: A.S }, pw), fileName, "application/json");
  dirty = false;
  chrome();
}));
$("open").addEventListener("click", () => $("file-work").click());
$("file-work").addEventListener("change", async (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  if (!f) return;
  const text = await f.text();
  ask(t("lOpenT"), t("lOpenP"), false, async (pw) => {
    const { state } = await wf.unlock(text, pw);
    A.replace({ ...fresh(CFG), ...state }, true);
    fileName = f.name;
    A.go(A.ready() ? "bet" : "data");
  });
});
$("clear").addEventListener("click", () => {
  if (!confirm(t("clearAsk"))) return;
  clearMappings();
  A.replace(fresh(CFG), true);
  A.go("data");
});
addEventListener("beforeunload", (e) => { if (dirty && A.active() && !A.S.example) e.preventDefault(); });

// ---- start -------------------------------------------------------------------------------------------------------------
i18n.apply();
i18n.onChange(() => A.render());
let wide = innerWidth, timer;
addEventListener("resize", () => { if (innerWidth === wide) return; wide = innerWidth; clearTimeout(timer); timer = setTimeout(() => A.view !== "data" && VIEWS[A.view].update(A), 150); });
data.start(A);
A.go("data", false);
document.body.dataset.ready = "1";
if (location.protocol === "https:" && "serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
