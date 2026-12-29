// The case for any subscription service, twin of src/service.py: tests/js/check_service.mjs runs this file against
// vectors computed in Python (tests/fixtures/service_vectors.json) and CI fails on any difference. The yearly case and
// the sample size come from ../model/model.js, the same file the Vimeo page uses. Pure functions, no DOM.
import { model, normInv, sampleSize } from "../model/model.js";
export { model };

export const WINDOWS = [30, 60, 90, 180, 365];
export const DRIVERS = ["eligible_share", "uplift", "entry_acv_share", "retention", "upgrades_per_ae", "outreach_cost", "gross_margin"];
const FEW = 10, DRAWS = 2000, SEED = 2026;

// Standard normal CDF: erfc by its series near zero and by its continued fraction in the tails.
export function normCdf(x) {
  const z = Math.abs(x) / Math.SQRT2;
  let q;                                                  // half of erfc(z)
  if (z < 2.5) {
    let term = z, sum = z;
    for (let n = 1; n < 80; n++) { term *= -z * z / n; sum += term / (2 * n + 1); }
    q = 0.5 - sum / Math.sqrt(Math.PI);
  } else {
    let f = 0;
    for (let k = 80; k > 0; k--) f = k / 2 / (z + f);
    q = Math.exp(-z * z) / Math.sqrt(Math.PI) / (z + f) / 2;
  }
  return x < 0 ? q : 1 - q;
}

// ---- what moved revenue ---------------------------------------------------------------------------
export function bridge(rows, p0, p1) {
  const at = (plan, period) => rows.find((r) => r.plan === plan && r.period === period);
  return [...new Set(rows.map((r) => r.plan))].flatMap((plan) => {
    const a = at(plan, p0), b = at(plan, p1);
    if (!a && !b) return [];
    const r0 = a ? a.revenue : 0, r1 = b ? b.revenue : 0, s0 = a ? a.subscribers : 0, s1 = b ? b.subscribers : 0;
    const row = { plan, from: r0, to: r1, change: r1 - r0, volume: 0, price: 0, unsplit: 0 };
    if (s0 === null || s1 === null) row.unsplit = r1 - r0;
    else if (s0 <= 0 || s1 <= 0) row.volume = r1 - r0;
    else {
      const u0 = r0 / s0, u1 = r1 / s1;
      row.volume = (s1 - s0) * (u0 + u1) / 2;
      row.price = (u1 - u0) * (s0 + s1) / 2;
    }
    return [row];
  });
}

export function start(rows, period, months, basePlan, targetPlan) {
  const at = (plan) => rows.find((r) => r.plan === plan && r.period === period);
  const b = at(basePlan), t = at(targetPlan), yearly = (r) => (r && r.subscribers > 0 ? r.revenue / r.subscribers * 12 / months : null);
  return { self_serve_subscribers: b?.subscribers ?? null, self_serve_arpu: yearly(b), enterprise_arpu: yearly(t) };
}

// ---- where to look --------------------------------------------------------------------------------
export function levers(base, bet, lever) {
  const subs = base.self_serve_subscribers, arpu = base.self_serve_arpu, m = bet.gross_margin;
  const { price_rise: rise, price_loss: lost, points_kept: kept } = lever, c = model(bet, base), y = c.years[0];
  const givenUp = bet.cannibalised_self_serve ? arpu : 0;
  return { price: subs * arpu * ((1 - lost) * (m + rise) - m), price_no_loss: subs * arpu * rise,
    price_loss_limit: m + rise > 0 ? rise / (m + rise) : 0, keep: subs * kept * arpu * m,
    upgrade: c.upgrades * (c.acv - givenUp) * m - y.sales_cost - y.outreach_cost };
}

