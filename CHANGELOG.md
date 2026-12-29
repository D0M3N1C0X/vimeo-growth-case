# Changelog

What changed in the case and why, newest first. Figures quoted are the ones the pipeline produced at the time.

## [Unreleased]

- **A tool for any subscription service** (`web/tool/`, published at `/tool/`): a company brings its subscribers and revenue
  per plan, or types three figures, and gets the memo's method on its own numbers: volume and price, three levers on one
  scale, the value of an upgrade programme, its break-even, the test that settles it and the reading of its result. Word
  documents, an Excel model with live formulas, a password-protected working file. English and Italian. See
  [docs/tool.md](docs/tool.md).
- `src/service.py` is its reference and gives the memo's figures back with Vimeo's numbers. Two options are new in
  `src/business_case.py`, and neither moves a published figure: a plan sold without a sales team, and a yearly retention
  for the old plan given up.
- The interactive model moved from `web/` to `web/model/`; its address and its old links are unchanged.
- **The memo's opening question** said Self-Serve had lost subscribers "every quarter for three years". The filings used here
  give year-end counts to 2024 and quarters from 2024 on, so it now says every year since 2021, which they show.
- Section 5 says why the test scales a bet at plan 82% of the time there and 78% in section 4: two sets of simulated tests.

## [1.1.0] - 2026-12-21

Gathers the two December sections below.

- **On a phone**: the memo and the model were wider than the screen; now only the tables and charts scroll. The model's
  security policy also blocked an inline handler, now moved to `web/app.js`.
- **For contributors and first-time readers**: a status line in the README that says how far the project has been
  tested, [CONTRIBUTING.md](CONTRIBUTING.md), issue forms and a pull request template.

## December 2026: the model in the portfolio's design, English and Italian

- **The interactive model** (`web/`, published at `/model/`) now uses the design shared by the portfolio's other
  tools (light and dark, 44px targets, the same cards, tables and language switch) and speaks English and Italian:
  labels, hints, the verdict, the test designs and the three-year table, numbers written the Italian way. The
  page's code moved to `web/app.js`; the formulas in `web/model.js` are unchanged and still checked against Python.
- `tests/js/check_i18n.mjs`, run by the tests: both languages carry every text with the same placeholders, every
  slider has a label, and each test design in `model.js` has one.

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
