"""
How much the case depends on its assumptions. The sensitivity table in business_case.py moves one driver at a
time; a buyer's question is what happens when several are wrong together, and whether the test still works if
they are.

    linear_npv()    NPV at no uplift and at an uplift of 1: value is a straight line between them (decision D4)
    joint()         the six drivers other than the uplift drawn at once from their low-base-high ranges, the uplift
                    held at plan: the chance the bet pays and the spread of its value
    bar()           the break-even uplift across the same draws, and how often the chosen test can still see it
    shifted_bar()   the break-even and the first feasible test design at each driver's low and high value
    horizon()       value and break-even over three and five years at three discount rates

Draws are triangular on the sensitivity ranges in config.py and independent of each other: a stated simplification,
not a claim that the drivers are unrelated. The uplift is not drawn. It is the one number the test exists to measure,
and its uncertainty is handled with explicit priors in experiment.value_of_information(); a triangular draw on its
sensitivity range would quietly add an optimistic prior (mean above plan). Deterministic from config.ROBUSTNESS["seed"].
"""
import random

import pandas as pd

import business_case
import config as C
import experiment


def linear_npv(bet: dict) -> tuple[float, float]:
    """NPV at uplift 0 and at uplift 1. With the team hired to plan, cost does not move with the uplift, so
    npv(u) = n0 + u * (n1 - n0) exactly; tests/test_robustness.py checks it against the model."""
    return business_case.model({**bet, "uplift": 0.0})["npv"], business_case.model({**bet, "uplift": 1.0})["npv"]


def breakeven_linear(n0: float, n1: float) -> float:
    return -n0 / (n1 - n0)


def draws(n: int | None = None, seed: int | None = None) -> list[dict]:
    """n sets of assumptions, each driver triangular on (low, base, high)."""
    n = C.ROBUSTNESS["draws"] if n is None else n
    rng = random.Random(C.ROBUSTNESS["seed"] if seed is None else seed)
    out = []
    for _ in range(n):
        b = dict(C.BET)
        for field, (low, high) in C.SENSITIVITY.items():
            if field != "uplift":
                b[field] = rng.triangular(low, high, C.BET[field])
        b["upgrades_per_ae"] = round(b["upgrades_per_ae"])       # a person closes whole deals
        out.append(b)
    return out


def _lines(sample: list[dict]) -> pd.DataFrame:
    rows = []
    for b in sample:
        n0, n1 = linear_npv(b)
        rows.append({"eligible": business_case.eligible_accounts(b), "n0": n0, "n1": n1})
    return pd.DataFrame(rows)


def _summary(label: str, npv: pd.Series) -> dict:
    q = npv.quantile([0.05, 0.5, 0.95])
    return {"scenario": label, "draws": len(npv), "p_npv_positive": float((npv > 0).mean()),
            "npv_p5": q.iloc[0], "npv_median": q.iloc[1], "npv_p95": q.iloc[2], "npv_mean": float(npv.mean())}


def joint(lines: pd.DataFrame | None = None) -> pd.DataFrame:
    lines = _lines(draws()) if lines is None else lines
    at_plan = lines["n0"] + C.BET["uplift"] * (lines["n1"] - lines["n0"])
    return pd.DataFrame([_summary("Uplift at plan, the other six drivers uncertain", at_plan)])


def _feasible_180(be: float, eligible: float) -> bool:
    """The design the memo chooses: 180 days, one-sided, on the eligible base."""
    window = 180
    p0 = C.TEST["baseline_upgrade_rate"] * window / 90
    p1 = p0 + experiment.per_window(be, window)
    return 2 * experiment.sample_size(p0, p1, one_sided=True) <= eligible


def bar(lines: pd.DataFrame | None = None) -> pd.DataFrame:
    lines = _lines(draws()) if lines is None else lines
    be = pd.Series([breakeven_linear(r.n0, r.n1) for r in lines.itertuples()])
    ok = pd.Series([_feasible_180(b, e) for b, e in zip(be, lines["eligible"], strict=True)])
    q = be.quantile([0.05, 0.5, 0.95])
    # where the test cannot see the bar, is that because the bar is low (the bet pays easily) or high?
    blind = be[~ok]
    return pd.DataFrame([{"draws": len(be), "breakeven_p5": q.iloc[0], "breakeven_median": q.iloc[1],
                          "breakeven_p95": q.iloc[2], "share_above_plan": float((be > C.BET["planned_uplift"]).mean()),
                          "share_180_day_test_feasible": float(ok.mean()),
                          "share_of_infeasible_with_bar_below_base": float((blind < business_case.breakeven()).mean())
                          if len(blind) else 0.0}])


def shifted_bar() -> pd.DataFrame:
    """One driver at a time again, but asking what the test needs rather than what the bet is worth. The uplift
    itself is left out: the break-even is the uplift, so it cannot depend on it."""
    rows = []
    for field, (low, high) in C.SENSITIVITY.items():
        if field == "uplift":
            continue
        for label, v in (("low", low), ("high", high)):
            b = {**C.BET, field: v}
            be = breakeven_linear(*linear_npv(b))
            d = experiment.designs(b)
            ok = d[d["feasible"]]
            rows.append({"driver": field, "case": label, "value": v, "breakeven": be,
                         "first_feasible_design": ok.iloc[0]["design"] if len(ok) else "none of the four"})
    return pd.DataFrame(rows)


def horizon() -> pd.DataFrame:
    rows = []
    for years in (3, 5):
        for rate in (0.08, 0.10, 0.12):
            b = {**C.BET, "years": years, "discount_rate": rate}
            n0, n1 = linear_npv(b)
            rows.append({"years": years, "discount_rate": rate, "npv_at_plan": n0 + C.BET["uplift"] * (n1 - n0),
                         "breakeven": breakeven_linear(n0, n1)})
    return pd.DataFrame(rows)


def run() -> dict:
    lines = _lines(draws())
    return {"joint": joint(lines), "bar": bar(lines), "shifted_bar": shifted_bar(), "horizon": horizon()}


def write(r: dict) -> None:
    """Rounded to six significant figures so the committed files are identical on every platform."""
    for name, df in r.items():
        df.to_csv(C.REPORT / f"robustness_{name}.csv", index=False, float_format="%.6g", lineterminator="\n")


if __name__ == "__main__":
    pd.set_option("display.width", 200)
    for k, v in run().items():
        print(k)
        print(v)
