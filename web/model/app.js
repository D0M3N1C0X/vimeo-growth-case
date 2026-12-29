// The interactive model: sliders for the assumptions, web/model/model.js for the arithmetic (checked against Python in CI).
import { createI18n } from "../design/i18n.js";
import { model, breakeven, designs } from "./model.js";

const T = {
  en: {
    brand: "Vimeo growth case", eyebrow: "Interactive model · from Vimeo's Q3 2025 10-Q",
    title: "Move the assumptions, watch the decision",
    lead: "The business case for routing Self-Serve teams that look like Enterprise buyers to sales. Every slider is an assumption; the <a href=\"../\">memo</a> explains each one. Your own service? <a href=\"../tool/\">Use the tool</a>.",
    copy: "Copy link to this scenario", reset: "Reset to the memo", linkCopied: "Link copied.", linkManual: "Copy the address bar to share this scenario.",
    g_bet: "The bet", g_costs: "Costs", g_test: "The test",
    eligible_share: "Eligible share of Self-Serve", h_eligible_share: "Accounts with team-level signals",
    uplift: "Real uplift", h_uplift: "Extra upgrades per account per year: what the test measures",
    planned_uplift: "Team hired for", h_planned_uplift: "Sales capacity is set before the real uplift is known",
    entry_acv_share: "First-year contract", h_entry_acv_share: "Share of average Enterprise ARPU",
    retention: "Revenue retention after year 1", gross_margin: "Gross margin",
    outreach_cost: "Outreach per eligible account", h_outreach_cost: "Per year",
    upgrades_per_ae: "Upgrades per account executive", h_upgrades_per_ae: "Per year",
    baseline_upgrade_rate: "Organic upgrades in 90 days", h_baseline_upgrade_rate: "Sets the test's sample size",
    kNpv: "Net present value, 3 years", kBe: "Break-even uplift", kPayback: "Payback", kAes: "Account executives",
    none: "none", yearN: "year {n}", after3: "after year 3",
    good: "At {u} the bet is worth {v}: {n} upgrades a year from {e} eligible accounts.",
    bad: "At {u} the bet loses {v}. It needs at least {b} upgrades a year.",
    chartTitle: "Value against the real uplift", chartAria: "Net present value against the real uplift", breakeven: "break-even {b}", current: "Current scenario: {v}",
    chartNote: "The team is hired for the planned uplift, so value is a straight line in the real one. Where it crosses zero is the bar the test has to clear.",
    testsTitle: "Can a test see the break-even?",
    testsNote: "Accounts needed to detect the break-even uplift at 80% power and 5% significance. Doubling eligibility assumes the extra accounts halve the uplift per account.",
    dDesign: "Design", dNeeded: "Needed", dAvailable: "Available", dFeasible: "Feasible", yes: "Yes", no: "No",
    d0: "90 days, two-sided", d1: "90 days, one-sided", d2: "180 days, one-sided", d3: "90 days, one-sided, eligibility doubled",
    yearsTitle: "Three years", usd: "US$", yearCol: "Year {n}",
    r_net_revenue: "Net new revenue", r_gross_profit: "Gross profit", r_sales_cost: "Account executives", r_outreach_cost: "Outreach", r_build_cost: "Build", r_contribution: "Contribution",
    foot: "Same formulas as the Python model and the Excel workbook; this page's JavaScript is checked against Python on 1,200 values in CI. Public SEC data and labelled assumptions; not affiliated with Vimeo or Bending Spoons. <a href=\"https://github.com/D0M3N1C0X/vimeo-growth-case\">Source</a>.",
  },
  it: {
    brand: "Caso di crescita Vimeo", eyebrow: "Modello interattivo · dal 10-Q di Vimeo del terzo trimestre 2025",
    title: "Muovi le ipotesi, guarda la decisione",
    lead: "Il business case per passare alle vendite i team Self-Serve che somigliano a clienti Enterprise. Ogni cursore è un'ipotesi; il <a href=\"../\">memo</a> (in inglese) le spiega una per una. Hai un servizio tuo? <a href=\"../tool/\">Usa lo strumento</a>.",
    copy: "Copia il link a questo scenario", reset: "Torna al memo", linkCopied: "Link copiato.", linkManual: "Copia l'indirizzo della pagina per condividere lo scenario.",
    g_bet: "La scommessa", g_costs: "Costi", g_test: "Il test",
    eligible_share: "Quota idonea di Self-Serve", h_eligible_share: "Account con segnali da team",
    uplift: "Aumento reale", h_uplift: "Upgrade in più per account all'anno: quello che il test misura",
    planned_uplift: "Team dimensionato per", h_planned_uplift: "La capacità commerciale si fissa prima di conoscere l'aumento reale",
    entry_acv_share: "Contratto del primo anno", h_entry_acv_share: "Quota dell'ARPU medio Enterprise",
    retention: "Ricavi trattenuti dopo il primo anno", gross_margin: "Margine lordo",
    outreach_cost: "Contatto per account idoneo", h_outreach_cost: "All'anno",
    upgrades_per_ae: "Upgrade per account executive", h_upgrades_per_ae: "All'anno",
    baseline_upgrade_rate: "Upgrade spontanei in 90 giorni", h_baseline_upgrade_rate: "Determina la dimensione del campione del test",
    kNpv: "Valore attuale netto, 3 anni", kBe: "Aumento di pareggio", kPayback: "Rientro", kAes: "Account executive",
    none: "nessuno", yearN: "anno {n}", after3: "dopo il terzo anno",
    good: "Con {u} la scommessa vale {v}: {n} upgrade all'anno da {e} account idonei.",
    bad: "Con {u} la scommessa perde {v}. Servono almeno {b} upgrade all'anno.",
    chartTitle: "Valore rispetto all'aumento reale", chartAria: "Valore attuale netto rispetto all'aumento reale", breakeven: "pareggio {b}", current: "Scenario attuale: {v}",
    chartNote: "Il team è dimensionato sull'aumento previsto, quindi il valore è una retta nell'aumento reale. Dove incrocia lo zero c'è l'asticella che il test deve superare.",
    testsTitle: "Un test può vedere il pareggio?",
    testsNote: "Account necessari per rilevare l'aumento di pareggio con potenza 80% e significatività 5%. Raddoppiare l'idoneità presuppone che gli account in più dimezzino l'aumento per account.",
    dDesign: "Disegno", dNeeded: "Necessari", dAvailable: "Disponibili", dFeasible: "Fattibile", yes: "Sì", no: "No",
    d0: "90 giorni, bilaterale", d1: "90 giorni, unilaterale", d2: "180 giorni, unilaterale", d3: "90 giorni, unilaterale, idoneità raddoppiata",
    yearsTitle: "Tre anni", usd: "US$", yearCol: "Anno {n}",
    r_net_revenue: "Nuovi ricavi netti", r_gross_profit: "Utile lordo", r_sales_cost: "Account executive", r_outreach_cost: "Contatto", r_build_cost: "Sviluppo", r_contribution: "Contributo",
    foot: "Stesse formule del modello Python e del file Excel; il JavaScript di questa pagina è verificato contro il Python su 1.200 valori in CI. Dati pubblici SEC e ipotesi dichiarate; nessun legame con Vimeo o Bending Spoons. <a href=\"https://github.com/D0M3N1C0X/vimeo-growth-case\">Codice</a>.",
  },
};
const i18n = createI18n(T, "en");
const t = (k, v) => i18n.t(k, v);
const $ = (id) => document.getElementById(id);

