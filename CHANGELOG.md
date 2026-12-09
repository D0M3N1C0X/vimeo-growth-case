# Changelog

What changed in the case and why, newest first. Figures quoted are the ones the pipeline produced at the time.

## December 2026: depth for professionals

- **Robustness** (`src/robustness.py`, memo section 6): the six drivers other than the uplift drawn together 2,000
  times; at plan the bet pays in 87% of draws. The break-even moves with them (median 0.76%), and the 180-day test
  can see it in 78% of draws: where it cannot, the economics are usually better, not worse. Value and break-even
  over three and five years at three discount rates.
- **Methodology** (`docs/methodology.md`): every formula in pipeline order, with the function that computes it.
- **Playbook and templates** (`docs/playbook.md`, `templates/`): how a team replaces each assumption with a
  measurement, runs the test and decides, with a data request, a pre-registration and a decision record.
- **One-page brief** (`deliverables/brief.pdf`): the decision for the meeting, built from the memo's own figures.
- **Repository**: security policy, CodeQL on the Python, the JavaScript and the workflows, Dependabot for
  actions and security fixes.

## October 2026

- Accessibility fixes to WCAG 2.2 AA on the memo and the interactive model (24 October).
- Editorial pass: cover, README that leads with why it matters, pages and charts in the portfolio identity (23 October).
- Visits to the published pages counted with GoatCounter, no cookies (14 October).
- Coverage floor in CI; engineering and method standard; the acquisition by Bending Spoons stated (9 October).
- Reconciliation, LibreOffice recalculation and byte-stable files through excel-twin (8 October).
- Value of running the test under two priors (8 October).
- Interactive model, its JavaScript checked against Python in CI (7 October).
- First version: filings traced to accession numbers, volume and price bridge, business case, test design, workbook
  and memo (6 October).
