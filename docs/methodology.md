# Methodology

How every number in the memo is produced, in the order the pipeline runs. Assumption values are in
[assumptions.md](assumptions.md), the reasons for each method in [decisions.md](decisions.md). Each formula
names the function that computes it; the workbook has a live-formula twin of everything up to section 4, checked
against Python on every build.

## 1. Volume and price bridge (`analysis._bridge_rows`)

For a category between periods 0 and 1, with average subscribers *S* and ARPU *A*:

- ARPU is published annualised, even for quarters. Each one is brought back to the days in its period first:
  *a* = *A* × days in period ÷ days in year. Without this, the extra day of Q1 2024 lands in the residual
  (decision D3).
- **Volume** = (*S*₁ − *S*₀) × (*a*₀ + *a*₁) / 2
- **Price** = (*a*₁ − *a*₀) × (*S*₀ + *S*₁) / 2
- **Rounding** = (*R*₁ − *R*₀) − volume − price, where *R* is reported revenue.

The midpoint split adds up exactly to the change in *a* × *S* with no interaction term, and does not depend on
which effect is taken first (D2). The rounding line is what ARPU published to the dollar, and Enterprise
subscribers to the hundred, leave unexplained. Annual figures (2021–2024, 2022 basis) and quarterly ones (2025
against restated 2024, 2025 basis) are never chained (D1).

**Checks on the transcription** (`analysis.checks`, `tests/test_analysis.py`): categories add up to reported
revenue to the dollar in all ten periods; *A* × *S* reproduces each category's revenue within 2%.

## 2. The business case (`business_case.model`)

Starting point from the Q3 2025 10-Q: Self-Serve subscribers *N*, Self-Serve ARPU *p*, Enterprise ARPU *P*.
With eligible share *s*, uplift *u*, entry contract share *e*, retention *ρ*, gross margin *m*:

- Eligible accounts *E* = *N* × *s*; upgrades a year *U* = *E* × *u*; entry contract *K* = *P* × *e*.
- Account executives, hired once for the **planned** uplift: *H* = ⌈*E* × *u*ₚₗₐₙ ÷ deals per AE⌉ (D4).
- In year *t*, cohort *c* pays half in its first year (mid-year upgrades) and *ρ*^(t−c) after it:
  weight *W*ₜ = Σ_{c ≤ t} (½ if *c* = *t*, else *ρ*^(t−c)).
- Enterprise revenue *U* × *K* × *W*ₜ; lost Self-Serve revenue *U* × *p* × (cohorts paid in year *t*), counted
  every year even for accounts that later leave Enterprise (D5).
- Contribution = *m* × net revenue − *H* × AE cost − *E* × outreach cost − build (year 1 only).
- **NPV** = Σₜ contributionₜ ÷ (1 + *r*)^t, three years at 10%.

## 3. Break-even (`business_case.breakeven`, sheet *Business case*)

Because cost does not move with the real uplift, NPV is a straight line in *u*: NPV(*u*) = *n*₀ + *u*(*n*₁ − *n*₀),
where *n*₀ and *n*₁ are the NPV at *u* = 0 and *u* = 1. The break-even is *u** = −*n*₀ ÷ (*n*₁ − *n*₀). Python finds
it by bisection without assuming the line; the workbook uses the closed form; the reconciliation checks they agree
(D6). `tests/test_robustness.py` checks the straight line itself on three different sets of assumptions.

## 4. The test (`experiment`)

- **Sample size per arm** (two proportions, normal approximation, unpooled variances):
  *n* = (*z*₁₋α′ + *z*₁₋β)² × [*p*₀(1 − *p*₀) + *p*₁(1 − *p*₁)] ÷ (*p*₁ − *p*₀)², with α′ = α/2 two-sided or α one-sided.
  *p*₀ is the organic upgrade rate in the window; *p*₁ = *p*₀ + *u** × window ÷ 365. The test is sized on the
  break-even, not on the plan (D7): a test that cannot see the bar cannot decide whether to scale.
- **Decision rule, fixed in advance** (`experiment.readout`, D8), in order:
  1. sample ratio mismatch: χ² test of the 50/50 split, stop if *p* < 0.001;
  2. one-sided 95% lower bound on the uplift ≤ 0: stop or redesign;
  3. cancellations guardrail, non-inferiority: the upper bound of the difference in cancellation rates must be
     below 0.5 points per 90 days, or do not scale;
  4. estimate ≥ break-even: scale; otherwise iterate.
- **Operating characteristics** (`experiment.operating_characteristics`): the rule run 200 times at four true
  uplifts on accounts drawn at known rates (D10). The share of each decision is the rule's error rate.

## 5. Value of the test (`experiment.value_of_information`)

For a prior π over true uplifts *u*ᵢ: launch now is worth Σ πᵢ NPV(*u*ᵢ); do nothing is worth 0; test first is
worth Σ πᵢ [P(scale | *u*ᵢ) × NPV after the test − test cost], where NPV after the test credits the build already
paid for the test and discounts the rest by the test's duration, and P(scale | *u*ᵢ) comes from 300 simulated
tests. The value of running the test is test first minus the better of the other two. Two priors, because the
answer flips between them (D9).

## 6. Robustness (`robustness`)

- **Joint uncertainty.** The six drivers other than the uplift are drawn together, 2,000 times, each triangular
  on its sensitivity range around its base value, independent of the others; the uplift stays at plan. Reported:
  the share of draws with NPV > 0 and the 5th, 50th and 95th percentile of NPV. The uplift is not drawn because
  its uncertainty is the subject of section 5, with explicit priors (D12).
- **The bar.** On the same draws, the break-even *u** from the straight line, and whether the 180-day one-sided
  design could still see it with the accounts that draw makes eligible.
- **The bar, one driver at a time.** Each driver at its low and high value: the break-even and the first of the
  four designs in the memo's order that has enough accounts.
- **Horizon.** NPV at plan and break-even over three and five years at 8%, 10% and 12%.

Independence is a simplification: a richer contract (higher *e*) might come with fewer deals per account
executive, which would offset. The ranges are judgements, the same ones as the sensitivity table.

## What none of this can do

It cannot measure the uplift, the organic upgrade rate or which signals predict an upgrade: those need Vimeo's
own data. Every judgement above is replaced by a measurement in the [playbook](playbook.md).
