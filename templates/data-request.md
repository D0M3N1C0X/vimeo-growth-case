# Data request: Self-Serve to Enterprise upgrades

**To:** [data team or analytics owner]
**From:** [name, role]
**Date:** [date] **Needed by:** [date, normally two weeks]
**Purpose:** size a randomised test of sales outreach to Self-Serve accounts that look like Enterprise buyers.
The figures replace four assumptions in the business case; nothing here is used to contact anyone.

## What we need

Aggregates only, unless stated. Account identifiers are not needed for items 1, 3 and 4.

| # | Measurement | Breakdown | Period | Replaces |
|---|---|---|---|---|
| 1 | Self-Serve accounts that upgraded to Enterprise, and the accounts at risk, by quarter | Plan, seats band | Last 8 quarters | Organic upgrade rate, 0.4% in 90 days |
| 2 | Account-level features in the 90 days before each upgrade, and for a random sample of accounts that did not upgrade: seats, sign-on (SSO) attempts, bandwidth, number of distinct company domains, admin actions | One row per account, **pseudonymised ID** | Same | Eligibility: 2% of the base |
| 3 | First-year contract value of past upgrades, as a share of average Enterprise ARPU | Plan before upgrade | Last 8 quarters | Entry contract: 50% |
| 4 | Revenue retained in year two from accounts that upgraded | Cohort | Cohorts old enough | Retention: 90% |

And from the Enterprise sales lead, not the data team: how many extra deals the team could close in a half-year
without hiring, and the fully loaded cost of one account executive.

## How it will be handled

- Item 2 is stored in [location], read by [names], deleted on [date]. No direct identifiers, no free text.
- Results are reported in aggregate. The eligibility score is checked on a later quarter it was not built on.

## Not needed

Names, emails, payment details, content of videos, support tickets.