const inputs = await (await fetch("./inputs.json")).json();
const base = inputs.base;
const KIND = { eligible_share: "pct1", uplift: "pct2", planned_uplift: "pct2", entry_acv_share: "pct0", retention: "pct0",
  gross_margin: "pct0", outreach_cost: "usd", upgrades_per_ae: "int", baseline_upgrade_rate: "pct2" };
const GROUPS = [["g_bet", ["eligible_share", "uplift", "planned_uplift", "entry_acv_share", "retention", "gross_margin"]],
  ["g_costs", ["outreach_cost", "upgrades_per_ae"]], ["g_test", ["baseline_upgrade_rate"]]];
const pct = (v, d) => i18n.percent(v, d);
const fmt = { pct0: (v) => pct(v, 0), pct1: (v) => pct(v, 1), pct2: (v) => pct(v, 2), usd: (v) => (i18n.lang === "it" ? `${Math.round(v)} $` : `$${Math.round(v)}`), int: (v) => i18n.number(v) };
const money = (v) => {
  const n = i18n.number(Math.abs(v) / 1e6, 2);
  return `${v < 0 ? "−" : ""}${i18n.lang === "it" ? `${n} M$` : `$${n}M`}`;
};
const num = (v) => i18n.number(Math.round(v));
const defaults = { ...inputs.bet, baseline_upgrade_rate: inputs.test.baseline_upgrade_rate };
let state = { ...defaults };

