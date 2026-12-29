<a href="https://d0m3n1c0x.github.io/vimeo-growth-case/model/"><img src="site-assets/cover.svg" alt="Where Vimeo’s next dollar comes from. An Enterprise account pays about 120 times a Self-Serve one." width="100%"></a>

<p align="center">
  <a href="https://d0m3n1c0x.github.io/vimeo-growth-case/tool/"><b>Use it on your own service</b></a> ·
  <a href="https://d0m3n1c0x.github.io/vimeo-growth-case/model/">Vimeo model</a> ·
  <a href="https://d0m3n1c0x.github.io/vimeo-growth-case/">Read the memo</a> ·
  <a href="https://github.com/D0M3N1C0X/vimeo-growth-case/raw/main/deliverables/vimeo_upgrade_case.xlsx">Excel model</a> ·
  <a href="deliverables/brief.pdf">One-page brief (PDF)</a>
</p>

<p align="center">
  <a href="https://github.com/D0M3N1C0X/vimeo-growth-case/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/D0M3N1C0X/vimeo-growth-case/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="Python 3.12+" src="https://img.shields.io/badge/python-3.12%2B-0071e3">
  <img alt="Data: SEC filings" src="https://img.shields.io/badge/data-SEC%20filings-5e5ce6">
  <img alt="MIT licence" src="https://img.shields.io/badge/licence-MIT-6e6e73">
</p>

<!-- portfolio-status:start · generated from d0m3n1c0x.github.io/map/portfolio.json by tools/map.py; edit there, not here -->
> **Status: public-data study.** The inputs are SEC filings and the workbook matches Python. The business case rests on labelled assumptions that no Vimeo data has tested. Last checked: 21 December 2026.
<!-- portfolio-status:end -->

## Why this matters

When a company changes hands, the first question is where the next dollar of revenue will come from, and the honest
answer starts from what the filings already show. This is an **outside-in business analysis of Vimeo** from its SEC
filings (2021 to Q3 2025): what is driving revenue, three places growth could come from, a **business case** for the
most promising one, and the **experiment** that would decide it before anyone is hired for it.

> **Public data, labelled assumptions, simulated test.** Figures come from Vimeo's 10-K and 10-Q filings,
> each traced to its accession number. The business case rests on assumptions listed in
> [docs/assumptions.md](docs/assumptions.md); the test results are simulated. Bending Spoons completed its
> acquisition of Vimeo on 24 November 2025, so the Q3 2025 10-Q is the last quarterly report: the case reads
> the business as it stood at the handover. Not affiliated with Vimeo or Bending Spoons. Not investment advice.

## The answer

| | |
|---|---|
| **Self-Serve runs on price.** Subscribers fell 21% from 2021 to 2024 while ARPU rose 9%; in 2025 subscribers are down 11% a year in every quarter and ARPU growth has reached +13%. | **Enterprise carried the growth, and it is slowing.** Revenue went from $23.2M to $83.2M in three years, but bookings fell 2% in Q3 2025. |
| **The lever is between the two.** An Enterprise account pays about 120 times a Self-Serve one, and Vimeo's filings say Enterprise is often an upgrade from Self-Serve. | **The bet pays above 0.68% upgrades a year** per eligible account. The plan's 1% is a judgement, the unknown the test measures: at 1%, $2.2M net present value. A 180-day one-sided test on 20,982 of the 22,558 eligible accounts can tell. |

<img alt="Volume and price" src="report/figures/02_bridge.svg" width="100%">

## Use it on your own service

The same method, for anything people subscribe to: software, media, an app, a gym. Bring an Excel or CSV file with
subscribers and revenue per plan, or type three numbers, and the page answers in order:

1. **What moved revenue**, subscribers or price, plan by plan.
2. **What moving people to a higher plan is worth**, how many upgrades pay for it, and which assumption matters most.
3. **How many subscribers and days a test needs**, and how often its rule would be wrong.
4. **What the finished test says**: scale, improve, stop or do not scale.

It ends with the case, the test plan and the decision record in Word and a workbook with live formulas in Excel. English
and Italian, on a computer or a phone, and the numbers never leave the browser. Two examples are ready to open: Vimeo's
filings, which give the memo's results back, and an invented app that sells upgrades inside the product.

<p align="center"><a href="https://d0m3n1c0x.github.io/vimeo-growth-case/tool/"><img alt="The upgrade case tool with Vimeo's numbers: value over three years, break-even, value against the real uplift and the assumptions that matter most." src="site-assets/upgrade-case.webp" width="100%"></a></p>

