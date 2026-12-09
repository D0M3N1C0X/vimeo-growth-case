"""The robustness checks: the shortcut they rely on is exact, and the committed files are what the code produces."""
import io

import pandas as pd
import pytest

import business_case
import config as C
import experiment
import robustness


@pytest.fixture(scope="module")
def rb():
    return robustness.run()


@pytest.mark.parametrize("bet", [C.BET, {**C.BET, "retention": 0.8, "entry_acv_share": 0.35},
                                 {**C.BET, "years": 5, "discount_rate": 0.12, "upgrades_per_ae": 25}])
def test_value_is_a_straight_line_in_the_uplift(bet):
    """Decision D4: with the team hired to plan, NPV is linear in the uplift, so two points give every other."""
    n0, n1 = robustness.linear_npv(bet)
    for u in (0.003, 0.0123, 0.05):
        assert business_case.model({**bet, "uplift": u})["npv"] == pytest.approx(n0 + u * (n1 - n0), rel=1e-9)


def test_linear_breakeven_matches_the_bisection():
    assert robustness.breakeven_linear(*robustness.linear_npv(C.BET)) == pytest.approx(
        business_case.breakeven(), rel=1e-9)


def test_draws_stay_inside_their_ranges_and_leave_the_uplift_alone():
    for b in robustness.draws(n=300):
        assert b["uplift"] == C.BET["uplift"]
        for field, (low, high) in C.SENSITIVITY.items():
            if field != "uplift":
                assert low <= b[field] <= high, field


def test_draws_are_reproducible():
    assert robustness.draws(n=50) == robustness.draws(n=50)
    assert robustness.draws(n=50) != robustness.draws(n=50, seed=1)


def test_feasibility_shortcut_agrees_with_the_designs_table():
    d = experiment.designs().set_index("design").loc["180 days, one-sided"]
    assert robustness._feasible_180(business_case.breakeven(), business_case.eligible_accounts()) == bool(d["feasible"])


def test_a_bet_that_loses_at_plan_is_one_whose_bar_is_above_plan(rb):
    assert rb["joint"].iloc[0]["p_npv_positive"] == pytest.approx(1 - rb["bar"].iloc[0]["share_above_plan"])


def test_higher_costs_raise_the_bar_and_better_economics_lower_it(rb):
    sb = rb["shifted_bar"].set_index(["driver", "case"])["breakeven"]
    base = business_case.breakeven()
    assert sb[("outreach_cost", "high")] > base > sb[("outreach_cost", "low")]
    assert sb[("entry_acv_share", "low")] > base > sb[("entry_acv_share", "high")]
    assert "uplift" not in rb["shifted_bar"]["driver"].values


def test_base_case_row_of_the_horizon_table_is_the_memo_case(rb):
    h = rb["horizon"].set_index(["years", "discount_rate"]).loc[(3, 0.10)]
    assert h["npv_at_plan"] == pytest.approx(business_case.model()["npv"], rel=1e-9)


def test_committed_files_are_current(rb):
    for name, df in rb.items():
        committed = pd.read_csv(C.REPORT / f"robustness_{name}.csv")
        fresh = pd.read_csv(io.StringIO(df.to_csv(index=False, float_format="%.6g")))
        pd.testing.assert_frame_equal(committed, fresh, check_dtype=False)
