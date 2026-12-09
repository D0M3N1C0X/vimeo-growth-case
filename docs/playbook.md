# Playbook: from this memo to a decision in about seven months

For the team that owns Self-Serve and Enterprise growth, at Vimeo or at any subscription business with a
self-serve tier and a sales-led tier. The memo is an outside-in estimate; this is how to replace each of its
judgements with a measurement, run the test, and decide. Forms for each step are in [templates/](../templates/).

## Who

| Role | Owns |
|---|---|
| Growth or product lead | The decision; signs the pre-registration and the decision record |
| Analyst or data scientist | Data pull, eligibility model, sample size, readout |
| Enterprise sales lead | Capacity, the outreach script, deal sizes |
| Finance partner | Costs, discount rate, the business case after the test |
| Legal or privacy | Basis for using product signals for outreach; the opt-out |

## Weeks 1–3: measure what the memo assumes

Send the [data request](../templates/data-request.md). It asks for four things, in this order:

1. **Organic upgrade rate**, Self-Serve to Enterprise, by plan and team size, over the last eight quarters. It
   sets the control rate and so the sample size (assumption T01).
2. **Upgrade predictors**: seats, sign-on attempts, bandwidth, company-domain clustering, admin activity, in the
   90 days before past upgrades against accounts that did not upgrade. They decide who is eligible (B01).
3. **Entry contract value and first-year retention** of past upgrades (B03, B04).
4. **Sales capacity**: how many extra deals the current Enterprise team can absorb in a half-year (B05).

Rerun the pipeline with the measured values in `src/config.py`. The break-even and the feasible design change;
section 6 of the memo shows by how much they can.

## Weeks 4–5: design and pre-register

- Rebuild the eligibility score on past upgrades. Check it on a later quarter it was not built on.
- Recompute the sample size with the measured control rate and break-even. If no design is feasible, the options
  are, in order: a longer window, a one-sided test, a looser eligibility cut (and expect a smaller uplift per
  account), or a decision without a test, with the risk written down.
- Fill in the [pre-registration](../templates/pre-registration.md) and have the decision owner sign it **before
  assignment**. The rule, the guardrail and the bar are fixed here, not at the readout.

## Weeks 6–31: run it

- Randomise at the account level, 50/50, with a fixed seed recorded in the pre-registration.
- Check the split weekly (sample ratio). A broken split is fixed and the test restarted, not reweighted.
- Do not look at the uplift before the end. Look only at the split and the guardrail, which may stop the test
  early if cancellations rise beyond the pre-registered margin.

## Week 32: read out and decide

- Paste the counts into the workbook's *Test readout* sheet; it applies the same rule as `experiment.readout`.
- Fill in the [readout and decision record](../templates/readout-decision.md): result, decision, owner, and
  what would reverse it.
- **Scale**: hire for the measured uplift, not the plan, and keep a 10% holdout for a year to measure decay.
- **Iterate**: the uplift is real but below the bar; cheaper outreach or tighter eligibility first, then a
  second test.
- **Stop**: write down what was learned about the organic rate and the predictors. It prices the next idea.

## What usually goes wrong

- **Contamination**: sales reps contact control accounts they recognise. Give reps only treatment lists.
- **Novelty**: the first month over-performs. The 180-day window is long enough to see it fade.
- **Cannibalisation hidden in the guardrail**: an upgrade that replaces a Self-Serve plan is counted as lost
  revenue in the case; keep it that way in the readout.
- **Moving the bar**: if finance changes the costs mid-test, record the new break-even separately. The decision
  uses the pre-registered one.