function readHash() {
  try {
    for (const [k, v] of new URLSearchParams(location.hash.slice(1))) if (k in KIND && v !== "" && !isNaN(+v)) state[k] = +v;
  } catch { /* a malformed link keeps the memo's values */ }
}

function buildControls() {
  $("sliders").innerHTML = GROUPS.map(([g, keys]) => `<fieldset><legend>${t(g)}</legend>${keys.map((k) => {
    const [lo, hi, step] = inputs.sliders[k] || inputs.test_sliders[k];
    const hint = T[i18n.lang][`h_${k}`];
    return `<div class="ctl"><label for="${k}"><span>${t(k)}</span><output id="${k}-out" for="${k}"></output></label>
      <input type="range" id="${k}" min="${lo}" max="${hi}" step="${step}" value="${state[k]}"${hint ? ` aria-describedby="${k}-hint"` : ""}>
      ${hint ? `<div class="hint" id="${k}-hint">${hint}</div>` : ""}</div>`;
  }).join("")}</fieldset>`).join("");
  for (const k of Object.keys(KIND)) $(k).addEventListener("input", (e) => { state[k] = +e.target.value; render(); });
}

function chart(bet, width) {
  // drawn at the container's real width, so labels keep their size on a phone
  const W = Math.max(300, Math.min(760, width)), H = 260, x0 = 68, x1 = W - 26, y0 = H - 34, y1 = 14, maxU = 0.03;
  const pts = Array.from({ length: 31 }, (_, i) => { const u = i / 30 * maxU; return [u, model({ ...bet, uplift: u }, base).npv]; });
  const cur = model(bet, base).npv;
  const vals = pts.map((p) => p[1]).concat([cur]);
  let lo = Math.min(0, ...vals), hi = Math.max(0, ...vals);
  const pad = (hi - lo) * 0.08; lo -= pad; hi += pad;
  const X = (u) => x0 + u / maxU * (x1 - x0), Y = (v) => y0 - (v - lo) / (hi - lo) * (y0 - y1);
  const be = breakeven(bet, base);
  const step = Math.pow(10, Math.floor(Math.log10((hi - lo) / 4)));
  const tstep = [1, 2, 5, 10].map((m) => m * step).find((s) => (hi - lo) / s <= 6);
  const ticks = [];
  for (let v = Math.ceil(lo / tstep) * tstep; v <= hi; v += tstep) ticks.push(v);
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="max-width:100%;height:auto" role="img" aria-label="${t("chartAria")}">
    ${ticks.map((v) => `<line x1="${x0}" x2="${x1}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line-soft)"/>
      <text x="${x0 - 8}" y="${Y(v) + 4}" text-anchor="end">${money(v)}</text>`).join("")}
    ${(W < 480 ? [0, 0.01, 0.02, 0.03] : [0, 0.005, 0.01, 0.015, 0.02, 0.025, 0.03]).map((u) => `<text x="${X(u)}" y="${H - 12}" text-anchor="middle">${pct(u, 1)}</text>`).join("")}
    <line x1="${x0}" x2="${x1}" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--ink-2)" stroke-width="1.2"/>
    <path d="M${pts.map((p) => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(" L")}" fill="none" stroke="var(--accent)" stroke-width="2.5"/>
    ${be > 0 && be <= maxU ? `<line x1="${X(be)}" x2="${X(be)}" y1="${y1}" y2="${y0}" stroke="var(--warn)" stroke-dasharray="4 4"/>
      <text x="${X(be) + 6}" y="${y1 + 12}" style="fill:var(--warn)">${t("breakeven", { b: pct(be, 2) })}</text>` : ""}
    ${bet.uplift <= maxU ? `<circle cx="${X(bet.uplift)}" cy="${Y(cur)}" r="6" fill="var(--accent)" stroke="var(--surface)" stroke-width="2"><title>${t("current", { v: money(cur) })}</title></circle>` : ""}
  </svg>`;
}

function render() {
  for (const k of Object.keys(KIND)) $(`${k}-out`).textContent = fmt[KIND[k]](state[k]);
  const bet = { ...inputs.bet, ...state };
  delete bet.baseline_upgrade_rate;
  const test = { ...inputs.test, baseline_upgrade_rate: state.baseline_upgrade_rate };
  const m = model(bet, base);
  const be = breakeven(bet, base);
  const kp = [[t("kNpv"), money(m.npv)], [t("kBe"), be > 0 && isFinite(be) ? pct(be, 2) : t("none")],
    [t("kPayback"), m.payback_year ? t("yearN", { n: m.payback_year }) : t("after3")], [t("kAes"), num(m.account_executives)]];
  $("kpis").innerHTML = kp.map(([k, v], i) => `<div class="s-kpi${i === 0 ? (m.npv >= 0 ? " is-good" : " is-bad") : ""}"><div class="k">${k}</div><div class="v">${v}</div></div>`).join("");
  const v = $("verdict");
  v.className = `verdict ${m.npv >= 0 ? "good" : "bad"}`;
  v.textContent = m.npv >= 0
    ? t("good", { u: pct(bet.uplift, 2), v: money(m.npv), n: num(m.upgrades), e: num(m.eligible) })
    : t("bad", { u: pct(bet.uplift, 2), v: money(-m.npv), b: pct(be, 2) });
  $("chart").innerHTML = chart(bet, $("chart").clientWidth || 640);
  const d = designs(bet, base, test);
  $("designs").innerHTML = `<thead><tr><th class="l">${t("dDesign")}</th><th>${t("dNeeded")}</th><th>${t("dAvailable")}</th><th>${t("dFeasible")}</th></tr></thead><tbody>` +
    d.map((r, i) => `<tr><td class="l">${t(`d${i}`)}</td><td>${isFinite(r.needed) ? num(r.needed) : "—"}</td><td>${num(r.available)}</td>
      <td><span class="s-pill ${r.feasible ? "is-ok" : "is-high"}">${r.feasible ? t("yes") : t("no")}</span></td></tr>`).join("") + "</tbody>";
  const rows = ["net_revenue", "gross_profit", "sales_cost", "outreach_cost", "build_cost", "contribution"];
  $("years").innerHTML = `<thead><tr><th class="l">${t("usd")}</th>${m.years.map((y) => `<th>${t("yearCol", { n: y.year })}</th>`).join("")}</tr></thead><tbody>` +
    rows.map((k) => `<tr><td class="l">${t(`r_${k}`)}</td>${m.years.map((y) => `<td>${money(y[k])}</td>`).join("")}</tr>`).join("") + "</tbody>";
}

i18n.apply();
readHash();
buildControls();
render();
i18n.onChange(() => { buildControls(); render(); });
let resizeTimer;
addEventListener("resize", () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(render, 150); });
document.getElementById("controls").addEventListener("submit", (event) => event.preventDefault());
$("reset").addEventListener("click", () => {
  state = { ...defaults };
  for (const k of Object.keys(KIND)) $(k).value = state[k];
  history.replaceState(null, "", location.pathname + location.search);
  render();
});
$("copy").addEventListener("click", async () => {
  const h = Object.keys(KIND).filter((k) => state[k] !== defaults[k]).map((k) => `${k}=${state[k]}`).join("&");
  history.replaceState(null, "", h ? `#${h}` : location.pathname + location.search);
  try { await navigator.clipboard.writeText(location.href); $("copied").textContent = t("linkCopied"); }
  catch { $("copied").textContent = t("linkManual"); }
});
