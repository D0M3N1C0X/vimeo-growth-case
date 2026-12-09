"""
The one-page brief for the decision meeting: deliverables/brief.html.

The business owner has five minutes and one decision: whether to fund a half-year test of routing Self-Serve teams
to sales, and what it has to show before anyone is hired. The page gives what the filings say, what the bet is
worth, what the test needs and what would make it fail, and says plainly what the data cannot answer. It is built
for A4 and must print on one page: tools/render_brief.py renders the PDF and refuses to write it if it runs longer.

Every figure comes from the memo's facts (build_memo.facts) and the robustness checks, so the brief can never
disagree with the memo. run_all.py writes it after the memo.
"""
from __future__ import annotations

import html

import pandas as pd

import config as C
from build_memo import pct, usd_m

OUT = C.DELIVERABLES / "brief.html"
MEMO_URL = "https://d0m3n1c0x.github.io/vimeo-growth-case/"


def _q(f: dict, frame: str, col: str) -> str:
    return pct(f[frame].loc["2025Q3", col], 0, True)


def build(f: dict, rb: dict[str, pd.DataFrame]) -> str:
    mod, d, ch, voi = f["mod"], f["d"], f["ch"], f["voi"]
    y = mod["years"]
    j, br = rb["joint"].iloc[0], rb["bar"].iloc[0]
    hz = rb["horizon"].set_index(["years", "discount_rate"])
    sc, op = voi["sceptical"], voi["optimistic"]
    t = sc["table"]
    low = t.iloc[1]                                     # the scenario just below break-even

    costs = y["sales_cost"] + y["outreach_cost"] + y["build_cost"]
    lines = (("Net new revenue", y["net_revenue"]), ("Gross profit", y["gross_profit"]),
             ("Sales, outreach, build", -costs), ("<b>Contribution</b>", y["contribution"]))
    rows_case = "\n".join(f"<tr><td>{label}</td>" + "".join(f"<td>{usd_m(v / 1e6, 2)}</td>" for v in values) + "</tr>"
                          for label, values in lines)
    rows_design = "\n".join(
        f"<tr><td>{html.escape(name)}</td><td>{int(r.needed):,}</td><td>{r.available:,.0f}</td>"
        f"<td>{'<b>Yes</b>' if r.feasible else 'No'}</td></tr>" for name, r in d.iterrows())

    page = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Vimeo upgrade case: one-page brief</title>
