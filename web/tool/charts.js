// The page's charts, drawn as SVG at the width they are shown, so letters keep their size on a phone. Every value is also
// written in a table or in a sentence on the same page.
const r1 = (x) => Math.round(x * 10) / 10;
export const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
export function ticks(lo, hi, n = 4) {
  const raw = (hi - lo) / n || 1, p = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map((k) => k * p).find((s) => s >= raw * (1 - 1e-9)), out = [];
  for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + step * 1e-9; v += step) out.push(Math.abs(v) < step * 1e-9 ? 0 : v);
  return out;
}
// room a text takes, a little generous, since nothing here can measure letters
const wide = (s) => String(s).length * 7.8;
const svg = (W, H, title, body) => `<svg class="chart" viewBox="0 0 ${W} ${r1(H)}" width="${W}" height="${r1(H)}" role="img" aria-label="${esc(title)}">${body}</svg>`;
// a bar from a to b with the far end rounded
function bar(x0, x1, y, h, fill, tip) {
  const w = Math.abs(x1 - x0), r = Math.min(4, w), d = x1 >= x0 ? 1 : -1;
  if (w < 0.5) return "";
  return `<path data-tip="${esc(tip)}" fill="var(--${fill})" d="M${r1(x0)},${y}h${r1(d * (w - r))}q${d * r},0 ${d * r},${r}v${h - 2 * r}q0,${r} ${-d * r},${r}h${r1(-d * (w - r))}z"/>`;
}

// rows: [{ label, parts: [{ v, fill, tip, text }] }]: bars from zero, one under the other, with their figure at the end.
export function bars({ rows, W, title, from = 0, fmt }) {
  const named = Math.max(...rows.map((r) => wide(r.label))) + 10, narrow = named > W * 0.36, lab = narrow ? 0 : named, room = 12 + Math.max(...rows.flatMap((r) => r.parts.map((p) => wide(p.text)))), all = rows.flatMap((r) => r.parts.map((p) => p.v));
  const lo = Math.min(from, ...all), hi = Math.max(from, ...all), left = lab + (lo < from ? room : 4), right = W - (hi > from ? room : 4), X = (v) => left + (v - lo) / (hi - lo || 1) * (right - left);
  let y = 4, out = "";
  for (const r of rows) {
    out += narrow ? `<text x="0" y="${y + 14}" class="lab">${esc(r.label)}</text>` : "";
    if (narrow) y += 21;
    const h = r.parts.length * 20 - 2;
    if (!narrow) out += `<text x="0" y="${y + h / 2 + 4}" class="lab">${esc(r.label)}</text>`;
    for (const p of r.parts) {
      const x = X(p.v), neg = p.v < from;
      out += bar(X(from), x, y, 18, p.fill, p.tip) + `<text x="${r1(neg ? x - 6 : x + 6)}" y="${y + 13}" text-anchor="${neg ? "end" : "start"}">${esc(p.text)}</text>`;
      y += 20;
    }
    y += 14;
  }
  const base = fmt && from !== 0 ? `<text x="${r1(X(from))}" y="${y + 6}" text-anchor="middle">${esc(fmt(from))}</text>` : "";
  return svg(W, y + (base ? 12 : 0), title, `<line x1="${r1(X(from))}" x2="${r1(X(from))}" y1="0" y2="${y - 8}" stroke="var(--ink-2)"/>${out}${base}`);
}

// One series over time.
export function trend({ values, labels, fmt, W, title }) {
  const H = 150, L = 8, T = 26, B = 24, seen = values.map((v, i) => [v, i]).filter(([v]) => v !== null);
  if (!seen.length) return "";
  const hi = Math.max(...seen.map((s) => s[0])) * 1.02 || 1, X = (i) => L + i / Math.max(1, values.length - 1) * (W - 2 * L), Y = (v) => T + (1 - v / hi) * (H - T - B);
  const [first, last] = [seen[0], seen.at(-1)];
  const hit = seen.map(([v, i]) => `<rect data-tip="${esc(`${labels[i]}\n${fmt(v)}`)}" x="${r1(X(i) - W / values.length / 2)}" y="0" width="${r1(W / values.length)}" height="${H}" fill="transparent"/>`).join("");
  const end = (s, a) => `<circle cx="${r1(X(s[1]))}" cy="${r1(Y(s[0]))}" r="4" fill="var(--s1)" stroke="var(--surface)" stroke-width="2"/><text class="lab" x="${r1(X(s[1]))}" y="${r1(Y(s[0]) - 10)}" text-anchor="${a}">${esc(fmt(s[0]))}</text><text x="${r1(X(s[1]))}" y="${H - 6}" text-anchor="${a}">${esc(labels[s[1]])}</text>`;
  return svg(W, H, title, `<line x1="${L}" x2="${W - L}" y1="${r1(Y(0))}" y2="${r1(Y(0))}" stroke="var(--line)"/><polyline fill="none" stroke="var(--s1)" stroke-width="2" stroke-linejoin="round" points="${seen.map(([v, i]) => `${r1(X(i))},${r1(Y(v))}`).join(" ")}"/>${seen.length > 1 ? end(first, "start") : ""}${end(last, seen.length > 1 ? "end" : "start")}${hit}`);
}

