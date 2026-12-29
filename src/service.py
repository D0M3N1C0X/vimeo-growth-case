"""
The case for any subscription service, not only Vimeo: the reference the tool in web/tool/ is checked against.
It adds no second model. The upgrade bet, the sample sizes and the decision rule are the memo's own functions
(business_case.model, experiment.sample_size, experiment.readout) given another service's numbers;
tests/test_service.py checks that Vimeo's numbers entered here give the memo's figures back.

    bridge()       revenue change between two periods, plan by plan: volume + price, or unsplit without subscribers
    start()        subscribers and yearly revenue per subscriber of the two plans the bet links
    levers()       a price rise, fewer cancellations and the upgrade bet on one scale: gross profit in a full year
    line()         value of the bet at no uplift and at an uplift of 1; value is a straight line between them
    breakeven()    the bar, or the reason there is none
    sensitivity()  value at the low and high of each assumption
    joint()        every assumption but the uplift wrong at once
    designs()      accounts a test needs in windows of 30 to 365 days, and the smallest uplift it can see
    outcomes()     how often the decision rule says what, at a given real uplift
    readout()      the decision from real counts, and what the measured uplift is worth
"""
import math
import random
from statistics import NormalDist

import business_case
import config as C
import experiment

Z = NormalDist()
WINDOWS = (30, 60, 90, 180, 365)
# The assumptions that can be low or high, in the order the draws use them (the memo's order).
DRIVERS = tuple(C.SENSITIVITY)
FEW = 10          # upgrades per group below which the normal approximation is not to be trusted


# ---- What moved revenue ------------------------------------------------------------------------

def bridge(rows: list[dict], p0: str, p1: str) -> list[dict]:
    """One line per plan, in the order they appear. The split is the memo's midpoint one, on revenue per subscriber in
    each period, so volume + price is the whole change. A plan with no subscribers given stays unsplit; one that opens
    or closes between the two periods is all volume, because it has no price to compare."""
    plans = list(dict.fromkeys(r["plan"] for r in rows))
    at = {(r["plan"], r["period"]): r for r in rows}
    out = []
    for plan in plans:
        a, b = at.get((plan, p0)), at.get((plan, p1))
        if a is None and b is None:
            continue
        r0, r1 = a["revenue"] if a else 0.0, b["revenue"] if b else 0.0
        s0, s1 = a["subscribers"] if a else 0.0, b["subscribers"] if b else 0.0
        row = {"plan": plan, "from": r0, "to": r1, "change": r1 - r0, "volume": 0.0, "price": 0.0, "unsplit": 0.0}
        if s0 is None or s1 is None:
            row["unsplit"] = r1 - r0
        elif s0 <= 0 or s1 <= 0:
            row["volume"] = r1 - r0
        else:
            u0, u1 = r0 / s0, r1 / s1
            row["volume"] = (s1 - s0) * (u0 + u1) / 2
            row["price"] = (u1 - u0) * (s0 + s1) / 2
        out.append(row)
    return out


def start(rows: list[dict], period: str, months: int, base_plan: str, target_plan: str) -> dict:
    at = {(r["plan"], r["period"]): r for r in rows}
    b, t = at[base_plan, period], at[target_plan, period]
    return {"self_serve_subscribers": b["subscribers"],
            "self_serve_arpu": b["revenue"] / b["subscribers"] * 12 / months,
            "enterprise_arpu": t["revenue"] / t["subscribers"] * 12 / months}


# ---- Where to look -----------------------------------------------------------------------------

def levers(base: dict, bet: dict, lever: dict) -> dict:
    """What each move adds to gross profit in a full year once it is in place. A price rise has no cost of its own, so
    it all reaches gross profit; the subscribers it can lose before it stops paying follow from the margin alone."""
    subs, arpu, m = base["self_serve_subscribers"], base["self_serve_arpu"], bet["gross_margin"]
    rise, lost, kept = lever["price_rise"], lever["price_loss"], lever["points_kept"]
    c = business_case.model(bet, base)
    y = c["years"].iloc[0]
    given_up = arpu if bet["cannibalised_self_serve"] else 0.0
    return {"price": subs * arpu * ((1 - lost) * (m + rise) - m),
            "price_no_loss": subs * arpu * rise,
            "price_loss_limit": rise / (m + rise) if m + rise > 0 else 0.0,
            "keep": subs * kept * arpu * m,
            "upgrade": c["upgrades"] * (c["acv"] - given_up) * m - y["sales_cost"] - y["outreach_cost"]}