<style>
@page {{ size: A4; margin: 10mm 12mm; }}
:root {{ --ink:#1d1d1f; --soft:#424245; --muted:#6e6e73; --line:#d2d2d7; --wash:#f5f5f7; --accent:#0066cc;
  --flag:#c4000f; --flagwash:#fdeceb; }}
* {{ box-sizing: border-box; }}
html {{ -webkit-print-color-adjust: exact; print-color-adjust: exact; }}
body {{ margin: 0 auto; max-width: 186mm; color: var(--ink); background: #fff;
  font: 9pt/1.34 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; }}
header {{ display: flex; justify-content: space-between; align-items: baseline; border-bottom: 2px solid var(--ink);
  padding-bottom: 2mm; margin-bottom: 3mm; }}
h1 {{ font-size: 16pt; margin: 0; letter-spacing: -.01em; }}
.meta {{ color: var(--muted); font-size: 8pt; text-align: right; }}
.kpis {{ display: grid; grid-template-columns: repeat(5, 1fr); gap: 2mm; margin-bottom: 2.4mm; }}
.kpi {{ background: var(--wash); border-radius: 2mm; padding: 2mm 2.5mm; }}
.kpi b {{ display: block; font-size: 13pt; letter-spacing: -.01em; }}
.kpi span {{ color: var(--soft); font-size: 7.6pt; }}
h2 {{ font-size: 10.5pt; margin: 2.6mm 0 1mm; display: flex; gap: 2mm; align-items: baseline; }}
h2 .no {{ background: var(--ink); color: #fff; border-radius: 50%; width: 5mm; height: 5mm; font-size: 8pt;
  display: inline-flex; align-items: center; justify-content: center; flex: none; }}
p {{ margin: 0 0 1.4mm; }}
.do {{ border-left: 3px solid var(--accent); padding-left: 2.5mm; }}
.flag {{ background: var(--flagwash); border-left: 3px solid var(--flag); padding: 1.6mm 2.5mm; border-radius: 0 2mm 2mm 0; }}
.cols {{ display: grid; grid-template-columns: 1fr 1fr; gap: 5mm; }}
table {{ border-collapse: collapse; width: 100%; font-size: 8.2pt; margin: .8mm 0 1.4mm; }}
th, td {{ padding: .5mm 1.2mm; border-bottom: 1px solid var(--line); text-align: right; white-space: nowrap; }}
th:first-child, td:first-child {{ text-align: left; }}
th {{ color: var(--muted); font-weight: 600; font-size: 7.4pt; }}
ol {{ margin: .4mm 0 1.4mm; padding-left: 4.5mm; }}
.cant {{ background: var(--wash); border-radius: 2mm; padding: 1.6mm 3mm; margin-top: 2.4mm; }}
.cant ul {{ margin: .6mm 0 0; padding-left: 4mm; }}
footer {{ margin-top: 3mm; padding-top: 1.6mm; border-top: 1px solid var(--line); color: var(--muted); font-size: 7.2pt; }}
a {{ color: var(--accent); text-decoration: none; }}
</style>
</head>
<body>
<main>
<header>
  <h1>Self-Serve to Enterprise: test before hiring</h1>
  <div class="meta">Vimeo filings 2021 to Q3 2025 · outside-in<br>For the owner of Self-Serve and Enterprise</div>
</header>

<div class="kpis">
  <div class="kpi"><b>{_q(f, "ss_q", "subscribers_k")}</b><span>Self-Serve subscribers, Q3 2025 on a year</span></div>
  <div class="kpi"><b>{_q(f, "ss_q", "arpu_usd")}</b><span>Self-Serve ARPU, same quarter</span></div>
  <div class="kpi"><b>{f["multiple"]:.0f}×</b><span>what an Enterprise account pays against Self-Serve</span></div>
  <div class="kpi"><b>{usd_m(mod["npv"] / 1e6)}</b><span>three-year value of the bet at plan</span></div>
  <div class="kpi"><b>{pct(f["be"], 2)}</b><span>upgrades a year it needs to pay</span></div>
</div>

<div class="cols">
<section>
  <h2><span class="no">1</span>Self-Serve runs on price</h2>
  <p>Subscribers fell {pct(1 - f["ss_subs_24"] / f["ss_subs_21"])} from 2021 to 2024 while ARPU rose
  {pct(f["ss_arpu_24"] / f["ss_arpu_21"] - 1)}; in 2025 the base shrinks {pct(-f["ss_q"].loc["2025Q3", "subscribers_k"])}
  a year in every quarter. Enterprise carried the growth, {usd_m(f["ent_rev_21"])} to {usd_m(f["ent_rev_24"])}, but its
  bookings moved {_q(f, "en_q", "bookings_k")} in Q3 2025. Vimeo's filings say Enterprise is often an upgrade from
  Self-Serve: the lever sits between the two.</p>
  <h2><span class="no">2</span>The bet</h2>
  <p>Score the Self-Serve base for team-level signals and route the {pct(C.BET["eligible_share"])} with the strongest
  ones, <b>{mod["eligible"]:,.0f} accounts</b>, to sales. At one extra upgrade per 100 accounts a year:</p>
  <table>
  <thead><tr><th>US$</th><th>Year 1</th><th>Year 2</th><th>Year 3</th></tr></thead>
  <tbody>
{rows_case}
  </tbody>
  </table>
  <p>Payback in year {mod["payback_year"]}. With all six other drivers uncertain at once, it pays in
  {pct(j.p_npv_positive)} of {int(j.draws):,} draws.</p>
</section>
<section>
  <h2><span class="no">3</span>The test decides, not the model</h2>
  <table>
  <thead><tr><th>Design, sized on break-even</th><th>Needed</th><th>Available</th><th>Feasible</th></tr></thead>
  <tbody>
{rows_design}
  </tbody>
  </table>
  <p>The rule is fixed before the data:</p>
  <ol><li>a broken 50/50 split stops the test;</li><li>no significant uplift: stop;</li>
  <li>Self-Serve cancellations up more than half a point: do not scale;</li>
  <li>uplift at least {pct(f["be"], 2)} a year: scale, otherwise iterate.</li></ol>
  <p><b>Is it worth running?</b> If you doubt the bet (prior mean {pct(sc["prior_mean"], 2)}), the test is worth
  {usd_m(sc["value_of_test"] / 1e6, 2)}; if you already believe it ({pct(op["prior_mean"], 2)}), launching is better
  by {usd_m(-op["value_of_test"] / 1e6, 2)}.</p>
</section>
</div>

<p class="do"><b>Decide:</b> fund a {int(ch["window_days"])}-day one-sided test on {int(ch["needed"]):,} of the
{ch["available"]:,.0f} eligible accounts, with one account executive, and the rule above signed before assignment.
Hire the team only on <i>Scale</i>, and for the uplift the test measured, not for the plan.</p>

<div class="flag"><b>Where it can fail.</b> At {pct(low.uplift, 1)} a year, below break-even, the rule still says
<i>Scale</i> in {pct(low.p_scale)} of simulated tests. And the test is sized on the assumptions: it can see the
break-even in {pct(br.share_180_day_test_feasible)} of plausible worlds, and where it cannot, the economics are
usually better, not worse. Re-size it on Vimeo's own data first.</div>

<div class="cant"><b>What the data cannot say yet</b>
<ul>
<li>The uplift itself: no filing gives it, which is why the test exists.</li>
<li>The organic upgrade rate and the signals that predict an upgrade: they set the sample size and who is eligible.</li>
<li>Whether more price is safe: three yearly points cannot separate price from the loss of subscribers.</li>
<li>Value beyond three years: over five it would be {usd_m(hz.loc[(5, 0.10), "npv_at_plan"] / 1e6)}; the memo keeps
the conservative reading.</li>
</ul></div>

<footer>Public filings, labelled assumptions, simulated test; not affiliated with Vimeo or Bending Spoons, not
investment advice. Memo, model, methodology and templates:
<a href="{MEMO_URL}">{MEMO_URL.removeprefix("https://")}</a> · github.com/D0M3N1C0X/vimeo-growth-case</footer>
</main>
</body>
</html>
"""
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(page, encoding="utf-8")
    return page