// ---- the bet --------------------------------------------------------------------------------------
export function line(base, bet) {
  const eligible = base.self_serve_subscribers * bet.eligible_share;
  const aes = bet.sales_team === false ? 0 : Math.ceil(eligible * bet.planned_uplift / bet.upgrades_per_ae - 1e-9);
  const acv = base.enterprise_arpu * bet.entry_acv_share, givenUp = bet.cannibalised_self_serve ? base.self_serve_arpu : 0;
  let fixed = 0, gain = 0, kept = 0, would = 0;      // what earlier cohorts still pay, and would be paying for the old plan
  for (let t = 1; t <= bet.years; t++) {
    if (t > 1) { kept += bet.retention ** (t - 1); would += (bet.base_retention ?? 1) ** (t - 1); }
    const discount = 1 / (1 + bet.discount_rate) ** t;
    gain += eligible * (acv * (0.5 + kept) - givenUp * (0.5 + would)) * bet.gross_margin * discount;
    fixed += (aes * bet.ae_cost + eligible * bet.outreach_cost + (t === 1 ? bet.build_cost : 0)) * discount;
  }
  return [-fixed, gain - fixed];
}
export function breakeven(base, bet) {
  const [n0, n1] = line(base, bet);
  if (n1 <= n0) return { state: "never", uplift: null };
  if (n0 >= 0) return { state: "free", uplift: 0 };
  const u = -n0 / (n1 - n0);
  return u < 1 ? { state: "at", uplift: u } : { state: "never", uplift: null };
}
export function npv(base, bet) { const [n0, n1] = line(base, bet); return n0 + bet.uplift * (n1 - n0); }

export const drivers = (bet) => DRIVERS.filter((f) => f !== "upgrades_per_ae" || bet.sales_team !== false);
export function sensitivity(base, bet, ranges) {
  return drivers(bet).map((f) => {
    const [low, high] = ranges[f].map((v) => npv(base, { ...bet, [f]: v }));
    return { driver: f, npv_low: low, npv_high: high, swing: Math.abs(high - low) };
  }).sort((a, b) => b.swing - a.swing);
}

// Python's random.Random(seed): the draws are the memo's own, not merely similar ones.
class PyRandom {
  constructor(seed) {
    const N = 624, mt = new Uint32Array(N);
    mt[0] = 19650218;
    for (let i = 1; i < N; i++) mt[i] = Math.imul(1812433253, mt[i - 1] ^ (mt[i - 1] >>> 30)) + i;
    let i = 1;
    const wrap = () => { if (++i >= N) { mt[0] = mt[N - 1]; i = 1; } };
    for (let k = 0; k < N; k++) { mt[i] = (mt[i] ^ Math.imul(mt[i - 1] ^ (mt[i - 1] >>> 30), 1664525)) + seed; wrap(); }
    for (let k = 0; k < N - 1; k++) { mt[i] = (mt[i] ^ Math.imul(mt[i - 1] ^ (mt[i - 1] >>> 30), 1566083941)) - i; wrap(); }
    mt[0] = 0x80000000;
    this.mt = mt; this.at = N;
  }
  next32() {
    const mt = this.mt, N = 624;
    if (this.at >= N) {
      for (let k = 0; k < N; k++) {
        const y = (mt[k] & 0x80000000) | (mt[(k + 1) % N] & 0x7fffffff);
        mt[k] = mt[(k + 397) % N] ^ (y >>> 1) ^ (y & 1 ? 0x9908b0df : 0);
      }
      this.at = 0;
    }
    let y = mt[this.at++];
    y ^= y >>> 11; y ^= (y << 7) & 0x9d2c5680; y ^= (y << 15) & 0xefc60000; y ^= y >>> 18;
    return y >>> 0;
  }
  random() { return ((this.next32() >>> 5) * 67108864 + (this.next32() >>> 6)) / 9007199254740992; }
  triangular(low, high, mode) {
    let u = this.random(), c = (mode - low) / (high - low);
    if (u > c) { u = 1 - u; c = 1 - c; [low, high] = [high, low]; }
    return low + (high - low) * Math.sqrt(u * c);
  }
}
const roundEven = (x) => { const f = Math.floor(x), d = x - f; return d > 0.5 || (d === 0.5 && f % 2) ? f + 1 : f; };

export function quantile(xs, q) {
  const s = [...xs].sort((a, b) => a - b), at = (s.length - 1) * q, lo = Math.floor(at);
  return s[lo] + (s[Math.min(lo + 1, s.length - 1)] - s[lo]) * (at - lo);
}
export function joint(base, bet, ranges, draws = DRAWS, seed = SEED) {
  const rng = new PyRandom(seed), values = [], fields = drivers(bet).filter((f) => f !== "uplift");
  for (let i = 0; i < draws; i++) {
    const b = { ...bet };
    for (const f of fields) { const [low, high] = ranges[f]; if (high > low) b[f] = rng.triangular(low, high, bet[f]); }
    b.upgrades_per_ae = Math.max(1, roundEven(b.upgrades_per_ae));
    values.push(npv(base, b));
  }
  return { draws, p_positive: values.filter((v) => v > 0).length / draws, p5: quantile(values, 0.05), median: quantile(values, 0.5), p95: quantile(values, 0.95) };
}

