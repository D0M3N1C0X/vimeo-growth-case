"""The tool's reference: Vimeo's numbers give the memo back, and the shortcuts agree with the functions they replace."""
import random

import pandas as pd
import pytest

import analysis
import business_case
import config as C
import experiment
import service as S

BASE = analysis.baseline()
TEST = {**C.TEST, "one_sided": True}


def vimeo_rows() -> list[dict]:
    m = analysis.metrics()
    m = m[m["basis"] == "2025"].pivot(index=["period", "segment"], columns="metric", values="value").reset_index()
    return [{"plan": r.segment, "period": r.period, "revenue": r.revenue_k * 1000,
             "subscribers": None if pd.isna(r.avg_subscribers_k) else r.avg_subscribers_k * 1000}
            for r in m.itertuples()]


def test_vimeo_gives_the_memo_back():
    assert S.npv(BASE, C.BET) == pytest.approx(business_case.model()["npv"], rel=1e-12)
    assert S.breakeven(BASE, C.BET)["uplift"] == pytest.approx(business_case.breakeven(), rel=1e-9)
    memo = pd.read_csv(C.REPORT / "robustness_joint.csv").iloc[0]
    j = S.joint(BASE, C.BET, C.SENSITIVITY)
    assert j["p_positive"] == pytest.approx(memo["p_npv_positive"], abs=1e-9)
    for a, b in (("p5", "npv_p5"), ("median", "npv_median"), ("p95", "npv_p95")):
        assert j[a] == pytest.approx(memo[b], rel=1e-5)
    memo_rows = business_case.sensitivity().set_index("driver")
    for r in S.sensitivity(BASE, C.BET, C.SENSITIVITY):
        assert r["npv_low"] == pytest.approx(memo_rows.loc[r["driver"], "npv_low"], rel=1e-9)
        assert r["npv_high"] == pytest.approx(memo_rows.loc[r["driver"], "npv_high"], rel=1e-9)
    d = {r["window"]: r for r in S.designs(BASE, C.BET, TEST)}
    chosen = experiment.chosen_design()
    assert d[180]["per_arm"] == chosen["per_arm"] and d[180]["feasible"] and not d[90]["feasible"]


def test_the_short_form_is_the_model():
    rng = random.Random(5)
    for _ in range(60):
        base = {"self_serve_subscribers": rng.uniform(500, 5e6), "self_serve_arpu": rng.uniform(5, 900),
                "enterprise_arpu": rng.uniform(50, 40000)}
        bet = {**C.BET, "eligible_share": rng.random(), "uplift": rng.random() / 5, "planned_uplift": rng.random() / 10,
               "retention": rng.uniform(0.3, 1.2), "base_retention": rng.uniform(0.3, 1),
               "years": rng.randint(1, 5), "sales_team": rng.random() < 0.5,
               "cannibalised_self_serve": rng.random() < 0.7, "discount_rate": rng.uniform(0, 0.3)}
        assert S.npv(base, bet) == pytest.approx(business_case.model(bet, base)["npv"], rel=1e-9, abs=1e-4)


def test_bridge_adds_up_and_agrees_with_the_memo():
    rows = vimeo_rows()
    b = {r["plan"]: r for r in S.bridge(rows, "2024Q3", "2025Q3")}
    for r in b.values():
        assert r["volume"] + r["price"] + r["unsplit"] == pytest.approx(r["change"], abs=1e-6)
    memo = analysis.bridge()
    m = memo[(memo["from"] == "2024Q3") & (memo["segment"] == "Self-Serve")].iloc[0]
    # the memo reads the rounded ARPU; here revenue is divided by subscribers, so the two differ by the rounding only
    assert b["Self-Serve"]["volume"] / 1e6 == pytest.approx(m["volume"], abs=0.05)
    assert b["Add-Ons"]["unsplit"] == b["Add-Ons"]["change"] != 0


def test_bridge_when_a_plan_opens_or_closes():
    rows = [{"plan": "Old", "period": "a", "subscribers": 10, "revenue": 100.0},
            {"plan": "New", "period": "b", "subscribers": 5, "revenue": 80.0}]
    old, new = S.bridge(rows, "a", "b")
    assert (old["volume"], old["price"], new["volume"], new["price"]) == (-100.0, 0.0, 80.0, 0.0)


def test_price_limit_is_where_the_gain_is_gone():
    lever = {"price_rise": 0.05, "price_loss": 0.0, "points_kept": 0.01}
    limit = S.levers(BASE, C.BET, lever)["price_loss_limit"]
    assert S.levers(BASE, C.BET, {**lever, "price_loss": limit})["price"] == pytest.approx(0, abs=1e-6)


def test_breakeven_states():
    assert S.breakeven(BASE, {**C.BET, "entry_acv_share": 0.001})["state"] == "never"
    free = {**C.BET, "sales_team": False, "outreach_cost": 0, "build_cost": 0}
    assert S.breakeven(BASE, free)["state"] == "free"


@pytest.mark.parametrize("uplift", [0.0, 0.004, 0.0068, 0.010, 0.015])
def test_error_rates_match_simulated_tests(uplift):
    """600 simulated tests, drawn from the binomials the full simulation draws account by account."""
    import numpy as np
    d = experiment.chosen_design()
    be, w = business_case.breakeven(), int(d["window_days"])
    said = S.outcomes(uplift, be, d["available"], w, TEST)
    assert sum(said.values()) == pytest.approx(1)
    rng, n = np.random.default_rng(3), int(d["available"] / 2)
    p0 = TEST["baseline_upgrade_rate"] * w / 90
    seen = {k: 0 for k in said}
    for _ in range(600):
        c = {"control": [n, int(rng.binomial(n, p0)), int(rng.binomial(n, 0.06))],
             "treatment": [n, int(rng.binomial(n, p0 + uplift * w / 365)), int(rng.binomial(n, 0.06))]}
        seen[S.readout(BASE, C.BET, TEST, c, w)["decision"]] += 1
    for k, v in said.items():
        assert seen[k] / 600 == pytest.approx(v, abs=0.06), k


def test_readout_is_the_memos_and_survives_little_data():
    counts = {"control": [11000, 90, 660], "treatment": [11000, 150, 655]}
    memo = experiment.readout(counts, 180, business_case.breakeven())
    r = S.readout(BASE, C.BET, TEST, counts, 180)
    assert memo["decision"].startswith("Scale") and r["decision"] == "scale" and not r["few"]
    assert r["npv"] == pytest.approx(S.npv(BASE, {**C.BET, "uplift": r["uplift"]}))
    none = {"control": [100, 0, None], "treatment": [100, 0, None]}
    assert S.readout(BASE, C.BET, TEST, none, 90)["decision"] == "none"
    broken = {"control": [9000, 90, None], "treatment": [11000, 150, None]}
    r = S.readout(BASE, C.BET, TEST, broken, 90)
    assert r["decision"] == "broken" and not r["guarded"] and r["guardrail_upper"] is None
