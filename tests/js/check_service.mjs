// Recomputes every service in tests/fixtures/service_vectors.json with web/tool/engine.js. Exit code 1 on any difference.
import { readFileSync } from "node:fs";
import * as S from "../../web/tool/engine.js";

const { cases, bridges } = JSON.parse(readFileSync(new URL("../fixtures/service_vectors.json", import.meta.url)));
let checks = 0, failures = 0;
function same(got, want, where) {
  if (want !== null && typeof want === "object") {
    for (const k of Object.keys(want)) same(got?.[k], want[k], `${where}.${k}`);
    if (Array.isArray(want) && got?.length !== want.length) same(got?.length, want.length, `${where}.length`);
    return;
  }
  checks++;
  // a probability far in a tail is small and exact in neither language: a millionth of a millionth is close enough
  const ok = typeof want === "number" && typeof got === "number" ? Math.abs(got - want) <= 1e-8 * Math.abs(want) + 1e-10 : got === want;
  if (!ok && ++failures <= 20) console.error("mismatch:", where, got, "vs", want);
}
cases.forEach((c, i) => {
  const { base, bet, ranges, test, lever, counts, window, draws } = c, be = S.breakeven(base, bet);
  same({ npv: S.npv(base, bet), breakeven: be, levers: S.levers(base, bet, lever), sensitivity: S.sensitivity(base, bet, ranges),
    joint: S.joint(base, bet, ranges, draws), designs: S.designs(base, bet, test),
    outcomes: S.outcomes(bet.uplift, be.uplift || 0, base.self_serve_subscribers * bet.eligible_share, window, test),
    readout: S.readout(base, bet, test, counts, window) }, c.expected, c.name || `service ${i}`);
  same(S.model(bet, base).npv, c.expected.npv, `service ${i} yearly table`);
});
bridges.forEach((b, i) => same(S.bridge(b.rows, b.from, b.to), b.expected, `bridge ${i}`));
console.log(`${checks - failures} of ${checks} figures match across ${cases.length} services`);
process.exit(failures ? 1 : 0);