// ---- the test -------------------------------------------------------------------------------------
export function smallestVisible(p0, perArm, window, test) {
  const need = (u) => sampleSize(p0, Math.min(p0 + u * window / 365, 1), test.alpha, test.power, test.one_sided);
  let lo = 0, hi = (1 - p0) * 365 / window;
  if (hi <= 0 || need(hi) > perArm) return null;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (mid > 0 && need(mid) <= perArm) hi = mid; else lo = mid;
  }
  return hi;
}
export function designs(base, bet, test) {
  const available = base.self_serve_subscribers * bet.eligible_share, be = breakeven(base, bet);
  return WINDOWS.map((window) => {
    const p0 = test.baseline_upgrade_rate * window / 90;
    let perArm = null;
    if (be.state === "at" && p0 < 1) {
      const p1 = p0 + be.uplift * window / 365;
      if (p1 < 1) perArm = sampleSize(p0, p1, test.alpha, test.power, test.one_sided);
    }
    return { window, per_arm: perArm, needed: perArm === null ? null : 2 * perArm, available,
      feasible: perArm !== null && 2 * perArm <= available, smallest: p0 < 1 ? smallestVisible(p0, available / 2, window, test) : null };
  });
}
export function outcomes(uplift, breakevenYearly, accounts, window, test) {
  const n = accounts / 2, p0 = test.baseline_upgrade_rate * window / 90, p1 = Math.min(p0 + uplift * window / 365, 1);
  const se = Math.sqrt((p0 * (1 - p0) + p1 * (1 - p1)) / n), z = normInv(1 - test.alpha);
  const below = (x) => (se > 0 ? normCdf((x - (p1 - p0)) / se) : +(x >= p1 - p0));
  const stop = below(z * se), clears = 1 - below(Math.max(z * se, breakevenYearly * window / 365));
  const k = Math.min(test.guardrail_churn * window / 90, 1), gse = Math.sqrt(2 * k * (1 - k) / n);
  const safe = gse > 0 ? normCdf(test.guardrail_margin * window / 90 / gse - z) : 1;
  return { stop, scale: clears * safe, iterate: (1 - stop - clears) * safe, hold: (1 - stop) * (1 - safe) };
}

export function readout(base, bet, test, counts, window) {
  const [nc, uc, cc] = counts.control, [nt, ut, ct] = counts.treatment, guarded = cc !== null && ct !== null;
  if ([[nc, uc], [nt, ut]].every(([n, u]) => u === 0 || u === n)) return { decision: "none", few: true, guarded };
  const be = breakeven(base, bet), bar = be.state === "never" ? Infinity : be.uplift;
  const half = (nc + nt) / 2, srm = 2 * normCdf(-Math.sqrt(((nc - half) ** 2 + (nt - half) ** 2) / half));
  const rc = uc / nc, rt = ut / nt, diff = rt - rc, se = Math.sqrt(rc * (1 - rc) / nc + rt * (1 - rt) / nt), z = normInv(1 - test.alpha);
  const lower = diff - z * se, margin = test.guardrail_margin * window / 90;
  const kc = guarded ? cc / nc : 0, kt = guarded ? ct / nt : 0, upper = kt - kc + z * Math.sqrt(kc * (1 - kc) / nc + kt * (1 - kt) / nt);
  const decision = srm < 0.001 ? "broken" : lower <= 0 ? "stop" : !(upper < margin) ? "hold" : diff >= bar * window / 365 ? "scale" : "iterate";
  const [n0, n1] = line(base, bet), value = (u) => n0 + u * (n1 - n0), u = diff * 365 / window, wide = z * se * 365 / window;
  return { decision, few: Math.min(uc, ut) < FEW, guarded, control_rate: rc, treatment_rate: rt, srm_p: srm, difference: diff, se,
    p_one_sided: normCdf(-diff / se), lower_bound: lower, guardrail_difference: guarded ? kt - kc : null, guardrail_upper: guarded ? upper : null,
    guardrail_margin: margin, uplift: u, uplift_low: u - wide, uplift_high: u + wide, npv: value(u), npv_low: value(u - wide), npv_high: value(u + wide),
    organic_90: rc * 90 / window };
}
