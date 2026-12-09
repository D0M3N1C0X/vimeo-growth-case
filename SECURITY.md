# Security

**vimeo-growth-case** is a portfolio project: an outside-in business analysis of Vimeo from its public SEC filings,
with a memo, a workbook and an interactive model in the browser. It holds no personal data and runs no service.

## Reporting a problem

Please report it privately, not as a public issue:
**[Report a vulnerability](https://github.com/D0M3N1C0X/vimeo-growth-case/security/advisories/new)** (the *Security* tab).
Say what you ran and what happened. It is maintained by one person: expect an answer within a week.

## What it is built to withstand

- **The interactive model runs in the page.** It reads only its own `inputs.json` from the same site and sends
  nothing anywhere; the published pages count visits with GoatCounter, without cookies or personal data.
- **The pipeline reads only its own files**: the transcribed filings in `data/`, each value traced to an accession
  number. It makes no network requests.
- **Dependencies are pinned** and the outputs are rebuilt and compared in CI, so a changed package shows up as a
  changed file. CodeQL scans the code and the workflows on every change; Dependabot raises security fixes.

## What it does not try to do

- It is not investment advice and not affiliated with Vimeo or Bending Spoons.
- The test results are simulated: nothing in the repository is a measurement of Vimeo's customers.
