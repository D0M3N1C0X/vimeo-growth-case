# The upgrade case tool

[Open it](https://d0m3n1c0x.github.io/vimeo-growth-case/tool/). It applies the memo's method to any service people
subscribe to. It speaks English and Italian, works on a phone, and opens again without a connection. The numbers stay
in the browser: there is no server to send them to.

## What goes in

An Excel or CSV file with one row per plan and period ([template](https://d0m3n1c0x.github.io/vimeo-growth-case/tool/template.csv)):

| Column | Needed | Notes |
|---|---|---|
| Period | yes | A year, a quarter or a month, as people write them: `2026`, `Q3 2026`, `2026-07`, `luglio 2026`, `31/07/2026` |
| Plan | yes | A line without subscribers, such as add-ons, counts in revenue and is not split into volume and price |
| Subscribers | yes | The average or the end of the period, the same choice throughout |
| Revenue | yes | Of that period, before tax, in one currency |
| Cancelled, moved up | no | Used to suggest two settings of the test |

Column names are recognised in both languages and can be corrected by hand. Total lines are left out. A row that cannot
be read stops the reading and is listed with its line number. Without a file, three typed figures are enough: subscribers
on the starting plan, and revenue per subscriber on each of the two plans.

## What comes out

| Section | Question | Same as in the memo |
|---|---|---|
| Revenue | Did revenue move because of subscribers or because of price? What would a price rise or fewer cancellations bring, beside the upgrades? | Section 1; the three levers are new |
| The bet | What is an upgrade programme worth, what does it take to pay for itself, which assumption matters most? | Sections 3 and 6 |
| The test | How many subscribers and days does it take to know, and how often is the rule right? | Section 4 |
| Result | Scale, improve, stop or do not scale? | Section 4 |
| Documents | The case, the test plan and the decision in Word; the model in Excel, with live formulas | |

## How it is calculated

`src/service.py` is the reference and reuses the memo's functions; `web/tool/engine.js` is its twin in the browser.

- **Volume and price**: volume is the change in subscribers at the mean revenue per subscriber, price is the change in
  revenue per subscriber at the mean number of subscribers. A plan that starts or ends in the period is all volume.
- **Value**: eligible subscribers × extra upgrades × (revenue on the higher plan − the old plan given up) × margin, less
  the sales team, the contact cost and the set-up. The first year counts half. The team is hired for the planned uplift.
- **The old plan given up**: the memo counts it as lost for good (decision D5). Here a yearly retention can be set, because
  on a cheap plan many of those people would have left anyway. At 100% the memo's choice comes back.
- **Break-even**: value is a straight line in the uplift, so the bar comes from two points. With no costs committed any
  uplift pays; when the higher plan brings in less than the old one, none does. The page says so instead of giving a number.
- **All assumptions at once**: 2,000 draws, each assumption triangular between its low and high, the uplift held at its value.
- **Test size**: two proportions, sized on the break-even. The rule's error rates come from the normal approximation; a test
  checks them against 600 simulated trials.

**The starting estimates are placeholders.** For a plan sold by a team they are the memo's assumptions about Vimeo; for a
plan sold inside the product they belong to an invented app. The page counts how many are still estimates and the Word
note marks each one, so that nobody mistakes them for the company's own figures.

## What it does not do

- It does not model competitors, the market, or the effect of a price change on new subscribers.
- The eligible group and the uplift are the same every year. Novelty wears off: keep a group without the programme.
- One starting plan and one higher plan at a time.
- It has never been used with a real company's file. The two examples are Vimeo's public figures and an invented app.

## How it is checked

- With Vimeo's numbers the tool gives the memo's results: value, break-even, sensitivity, draws and test design.
- The browser's arithmetic matches Python on 4,042 figures across 42 services.
- LibreOffice recalculates every formula of twelve workbooks, and again after four assumptions are changed.
- A real browser goes through every section in both languages, on a computer and a phone, light and dark, with an
  accessibility check on each; no request leaves the site and no chart text is cut or overlaps.