# ---- The bet -----------------------------------------------------------------------------------

def line(base: dict, bet: dict) -> tuple[float, float]:
    """business_case.model's value at uplift 0 and 1, without building its yearly table 4,000 times."""
    eligible = business_case.eligible_accounts(bet, base)
    aes = (math.ceil(eligible * bet["planned_uplift"] / bet["upgrades_per_ae"] - 1e-9)
           if bet.get("sales_team", True) else 0)
    acv = base["enterprise_arpu"] * bet["entry_acv_share"]
    given_up = base["self_serve_arpu"] if bet["cannibalised_self_serve"] else 0.0
    fixed = gain = 0.0
    kept = 0.0                                   # what the cohorts of earlier years still pay
    would = 0.0                                  # and what they would still be paying for the old plan
    for t in range(1, bet["years"] + 1):
        if t > 1:
            kept += bet["retention"] ** (t - 1)
            would += bet.get("base_retention", 1.0) ** (t - 1)
        discount = 1 / (1 + bet["discount_rate"]) ** t
        gain += eligible * (acv * (0.5 + kept) - given_up * (0.5 + would)) * bet["gross_margin"] * discount
        fixed += (aes * bet["ae_cost"] + eligible * bet["outreach_cost"]
                  + (bet["build_cost"] if t == 1 else 0.0)) * discount
    return -fixed, gain - fixed


def breakeven(base: dict, bet: dict) -> dict:
    """at: the bar. free: nothing is spent, so any uplift pays. never: an upgrade is worth less than the plan it
    replaces, or the bar is above one upgrade per account a year."""
    n0, n1 = line(base, bet)
    if n1 <= n0:
        return {"state": "never", "uplift": None}
    if n0 >= 0:
        return {"state": "free", "uplift": 0.0}
    u = -n0 / (n1 - n0)
    return {"state": "at", "uplift": u} if u < 1 else {"state": "never", "uplift": None}


def npv(base: dict, bet: dict) -> float:
    n0, n1 = line(base, bet)
    return n0 + bet["uplift"] * (n1 - n0)


def drivers(bet: dict) -> list[str]:
    return [f for f in DRIVERS if f != "upgrades_per_ae" or bet.get("sales_team", True)]


def sensitivity(base: dict, bet: dict, ranges: dict) -> list[dict]:
    rows = []
    for f in drivers(bet):
        low, high = (npv(base, {**bet, f: v}) for v in ranges[f])
        rows.append({"driver": f, "npv_low": low, "npv_high": high, "swing": abs(high - low)})
    return sorted(rows, key=lambda r: -r["swing"])


def quantile(xs: list[float], q: float) -> float:
    s, at = sorted(xs), (len(xs) - 1) * q
    lo = math.floor(at)
    return s[lo] + (s[min(lo + 1, len(s) - 1)] - s[lo]) * (at - lo)


def joint(base: dict, bet: dict, ranges: dict, draws: int = C.ROBUSTNESS["draws"],
          seed: int = C.ROBUSTNESS["seed"]) -> dict:
    """The memo's robustness check: every assumption but the uplift drawn at once, triangular on low, value, high."""
    rng = random.Random(seed)
    values = []
    for _ in range(draws):
        b = dict(bet)
        for f in drivers(bet):
            if f != "uplift":
                low, high = ranges[f]
                b[f] = rng.triangular(low, high, bet[f]) if high > low else bet[f]
        b["upgrades_per_ae"] = max(1, round(b["upgrades_per_ae"]))
        values.append(npv(base, b))
    return {"draws": draws, "p_positive": sum(v > 0 for v in values) / draws, "p5": quantile(values, 0.05),
            "median": quantile(values, 0.5), "p95": quantile(values, 0.95)}


# ---- The test ----------------------------------------------------------------------------------

def smallest_visible(p0: float, per_arm: float, window: int, test: dict) -> float | None:
    """The smallest yearly uplift this many accounts per group can detect."""
    need = lambda u: experiment.sample_size(p0, min(p0 + u * window / 365, 1.0), test["alpha"], test["power"],
                                            test["one_sided"])
    lo, hi = 0.0, (1 - p0) * 365 / window
    if hi <= 0 or need(hi) > per_arm:
        return None
    for _ in range(60):
        mid = (lo + hi) / 2
        lo, hi = (lo, mid) if mid > 0 and need(mid) <= per_arm else (mid, hi)
    return hi


