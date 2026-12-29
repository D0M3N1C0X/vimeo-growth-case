// Figures and sentences in the language of the page, shared by the sections and the documents. No DOM.
import { KIND } from "./case.js";
import { TEXT } from "./text.js";
export const CURRENCIES = ["EUR", "USD", "GBP", "CHF", "PLN", "SEK", "DKK", "NOK", "CZK", "RON", "HUF", "BRL", "CAD", "AUD", "JPY", "INR"];

export function words(i18n, S) {
  const t = i18n.t, it = () => i18n.lang === "it", W = { t, table: (k) => TEXT[i18n.lang][k] };
  const minus = (s) => s.replace(/^-/, "−"), near = (x, d) => (Math.abs(x) < 0.5 * 10 ** -d ? 0 : x);
  const cur = (x, o) => minus(new Intl.NumberFormat(it() ? "it-IT" : "en-GB", { style: "currency", currency: S().currency, currencyDisplay: "narrowSymbol", useGrouping: "always", ...o }).format(x));
  W.n = (x, d = 0) => minus(i18n.number(near(x, d), d));
  W.E = (x, d = 0) => cur(near(x, d), { minimumFractionDigits: d, maximumFractionDigits: d });
  // short: 2.21M in English, 2,21 mln in Italian
  W.M = (x) => {
    const a = Math.abs(x), [div, d, en, ita] = a >= 999.5e6 ? [1e9, 2, "bn", "mld"] : a >= 999_500 ? [1e6, a >= 1e8 ? 0 : a >= 1e7 ? 1 : 2, "M", "mln"] : a >= 1e4 ? [1e3, 0, "k", "mila"] : [1, 0, "", ""];
    const s = W.E(x / div, d);
    return div === 1 ? s : it() ? s.replace(/(\d)(?!.*\d)/, `$1 ${ita}`) : s.replace(/(\d)(?!.*\d)/, `$1${en}`);
  };
  // enough decimals that a small share is not written as zero
  W.pct = (x, d) => { const a = Math.abs(x); return minus(i18n.percent(x, d ?? (a >= 0.1 || a === 0 ? 0 : a >= 0.02 ? 1 : 2))); };
  W.share = (x) => { const v = Math.round(x * 1e6) / 1e4; return `${minus(new Intl.NumberFormat(it() ? "it-IT" : "en-GB", { maximumFractionDigits: 3 }).format(v))}%`; };
  W.signedPct = (x) => (x > 0 ? "+" : "") + W.pct(x, Math.abs(x) >= 0.1 ? 0 : 1);
  W.signed = (x) => (Math.abs(x) < 0.5 ? W.M(0) : x > 0 ? `+${W.M(x)}` : W.M(x));
  W.arpu = (x) => W.E(x, x < 1000 ? 2 : 0);
  W.value = (k, v) => (KIND[k] === "pct" ? W.share(v) : KIND[k] === "money" ? W.E(v, Number.isInteger(v) ? 0 : 2) : W.n(v));
  W.date = (d = new Date()) => d.toLocaleDateString(it() ? "it-IT" : "en-GB", { day: "numeric", month: "long", year: "numeric" });
  W.period = (p) => {
    let m;
    if ((m = p.match(/^(\d{4})Q(\d)$/))) return it() ? `${m[2]}° trim. ${m[1]}` : `Q${m[2]} ${m[1]}`;
    if ((m = p.match(/^(\d{4})-(\d\d)$/))) return new Date(Date.UTC(+m[1], +m[2] - 1, 1)).toLocaleDateString(it() ? "it-IT" : "en-GB", { month: "short", year: "numeric", timeZone: "UTC" });
    return p;
  };
  W.plan = (which) => S()[`${which}_plan`] || t(`names_${which}`);
  // the answer in one sentence
  W.bar = (x) => (x.be.state === "at" ? W.pct(x.be.uplift, x.be.uplift < 0.1 ? 2 : 1) : x.be.state === "free" ? t("always") : t("never"));
  W.p = (p) => (p < 0.0001 ? `<${W.pct(0.0001, 2)}` : W.pct(p, p < 0.1 ? 2 : 0));
  W.up = (u) => W.pct(u, Math.abs(u) < 0.1 ? 2 : 1);
  W.answer = (x) => (x.be.state === "never" ? t("sayNever") : x.be.state === "free" ? t("sayFree", { v: W.M(x.npv), u: W.up(x.bet.uplift) })
    : t(x.npv >= 0 ? "good" : "bad", { u: W.up(x.bet.uplift), v: W.M(Math.abs(x.npv)), b: W.bar(x) }));
  W.moved = (rows, a, b) => {
    const sum = (k) => rows.reduce((s, r) => s + r[k], 0), from = sum("from"), to = sum("to"), u = sum("unsplit");
    return t("revSay", { a: W.period(a), b: W.period(b), x: W.M(from), y: W.M(to), p: from > 0 ? W.signedPct(to / from - 1) : W.signed(to - from), v: W.signed(sum("volume")), q: W.signed(sum("price")) }) + (Math.abs(u) >= 0.5 ? ` ${t("revUnsplit", { u: W.signed(u) })}` : "");
  };
  W.joint = (x) => t("jointSay", { p: W.pct(x.joint.p_positive, 0), a: W.M(x.joint.p5), b: W.M(x.joint.p95) });
  W.test = (x) => (x.be.state === "free" ? t("testFree") : x.be.state === "never" ? t("testNever") : x.enough ? t("tsSay", { w: x.enough.window, n: W.n(x.enough.needed), a: W.n(x.enough.available) }) : t("tsNo", { a: W.n(x.designs[0].available) }));
  return W;
}
