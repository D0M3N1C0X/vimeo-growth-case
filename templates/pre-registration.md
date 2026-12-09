# Pre-registration: outreach test, Self-Serve to Enterprise

Signed **before** any account is assigned. Changes after signature go in the change log at the end, dated, with
the reason; the decision uses the version signed here.

**Decision owner:** [name] **Analyst:** [name] **Sales lead:** [name] **Signed:** [date]

## The question

Does sales outreach to eligible Self-Serve accounts cause upgrades to Enterprise, and is the effect at least the
break-even uplift?

## Population and assignment

- **Eligible:** accounts with an eligibility score above [cut-off], built on [quarters], checked on [quarter].
  Expected count: [n].
- **Excluded:** accounts already in a sales conversation, accounts that opted out of contact, [other].
- **Assignment:** account level, 50/50, seed [seed], drawn on [date] by [name]. Reps receive treatment lists only.

## Metrics

| | Metric | Window |
|---|---|---|
| Primary | Upgrades to Enterprise per account | [180] days from assignment |
| Guardrail | Self-Serve cancellations per account; must not rise by more than [0.5] points per 90 days | Same |
| Secondary, not used for the decision | Contract value of upgrades; time to upgrade | Same |

## The bar

- Organic upgrade rate measured at [x%] in the window ([source]).
- Break-even uplift [u*] a year, from the business case dated [date] (NPV [amount] at plan, discount rate [r]).
- Sample size [n per arm] for [power] power at one-sided α = [0.05]; available [n]. Feasible: [yes/no].

## Decision rule, in this order

1. Sample ratio: χ² test of the split. If p < 0.001, **stop**: fix assignment and restart.
2. One-sided 95% lower bound on the uplift. If ≤ 0, **stop or redesign**.
3. Guardrail upper bound above the margin: **do not scale**.
4. Estimate ≥ break-even: **scale**. Otherwise: **iterate**.

No look at the primary metric before day [180]. The split and the guardrail are checked weekly by [name].

## Before launch

- [ ] Legal basis for using product signals for outreach confirmed with privacy counsel ([name], [date])
- [ ] Opt-out in every outreach message
- [ ] Outreach script approved ([name])
- [ ] Sales capacity for [expected upgrades] confirmed ([name])

## Change log

| Date | Change | Reason | Approved by |
|---|---|---|---|
| | | | |
