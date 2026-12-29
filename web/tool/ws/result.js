// Section 5: the counts of the finished test and what the rule says about them.
import { interval } from "../charts.js";
const ROWS = ["accounts", "upgrades", "cancels"], GROUPS = ["control", "treatment"];
export function render(A) {
  const { S, t, esc, $ } = A, c = S.counts, cell = (g, i) => c?.[g]?.[i] ?? "";
  $("view-result").innerHTML = `<h1 class="view-title">${esc(t("resTitle"))}</h1><div class="s-card"><p class="s-sub">${esc(t("resSub"))}</p>${S.example ? `<p class="warn">${esc(t("resExample"))}</p>` : ""}
    <div class="s-table-wrap"><table class="s-table counts"><thead><tr><td class="l"></td>${GROUPS.map((g) => `<th>${esc(t(g))}</th>`).join("")}</tr></thead><tbody>${ROWS.map((r, i) => `<tr><td class="l">${esc(t(r))}${i === 2 ? `<small>${esc(t("cancelsOpt"))}</small>` : ""}</td>${GROUPS.map((g) => `<td><input type="number" inputmode="numeric" min="0" step="1" class="num" id="n-${g}-${i}" aria-label="${esc(`${t(r)}: ${t(g)}`)}" value="${esc(cell(g, i))}"></td>`).join("")}</tr>`).join("")}
    <tr><td class="l">${esc(t("lasted"))}</td><td colspan="2"><select id="n-days" class="s-select" style="width:auto" aria-label="${esc(t("lasted"))}">${[30, 60, 90, 180, 365].map((n) => `<option value="${n}" ${n === A.x().window ? "selected" : ""}>${esc(t("days", { n }))}</option>`).join("")}</select></td></tr></tbody></table></div></div><div id="n-out" aria-live="polite"></div>`;
  for (const g of GROUPS) ROWS.forEach((_, i) => $(`n-${g}-${i}`).addEventListener("change", (e) => {
    S.counts ??= { control: [null, null, null], treatment: [null, null, null] };
    const v = e.target.value.trim(), n = Math.round(+v);
    S.counts[g][i] = v === "" || !(n >= 0) ? null : n;
    A.update();
  }));
  $("n-days").addEventListener("change", (e) => { S.window = +e.target.value; A.update(); });
  update(A);
}
export function update(A) {
  const { S, t, esc, $, W } = A, x = A.x(), r = A.result();
  if (!r || r.wrong) { $("n-out").innerHTML = `<p class="warn">${esc(t(r ? "resMore" : "resNeed"))}</p>`; return; }
  const none = r.decision === "none", kpi = (k, v, s) => `<div class="s-kpi"><div class="k">${esc(k)}</div><div class="v">${esc(v)}</div><small>${esc(s)}</small></div>`, pts = (v) => t("points", { x: `${v > 0 ? "+" : ""}${W.n(v * 100, 2)}` });
  $("n-out").innerHTML = `<div class="s-card verdict is-${r.decision}"><h2>${esc(t(`d_${r.decision}`))}</h2><p>${esc(t(`e_${r.decision}`))}</p>${r.few && !none ? `<p class="note">${esc(t("few"))}</p>` : ""}${r.guarded || none ? "" : `<p class="note">${esc(t("unguarded"))}</p>`}</div>${none || r.decision === "broken" ? "" : `
    <div class="s-kpis">${kpi(t("rUp"), W.up(r.uplift), t("rUpSub", { a: W.up(r.uplift_low), b: W.up(r.uplift_high) }))}${kpi(t("rNpv"), W.M(r.npv), t("rNpvSub", { a: W.M(r.npv_low), b: W.M(r.npv_high) }))}${kpi(t("rP"), W.p(r.p_one_sided), t("rPSub"))}${r.guarded ? kpi(t("rCan"), pts(r.guardrail_difference), t("rCanSub", { u: pts(r.guardrail_upper), m: pts(r.guardrail_margin) })) : ""}</div>
    <div class="s-card"><h2>${esc(t("whT"))}</h2><div id="n-chart"></div><p>${esc(t("rOrganic", { x: W.pct(r.organic_90, 2), y: W.pct(x.test.baseline_upgrade_rate, 2) }))}</p><div class="s-actions"><button type="button" class="s-btn" id="n-apply">${esc(t("apply"))}</button><span role="status" id="n-done"></span></div></div>`}`;
  if ($("n-chart")) $("n-chart").innerHTML = interval({ W: A.width("n-chart"), low: r.uplift_low, mid: r.uplift, high: r.uplift_high, bar: x.be.state === "at" ? x.be.uplift : null, pct: W.up, words: { title: t("whT"), bar: t("whBar", { b: W.bar(x) }), none: t("whNone") } });
  $("n-apply")?.addEventListener("click", () => {
    const u = Math.max(0, r.uplift);
    S.bet.uplift = u;
    S.ranges.uplift = [Math.max(0, r.uplift_low), Math.max(u, r.uplift_high)];
    S.test.baseline_upgrade_rate = r.organic_90;
    S.window = r.window;
    S.measured.uplift = S.measured.baseline_upgrade_rate = true;
    A.update();
    $("n-done").textContent = t("applied");
    $("n-apply").focus();
  });
}