[How it is calculated, and what it does not do](docs/tool.md). It has not been tried on a real company's file yet.

## Move the assumptions yourself

The interactive model puts the business case in the browser: move the upgrade uplift, the size of the first
Enterprise deal, retention or the sales capacity and watch the net present value, the break-even and the verdict
change, with the sample sizes the test designs would need. Its JavaScript is checked against the Python model in CI.

<p align="center"><a href="https://d0m3n1c0x.github.io/vimeo-growth-case/model/"><img alt="The interactive model: the upgrade rate moves through break-even and the verdict flips." src="site-assets/tool.webp" width="100%"></a></p>

## Understand, ideate, execute, optimise

| Step | Question | Where |
|---|---|---|
| **Understand** | What is driving revenue, by category? Each category's revenue change split into a **volume** effect (subscribers) and a **price** effect (ARPU), annual 2021–2024 and quarterly 2025. | [memo §1](report/memo.md), `src/analysis.py`, sheets *Bridge* and *Segments* |
| **Ideate** | Where can growth come from? Three bets, sized from the filings: more price, Self-Serve to Enterprise routing, the Add-Ons decline. | [memo §2](report/memo.md) |
| **Execute** | Is the best bet worth it? A three-year **business case** with fixed sales capacity, its **break-even uplift** in closed form, and a sensitivity table. | [memo §3](report/memo.md), `src/business_case.py`, sheets *Business case* and *Sensitivity* |
| **Decide** | Is the test even worth running? Each option's expected value under a sceptical and an optimistic prior: the test is worth $0.57M if you doubt the bet, and not worth its cost if you already believe it. | [memo §5](report/memo.md), sheet *Value of test* |
| **Optimise** | How would we know? **Sample sizes** for four test designs against the accounts available, a **decision rule** with its error rates over 200 simulated tests, and a readout sheet to paste real counts into. | [memo §4](report/memo.md), `src/experiment.py`, sheets *Test design* and *Test readout* |
| **Stress-test** | What if several assumptions are wrong at once? The six drivers other than the uplift drawn together 2,000 times: at plan the bet pays in **87% of draws**, and the test that decides it can still see the break-even in **78%**. Where it cannot, the economics are usually better, not worse. | [memo §6](report/memo.md), `src/robustness.py` |

## Built to be checked

- **The tool gives the memo back.** With Vimeo's numbers it reproduces the value, the break-even, the draws and the test
  design. Its JavaScript matches Python on 4,042 figures across 42 services, and LibreOffice recalculates every formula
  of the workbooks it writes.
- **Every figure is traced.** Financials come from the SEC's XBRL facts; subscriber metrics are transcribed
  from each filing's MD&A, with accession numbers in [data/](data/).
- **The transcription is checked.** Categories add up to reported revenue to the dollar in all 10 periods,
  and ARPU × average subscribers reproduces each category's revenue within 2%.