def designs(base: dict, bet: dict, test: dict) -> list[dict]:
    available = business_case.eligible_accounts(bet, base)
    be = breakeven(base, bet)
    rows = []
    for w in WINDOWS:
        p0 = test["baseline_upgrade_rate"] * w / 90
        per_arm = None
        if be["state"] == "at" and p0 < 1:
            p1 = p0 + be["uplift"] * w / 365
            if p1 < 1:
                per_arm = experiment.sample_size(p0, p1, test["alpha"], test["power"], test["one_sided"])
        rows.append({"window": w, "per_arm": per_arm, "needed": None if per_arm is None else 2 * per_arm,
                     "available": available, "feasible": per_arm is not None and 2 * per_arm <= available,
                     "smallest": smallest_visible(p0, available / 2, w, test) if p0 < 1 else None})
    return rows


def outcomes(uplift: float, breakeven_yearly: float, accounts: float, window: int, test: dict) -> dict:
    """The rule in experiment.readout, by formula instead of by simulated tests; tests/test_service.py holds the two
    together. Upgrades and cancellations are taken as independent."""
    n = accounts / 2
    p0 = test["baseline_upgrade_rate"] * window / 90
    p1 = min(p0 + uplift * window / 365, 1.0)
    se = math.sqrt((p0 * (1 - p0) + p1 * (1 - p1)) / n)
    z = Z.inv_cdf(1 - test["alpha"])
    below = lambda x: Z.cdf((x - (p1 - p0)) / se) if se > 0 else float(x >= p1 - p0)
    stop = below(z * se)
    clears = 1 - below(max(z * se, breakeven_yearly * window / 365))
    k = min(test["guardrail_churn"] * window / 90, 1.0)
    gse = math.sqrt(2 * k * (1 - k) / n)
    safe = Z.cdf(test["guardrail_margin"] * window / 90 / gse - z) if gse > 0 else 1.0
    return {"stop": stop, "scale": clears * safe, "iterate": (1 - stop - clears) * safe,
            "hold": (1 - stop) * (1 - safe)}


DECISIONS = {"Stop: the split": "broken", "Stop or redesign": "stop", "Do not scale": "hold", "Scale": "scale",
             "Iterate": "iterate"}


def readout(base: dict, bet: dict, test: dict, counts: dict, window: int) -> dict:
    """counts: accounts, upgrades and cancellations of each group. Cancellations may be None in both: the guardrail is
    then not checked, and the answer says so."""
    be = breakeven(base, bet)
    bar = be["uplift"] if be["state"] != "never" else math.inf
    guarded = counts["control"][2] is not None and counts["treatment"][2] is not None
    given = {k: [v[0], v[1], v[2] if guarded else 0] for k, v in counts.items()}
    if all(c[1] in (0, c[0]) for c in counts.values()):          # nothing varies: there is no error to measure against
        return {"decision": "none", "few": True, "guarded": guarded}
    r = experiment.readout(given, window, bar, test)
    decision = next(v for k, v in DECISIONS.items() if r["decision"].startswith(k))
    n0, n1 = line(base, bet)
    margin = Z.inv_cdf(1 - test["alpha"]) * r["se"] * 365 / window
    u = r["uplift_yearly_estimate"]
    value = lambda x: n0 + x * (n1 - n0)
    return {"decision": decision, "few": min(counts["control"][1], counts["treatment"][1]) < FEW, "guarded": guarded,
            "control_rate": r["control"]["rate"], "treatment_rate": r["treatment"]["rate"], "srm_p": r["srm_p"],
            "difference": r["difference"], "se": r["se"], "p_one_sided": r["p_one_sided"],
            "lower_bound": r["lower_bound"], "guardrail_difference": r["guardrail_difference"] if guarded else None,
            "guardrail_upper": r["guardrail_upper"] if guarded else None,
            "guardrail_margin": test["guardrail_margin"] * window / 90,
            "uplift": u, "uplift_low": u - margin, "uplift_high": u + margin,
            "npv": value(u), "npv_low": value(u - margin), "npv_high": value(u + margin),
            "organic_90": r["control"]["rate"] * 90 / window}
