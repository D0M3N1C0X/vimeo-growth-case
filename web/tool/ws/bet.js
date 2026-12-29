// Section 3: what the programme is worth, what it depends on, and the assumptions to replace with real figures.
import { bars, valueLine } from "../charts.js";
import { assumptions, clamp, estimates, setValue } from "../case.js";
import { yearly } from "../report.js";

export function render(A) {
  const { S, t, esc, $ } = A, list = assumptions(S);
  $("view-bet").innerHTML = `<h1 class="view-title">${esc(t("betTitle"))}</h1><div class="s-kpis" id="b-kpis"></div>
    <div class="s-card"><p class="say" id="b-say" role="status"></p><p class="warn no-print" id="b-est"></p></div>
    <div class="split"><div class="s-card"><h2>${esc(t("lineT"))}</h2><p class="s-sub">${esc(t("lineSub"))}</p><div id="b-line"></div></div>
    <div class="s-card"><h2>${esc(t("tornT"))}</h2><p class="s-sub">${esc(t("tornSub"))}</p><div class="legend"><span><i style="background:var(--s1)"></i>${esc(t("atLow"))}</span><span><i style="background:var(--s2)"></i>${esc(t("atHigh"))}</span></div><div id="b-torn"></div><p id="b-joint"></p></div></div>
    <div class="s-card" id="assume"><h2>${esc(t("asT"))}</h2><p class="s-sub">${esc(t("asSub"))}</p><div class="s-table-wrap"><table class="s-table as cards"><tbody><tr><th class="l">${esc(t("asName"))}</th><th>${esc(t("asValue"))}</th><th>${esc(t("asLow"))}</th><th>${esc(t("asHigh"))}</th><th>${esc(t("asOurs"))}</th></tr>
      ${list.map((k) => `<tr><td class="l"><label for="a-${k}"><b>${esc(t(`a_${k}`))}</b></label><small id="h-${k}">${esc(t(`h_${k}`))}</small></td><td data-l="${esc(t("asValue"))}">${A.field(`a-${k}`, k, S.bet[k], `aria-describedby="h-${k}"`)}</td>
        ${[0, 1].map((i) => `<td data-l="${esc(t(i ? "asHigh" : "asLow"))}">${S.ranges[k] ? A.field(`${i ? "z" : "y"}-${k}`, k, S.ranges[k][i], `aria-label="${esc(`${t(`a_${k}`)}: ${t(i ? "asHigh" : "asLow")}`)}"`) : ""}</td>`).join("")}
        <td data-l="${esc(t("asOurs"))}"><input type="checkbox" id="o-${k}" aria-label="${esc(`${t(`a_${k}`)}: ${t("asOurs")}`)}" ${S.measured[k] ? "checked" : ""}></td></tr>`).join("")}</tbody></table></div><p class="warn" id="b-warn" role="status" hidden></p></div>
    <div class="s-card"><h2>${esc(t("yearsT"))}</h2><div class="s-table-wrap" tabindex="0" role="region" aria-label="${esc(t("yearsT"))}" id="b-years"></div></div>`;
  for (const k of list) {
    A.onField(`a-${k}`, k, (v) => { if (v === null) { $(`a-${k}`).value = shown(k, S.bet[k]); return; } setValue(S, k, v); ends(A, k); A.update(); });
    [0, 1].forEach((i) => A.onField(`${i ? "z" : "y"}-${k}`, k, (v) => {
      if (v !== null) S.ranges[k][i] = i ? Math.max(S.bet[k], clamp(k, v)) : Math.min(S.bet[k], clamp(k, v));
      ends(A, k);
      A.update();
    }));
    $(`o-${k}`).addEventListener("change", (e) => { S.measured[k] = e.target.checked; A.update(); });
  }
  update(A);
}
const PCT = (k) => !["upgrades_per_ae", "ae_cost", "outreach_cost", "build_cost", "years"].includes(k), shown = (k, v) => +(PCT(k) ? v * 100 : v).toPrecision(10);
function ends(A, k) { if (A.S.ranges[k]) ["y", "z"].forEach((p, i) => { A.$(`${p}-${k}`).value = shown(k, A.S.ranges[k][i]); }); }

export const kpis = (A, x) => {
  const { t, W } = A, paid = x.m.payback_year;
  return [[t("kNpv", { n: x.bet.years }), W.M(x.npv), t("kNpvSub", { r: W.share(x.bet.discount_rate) }), x.npv >= 0 ? "is-good" : "is-bad"], [t("kBe"), W.bar(x), t("kBeSub"), ""],
    [t("kUp"), W.n(x.m.upgrades), t("kUpSub", { e: W.n(x.m.eligible) }), ""], [t("kPay"), paid ? t("yearN", { n: paid }) : t("notWithin", { n: x.bet.years }), t("kPaySub", { x: W.M(-x.deepest) }), ""]];
};
export function update(A) {
  const { S, t, esc, $, W } = A, x = A.x(), left = estimates(S), all = assumptions(S).length;
  $("b-kpis").innerHTML = kpis(A, x).map(([k, v, s, c]) => `<div class="s-kpi ${c}"><div class="k">${esc(k)}</div><div class="v">${esc(v)}</div><small>${esc(s)}</small></div>`).join("");
  $("b-say").textContent = A.keep(W.answer(x));
  $("b-est").hidden = !left || S.example;
  $("b-est").innerHTML = `${esc(t("estimates", { n: left, m: all }))} <button type="button" class="s-btn is-link" id="b-to">${esc(t("goAssume"))}</button>`;
  $("b-to").addEventListener("click", () => $("assume").scrollIntoView({ block: "start", behavior: "smooth" }));
  const be = x.be.state === "at" ? x.be.uplift : null, top = Math.min(1, Math.max(S.ranges.uplift[1], x.bet.uplift * 1.3, be !== null && be < x.bet.uplift * 8 ? be * 1.3 : 0, 0.001));
  $("b-line").innerHTML = valueLine({ W: A.width("b-line"), at: x.at, bar: be, plan: x.bet.uplift, maxU: top, money: W.M, pct: (u) => W.share(u), words: { title: t("lineT"), bar: t("beLab", { b: W.bar(x) }), plan: t("planLab"), x: t("kUp") } });
  $("b-torn").innerHTML = bars({ W: A.width("b-torn"), title: t("tornT"), from: x.npv, fmt: W.M, rows: x.sens.map((s) => ({ label: t(`a_${s.driver}`), parts: [["npv_low", 0, "s1", "atLow"], ["npv_high", 1, "s2", "atHigh"]].map(([k, i, fill, w]) => ({ v: s[k], fill, text: W.M(s[k]), tip: `${t(`a_${s.driver}`)}\n${t(w)} (${W.value(s.driver, S.ranges[s.driver][i])}): ${W.M(s[k])}` })) })) });
  $("b-joint").textContent = A.keep(W.joint(x));
  const organic = x.test.baseline_upgrade_rate * 365 / 90;
  $("b-warn").hidden = x.bet.uplift + organic <= 0.2;
  $("b-warn").textContent = t("wPool");
  const y = yearly(x, S, W);
  $("b-years").innerHTML = `<table class="s-table"><thead><tr>${y[0].map((c, i) => `<th${i ? "" : ' class="l"'}>${esc(c || S.currency)}</th>`).join("")}</tr></thead><tbody>${y.slice(1).map((r, j) => `<tr${j === y.length - 3 ? ' class="tot"' : ""}>${r.map((c, i) => `<td${i ? "" : ' class="l"'}>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}