- **Two bases are never joined.** Vimeo regrouped its categories in 2025; annual and quarterly series stay apart.
- **Two engines, one answer.** The Excel model recomputes everything with live formulas and is checked
  against Python on **209 values**; CI recalculates it with LibreOffice, through
  [excel-twin](https://github.com/D0M3N1C0X/excel-twin), a small library shared by the portfolio. The break-even uplift is a closed
  formula in Excel and a numerical search in Python, and the two must agree.
- **Three engines, one answer.** The interactive model's JavaScript is checked against Python on 1,200 values
  from 40 random scenarios in CI, including sample sizes to the unit: it uses the same inverse-normal algorithm.
- **The shortcut is tested too.** The robustness checks read the break-even off a straight line, which is exact
  only because the sales team is hired to plan; a test checks the line against the full model on three sets of
  assumptions before 2,000 draws rely on it.
- **The tests caught real mistakes**, including a leap-year quarter that leaked into the residual of the bridge.

## For the team that would run it

- **[Methodology](docs/methodology.md)**: every formula in pipeline order, with the function that computes it.
- **[Playbook](docs/playbook.md)**: from this memo to a decision in about seven months: who does what, which
  assumption each measurement replaces, how to run the test and what usually goes wrong.
- **[Templates](templates/)**: the data request, the pre-registration signed before assignment, and the readout
  and decision record. They fit any subscription business with a self-serve and a sales-led tier; the
  [tool](https://d0m3n1c0x.github.io/vimeo-growth-case/tool/) writes the test plan and the decision record already filled in.
- **[One-page brief](deliverables/brief.pdf)**: the decision for the meeting, built from the memo's own figures.
- **[Changelog](CHANGELOG.md)** and **[security policy](SECURITY.md)**.

## Limits

- **Outside in.** No access to Vimeo's data: the organic upgrade rate, the signals that predict an upgrade and
  sales capacity are assumptions, and the memo lists them as the first things to measure.
- **ARPU is rounded** to the dollar and Enterprise subscribers to the hundred in the filings; the bridge shows
  the residual this leaves.
- **Correlation, not cause**, for advertising and Self-Serve subscribers: three yearly points.

<details>
<summary><b>For engineers: how to run it, what is inside</b></summary>

```bash
python3 -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
python src/run_all.py          # about half a minute
pip install -r requirements-dev.txt && pytest
ruff check .                   # the lint CI runs; rules in pyproject.toml
```

Every function in `src/` declares what it returns, CI lints the code and measures test coverage, and
[docs/decisions.md](docs/decisions.md) records each choice of method with the alternative it replaced.

```
├── data/
│   ├── sec_financials.csv     P&L lines from XBRL, one accession number per value
│   ├── operating_metrics.csv  subscribers, ARPU, bookings, revenue by category, from each MD&A
│   └── SOURCES.md             where every file comes from and how it is checked
├── src/
│   ├── config.py              every assumption in one place
│   ├── analysis.py            transcription checks, P&L, volume and price bridge, trends
│   ├── business_case.py       three-year case, break-even uplift, sensitivity
│   ├── experiment.py          sample sizes, simulated test, decision rule and its error rates
│   ├── service.py             the same method for any subscription service: the tool's reference
│   ├── robustness.py          every driver wrong at once, the bar the test must see, the horizon
│   ├── build_workbook.py      the Excel model and its reconciliation sheet
│   ├── build_memo.py          the memo and its figures
│   ├── build_brief.py         the one-page brief, from the memo's figures
│   ├── build_web.py           inputs and JavaScript test vectors for the interactive model
│   ├── build_tool.py          the tool's examples, template and JavaScript test vectors
│   └── run_all.py             the whole case
├── deliverables/              the workbook and the one-page brief (HTML and PDF)
├── report/                    the memo, its HTML page, figures and robustness tables
├── web/
│   ├── tool/                  the tool for any subscription service (published at /tool/)
│   ├── model/                 the interactive model of the Vimeo case (published at /model/)
│   └── design/                modules shared by the portfolio's tools; the originals are in the site's repository
├── docs/
│   ├── methodology.md         every formula, in pipeline order
│   ├── tool.md                what the tool takes, gives and leaves out
│   ├── playbook.md            how a team would run the test and decide
│   ├── assumptions.md         every assumption, its value and why
│   ├── decisions.md           each choice of method and the alternative it replaced
│   └── data-dictionary.md     every column, tag, category and metric, kept complete by a test
├── templates/                 data request, pre-registration, readout and decision record
├── tools/render_brief.py      renders the brief to a one-page PDF (needs Playwright; not run in CI)
└── tests/
```

</details>

<!-- portfolio-map:start · generated from d0m3n1c0x.github.io/map/portfolio.json by tools/map.py; edit there, not here -->
## Part of one system

<a href="https://d0m3n1c0x.github.io/map/#map-vimeo-growth-case"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://d0m3n1c0x.github.io/map/img/vimeo-growth-case-dark.svg">
  <img alt="Map of the portfolio with vimeo-growth-case highlighted: takes from excel-twin; gives to nothing, it is where the chain ends." src="https://d0m3n1c0x.github.io/map/img/vimeo-growth-case-light.svg" width="100%">
</picture></a>

**On its own:** Outside-in business analysis of Vimeo from SEC filings: revenue drivers, a business case and the A/B test that would decide it. A tool applies the same method to any subscription service.
**In the system:** The same method outside HR: a live Excel model reconciled with Python through excel-twin.

| | |
|---|---|
| **Takes from** | [excel-twin](https://github.com/D0M3N1C0X/excel-twin) (the check that every Excel figure matches Python) |
| **Gives to** | the reader: it is where the chain ends |

[See the whole map →](https://d0m3n1c0x.github.io/map/) · every arrow checked against the code
<!-- portfolio-map:end -->

## About

Built by **Domenico Perroni**: HR advisory for the Italian market, people analytics and business analysis, based in Kraków.

The published pages count visits with [GoatCounter](https://www.goatcounter.com): no cookies, no personal data.
I build with an AI coding assistant; the question, the method and the checks are mine.
[GitHub profile](https://github.com/D0M3N1C0X) · [LinkedIn](https://www.linkedin.com/in/domenico-perroni)

MIT licensed.