// Value of the programme for every real uplift: loss below the bar, gain above it.
export function valueLine({ at, bar: be, plan, maxU, money, pct, words, W }) {
  const H = 282, R = 16, T = 40, B = 46, lo0 = Math.min(0, at(0), at(maxU)), hi0 = Math.max(0, at(0), at(maxU)), pad = (hi0 - lo0) * 0.08 || 1, lo = lo0 - pad, hi = hi0 + pad, L = 14 + Math.max(...ticks(lo, hi).map((v) => wide(money(v))));
  const X = (u) => L + u / maxU * (W - L - R), Y = (v) => T + (hi - v) / (hi - lo) * (H - T - B), pt = (u) => `${r1(X(u))},${r1(Y(at(u)))}`;
  const grid = ticks(lo, hi).map((v) => `<line x1="${L}" x2="${W - R}" y1="${r1(Y(v))}" y2="${r1(Y(v))}" stroke="var(--line-soft)"/><text x="${L - 8}" y="${r1(Y(v)) + 4}" text-anchor="end">${esc(money(v))}</text>`).join("");
  const xs = ticks(0, maxU, W < 520 ? 3 : 5).map((u) => `<text x="${r1(X(u))}" y="${H - 26}" text-anchor="middle">${esc(pct(u))}</text>`).join("");
  const inside = be !== null && be > 0 && be < maxU, area = (a, b, c) => `<path fill="var(--${c})" d="M${r1(X(a))},${r1(Y(0))}L${pt(a)}L${pt(b)}L${r1(X(b))},${r1(Y(0))}z"/>`;
  const areas = inside ? area(0, be, "bad-wash") + area(be, maxU, "good-wash") : area(0, maxU, at(maxU) > 0 ? "good-wash" : "bad-wash");
  const half = wide(words.bar) / 2;
  const mark = inside ? `<line x1="${r1(X(be))}" x2="${r1(X(be))}" y1="${T - 14}" y2="${H - B}" stroke="var(--ink-2)" stroke-dasharray="4 4"/><text class="lab" x="${r1(Math.max(half, Math.min(W - half, X(be))))}" y="${T - 20}" text-anchor="middle">${esc(words.bar)}</text>` : "";
  // the line rises, so there is room below it on the right, or above it on the left
  const late = X(plan) > W - 130 || Y(at(plan)) > H - B - 24;
  const hits = Array.from({ length: 41 }, (_, i) => { const u = i / 40 * maxU; return `<rect data-tip="${esc(`${pct(u)}\n${money(at(u))}`)}" x="${r1(X(u) - (W - L) / 80)}" y="${T}" width="${r1((W - L) / 40)}" height="${H - T - B}" fill="transparent"/>`; }).join("");
  return svg(W, H, words.title, `${areas}${grid}<line x1="${L}" x2="${W - R}" y1="${r1(Y(0))}" y2="${r1(Y(0))}" stroke="var(--ink-2)"/><polyline fill="none" stroke="var(--s1)" stroke-width="2.5" points="${pt(0)} ${pt(maxU)}"/>${mark}<circle cx="${r1(X(plan))}" cy="${r1(Y(at(plan)))}" r="6" fill="var(--ink)" stroke="var(--surface)" stroke-width="2"/><text class="lab" x="${r1(X(plan) + (late ? -12 : 12))}" y="${r1(Y(at(plan)) + (late ? -8 : 18))}" text-anchor="${late ? "end" : "start"}">${esc(words.plan)}</text>${xs}<text x="${r1((L + W - R) / 2)}" y="${H - 6}" text-anchor="middle">${esc(words.x)}</text>${hits}`);
}

// An estimate with its interval, against the bar.
export function interval({ low, mid, high, bar: be, pct, words, W }) {
  const H = 116, P = 24, a = Math.min(0, low), b = Math.max(high, be ?? 0) * 1.05, X = (v) => P + (v - a) / (b - a || 1) * (W - 2 * P), y = 54;
  const line = (v, text, up) => `<line x1="${r1(X(v))}" x2="${r1(X(v))}" y1="${up ? 24 : 34}" y2="${up ? 74 : 84}" stroke="var(--ink-2)" ${up ? 'stroke-dasharray="4 4"' : ""}/><text class="${up ? "lab" : ""}" x="${r1(Math.max(P, Math.min(W - P, X(v))))}" y="${up ? 16 : 102}" text-anchor="${X(v) > W * 0.7 ? "end" : X(v) < W * 0.3 ? "start" : "middle"}">${esc(text)}</text>`;
  return svg(W, H, words.title, `<line x1="${P}" x2="${W - P}" y1="${y}" y2="${y}" stroke="var(--line)"/>${line(0, words.none, false)}${be ? line(be, words.bar, true) : ""}<line data-tip="${esc(`${pct(low)} – ${pct(high)}`)}" x1="${r1(X(low))}" x2="${r1(X(high))}" y1="${y}" y2="${y}" stroke="var(--s1)" stroke-width="8" stroke-linecap="round" opacity=".45"/><circle data-tip="${esc(pct(mid))}" cx="${r1(X(mid))}" cy="${y}" r="8" fill="var(--s1)" stroke="var(--surface)" stroke-width="2"/>`);
}
