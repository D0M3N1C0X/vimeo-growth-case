// Section 4: how many subscribers and how many days a test needs, and how often its rule is right.
import { outcomes } from "../engine.js";
import { rate90 } from "../history.js";

const SET = ["baseline_upgrade_rate", "guardrail_churn", "guardrail_margin", "alpha", "power"], HINT = { baseline_upgrade_rate: ["upgraded", "hint90"], guardrail_churn: ["cancelled", "hintChurn"] };
export function render(A) {
  const { S, t, esc, $, W } = A, h = A.hist();
  const hint = (k) => { const r = HINT[k] && h && S.base_plan ? rate90(h, S.base_plan, HINT[k][0]) : null; return r === null ? "" : `<br>${esc(t(HINT[k][1], { x: W.pct(r, 1) }))} <button type="button" class="s-btn is-link" data-use="${k}" data-v="${r}">${esc(t("use"))}</button>`; };
  $("view-test").innerHTML = `<h1 class="view-title">${esc(t("testTitle"))}</h1><div class="s-card"><p class="say" id="t-say" role="status"></p><p class="s-sub" id="t-sub" style="margin-top:10px"></p></div>
    <div class="s-card" id="t-sizes"><h2>${esc(t("dT"))}</h2><div class="s-table-wrap" tabindex="0" role="region" aria-label="${esc(t("dT"))}" id="t-table"></div></div>
    <div class="s-card" id="t-odds"><h2>${esc(t("oT"))}</h2><p class="s-sub" id="t-osub"></p><div class="s-table-wrap" tabindex="0" role="region" aria-label="${esc(t("oT"))}" id="t-rule"></div></div>
    <div class="s-card"><h2>${esc(t("setT"))}</h2><div class="s-fields">${SET.map((k) => `<div class="s-field"><label for="t-${k}">${esc(t(`t_${k}`))}</label>${A.field(`t-${k}`, k, S.test[k], `aria-describedby="th-${k}"`)}<small id="th-${k}">${esc(t(`th_${k}`))}${hint(k)}</small></div>`).join("")}
      <div class="s-field"><label for="t-sided">${esc(t("t_one_sided"))}</label><select id="t-sided"><option value="1" ${S.test.one_sided ? "selected" : ""}>${esc(t("one"))}</option><option value="" ${S.test.one_sided ? "" : "selected"}>${esc(t("two"))}</option></select></div></div></div>`;
  for (const k of SET) A.onField(`t-${k}`, k, (v) => { if (v !== null) { S.test[k] = v; S.measured[k] = true; } A.update(); });
  $("t-sided").addEventListener("change", (e) => { S.test.one_sided = Boolean(e.target.value); A.update(); });
  document.querySelectorAll("[data-use]").forEach((b) => b.addEventListener("click", () => { S.test[b.dataset.use] = +b.dataset.v; S.measured[b.dataset.use] = true; A.update(); $(`t-${b.dataset.use}`).value = +(b.dataset.v * 100).toFixed(2); }));
  update(A);
}
export function update(A) {
  const { S, t, esc, $, W } = A, x = A.x(), be = x.be.uplift, at = x.be.state === "at";
  $("t-say").textContent = W.test(x);
  $("t-sub").textContent = at ? t("testSub", { b: W.bar(x) }) : "";
  $("t-sizes").hidden = x.be.state === "never";
  $("t-odds").hidden = !at;
  $("t-table").innerHTML = `<table class="s-table"><thead><tr><th class="l">${esc(t("dDays"))}</th>${at ? `<th>${esc(t("dNeed"))}</th>` : ""}<th>${esc(t("dHave"))}</th>${at ? `<th>${esc(t("dOk"))}</th>` : ""}<th>${esc(t("dSee"))}</th><td></td></tr></thead><tbody>${x.designs.map((d) => `<tr><td class="l"><b>${esc(t("days", { n: d.window }))}</b></td>${at ? `<td>${d.needed === null ? "–" : esc(W.n(d.needed))}</td>` : ""}<td>${esc(W.n(d.available))}</td>
    ${at ? `<td><span class="s-pill ${d.feasible ? "is-ok" : "is-high"}">${esc(t(d.feasible ? "yes" : "no"))}</span></td>` : ""}<td>${d.smallest === null ? "–" : esc(W.up(d.smallest))}</td><td>${d.window === x.window ? `<b>${esc(t("chosen"))}</b>` : `<button type="button" class="s-btn is-small" data-w="${d.window}" aria-label="${esc(`${t("choose")}: ${t("days", { n: d.window })}`)}">${esc(t("choose"))}</button>`}</td></tr>`).join("")}</tbody></table>`;
  document.querySelectorAll("[data-w]").forEach((b) => b.addEventListener("click", () => { S.window = +b.dataset.w; A.update(); $("t-table").focus({ preventScroll: true }); }));
  if (!at) return;
  $("t-osub").textContent = t("oSub", { w: x.window });
  const real = new Map([[0, "oZero"], [be / 2, "oHalf"], [be, "oBar"], [S.ranges.uplift[1], "oHigh"], [x.bet.uplift, "oPlan"]]), cols = ["scale", "iterate", "stop", "hold"];
  $("t-rule").innerHTML = `<table class="s-table rule"><thead><tr><th class="l">${esc(t("oReal"))}</th>${cols.map((k) => `<th>${esc(t(`o_${k}`))}</th>`).join("")}</tr></thead><tbody>${[...real].sort((a, b) => a[0] - b[0]).map(([u, k]) => {
    const o = outcomes(u, be, x.m.eligible, x.window, x.test);
    return `<tr><td class="l"><b>${esc(W.up(u))}</b> <span class="s-why">${esc(t(k))}</span></td>${cols.map((c) => `<td style="--p:${o[c].toFixed(3)}">${esc(W.pct(o[c], 0))}</td>`).join("")}</tr>`;
  }).join("")}</tbody></table>`;
}
