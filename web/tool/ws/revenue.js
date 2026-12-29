// Section 2: volume and price, plan by plan, and three levers on one scale.
import { bars, trend } from "../charts.js";

export function render(A) {
  const { S, t, esc, $, W } = A, h = A.hist(), many = h?.periods.length > 1;
  const pick = (id, v) => `<select id="${id}">${h.periods.map((p) => `<option value="${p}" ${p === v ? "selected" : ""}>${esc(W.period(p))}</option>`).join("")}</select>`;
  $("view-revenue").innerHTML = `<h1 class="view-title">${esc(t("revTitle"))}</h1>
    ${many ? `<div class="s-card"><div class="row"><div class="s-field"><label for="r-from">${esc(t("from"))}</label>${pick("r-from", S.from)}</div><div class="s-field"><label for="r-to">${esc(t("to"))}</label>${pick("r-to", S.to)}</div></div><p class="say" id="r-say" role="status" style="margin-top:18px"></p><p class="s-sub" id="r-read"></p></div>
    <div class="s-card"><h2>${esc(t("bridgeT"))}</h2><p class="s-sub">${esc(t("bridgeSub"))}</p><div class="legend" id="r-legend"></div><div id="r-bars"></div><div class="s-table-wrap" tabindex="0" role="region" aria-label="${esc(t("bridgeT"))}" id="r-table"></div></div>
    <div class="s-card"><h2>${esc(t("trendT"))}</h2><div class="plans" id="r-trends"></div></div>` : `<p class="warn" style="margin-bottom:20px">${esc(t("revNone"))}</p>`}
    <div class="s-card"><h2>${esc(t("levT"))}</h2><p class="s-sub">${esc(t("levSub", { plan: W.plan("base") }))}</p><div class="lev">
      <div><h3>${esc(t("lvPrice"))}</h3><div class="v" id="v-price"></div>${["price_rise", "price_loss"].map((k) => lever(A, k)).join("")}<p id="n-price"></p></div>
      <div><h3>${esc(t("lvKeep"))}</h3><div class="v" id="v-keep"></div>${lever(A, "points_kept")}<p id="n-keep"></p></div>
      <div><h3>${esc(t("lvUp"))}</h3><div class="v" id="v-upgrade"></div><p id="n-upgrade"></p><button type="button" class="s-btn is-link" id="to-bet" style="padding-left:0">${esc(t("lvBet"))}</button></div></div></div>`;
  for (const k of ["price_rise", "price_loss", "points_kept"]) A.onField(`l-${k}`, k, (v) => { if (v !== null) S.lever[k] = v; A.update(); });
  $("to-bet").addEventListener("click", () => A.go("bet"));
  $("r-from")?.addEventListener("change", (e) => { S.from = e.target.value; A.update(); });
  $("r-to")?.addEventListener("change", (e) => { S.to = e.target.value; A.update(); });
  update(A);
}
const lever = (A, k) => `<div class="s-field"><label for="l-${k}">${A.esc(A.t(k))}</label>${A.field(`l-${k}`, k, A.S.lever[k])}</div>`;

export function update(A) {
  const { S, t, esc, $, W } = A, x = A.x(), l = x.levers, h = A.hist();
  for (const k of ["price", "keep", "upgrade"]) $(`v-${k}`).textContent = W.signed(l[k]);
  $("n-price").textContent = t("lvPriceSay", { x: W.pct(l.price_loss_limit, 1) });
  $("n-keep").textContent = t("lvKeepSay", { n: W.n(S.lever.points_kept * 100, S.lever.points_kept * 100 % 1 ? 1 : 0) });
  $("n-upgrade").textContent = t("lvUpSay", { n: W.n(x.m.upgrades) });
  if (!$("r-say")) return;
  const rows = A.rows();
  $("r-say").textContent = rows ? A.keep(W.moved(rows, S.from, S.to)) : "";
  if (!rows) { for (const id of ["r-read", "r-legend", "r-bars", "r-table"]) $(id).innerHTML = ""; } else {
    const b = rows.find((r) => r.plan === S.base_plan);
    $("r-read").textContent = !b ? "" : b.volume < 0 && b.price > 0 ? t("revVolume", { plan: b.plan }) : b.volume > 0 && b.price < 0 ? t("revPrice", { plan: b.plan }) : "";
    const kinds = [["volume", "s1"], ["price", "s2"], ["unsplit", "rest"]].filter(([k]) => k !== "unsplit" || rows.some((r) => r.unsplit));
    $("r-legend").innerHTML = kinds.map(([k, c]) => `<span><i style="background:var(--${c})"></i>${esc(t(k))}</span>`).join("");
    $("r-bars").innerHTML = bars({ W: A.width("r-bars"), title: t("bridgeT"), rows: rows.map((r) => ({ label: r.plan, parts: kinds.filter(([k]) => (r.unsplit ? k === "unsplit" : k !== "unsplit")).map(([k, fill]) => ({ v: r[k], fill, text: W.signed(r[k]), tip: `${r.plan}\n${t(k)}: ${W.signed(r[k])}` })) })) });
    const sum = (k) => rows.reduce((s, r) => s + r[k], 0), line = (r, c = "") => `<tr${c}><td class="l">${esc(r.plan)}</td><td>${esc(W.M(r.from))}</td><td>${esc(W.M(r.to))}</td>${kinds.map(([k]) => `<td>${esc(W.signed(r[k]))}</td>`).join("")}<td>${esc(W.signed(r.change))}</td></tr>`;
    $("r-table").innerHTML = `<table class="s-table"><thead><tr><th class="l">${esc(t("planCol"))}</th><th>${esc(W.period(S.from))}</th><th>${esc(W.period(S.to))}</th>${kinds.map(([k]) => `<th>${esc(t(k))}</th>`).join("")}<th>${esc(t("changeCol"))}</th></tr></thead><tbody>${rows.map((r) => line(r)).join("")}${line({ plan: t("total"), ...Object.fromEntries(["from", "to", "volume", "price", "unsplit", "change"].map((k) => [k, sum(k)])) }, ' class="tot"')}</tbody></table>`;
  }
  const plans = h.plans.filter((p) => h.rows.some((r) => r.plan === p && r.subscribers > 0)), labels = h.periods.map(W.period), box = $("r-trends");
  box.innerHTML = plans.map((p, i) => `<div><h3>${esc(p)}</h3><h4>${esc(t("trendSubs"))}</h4><div id="ts-${i}"></div><h4>${esc(t("trendArpu"))}</h4><div id="ta-${i}"></div></div>`).join("");
  plans.forEach((p, i) => {
    const at = (period) => h.rows.find((r) => r.plan === p && r.period === period), W0 = A.width(`ts-${i}`);
    $(`ts-${i}`).innerHTML = trend({ W: W0, labels, fmt: (v) => W.n(v), title: `${p}: ${t("trendSubs")}`, values: h.periods.map((q) => at(q)?.subscribers ?? null) });
    $(`ta-${i}`).innerHTML = trend({ W: W0, labels, fmt: W.arpu, title: `${p}: ${t("trendArpu")}`, values: h.periods.map((q) => { const r = at(q); return r?.subscribers > 0 ? r.revenue / r.subscribers * 12 / h.months : null; }) });
  });
}
