"""
What the tool in web/tool/ starts from, and the vectors its JavaScript is tested against.

    web/tool/tool.json           default assumptions and ranges, and the two examples
    web/tool/example_vimeo.csv   Vimeo's own quarters, from data/operating_metrics.csv
    web/tool/example_app.csv     an invented consumer app: two plans, two years of months, no sales team
    web/tool/template.csv        the columns, with invented figures to overwrite
    tests/fixtures/service_vectors.json   random services, each computed here by src/service.py
"""
import csv
import json
import random

import analysis
import config as C
import experiment
import service as S

TOOL = C.ROOT / "web" / "tool"
VECTORS = C.ROOT / "tests" / "fixtures" / "service_vectors.json"
COLUMNS = ["period", "plan", "subscribers", "revenue", "cancelled", "upgraded"]
TEST = {k: C.TEST[k] for k in ("alpha", "power", "baseline_upgrade_rate", "guardrail_churn", "guardrail_margin")}
LEVER = {"price_rise": 0.05, "price_loss": 0.02, "points_kept": 0.01}
# The invented app: upgrades happen in the product, so there is no sales team and no contract to grow into.
APP = {
    "bet": {**C.BET, "eligible_share": 0.25, "uplift": 0.04, "planned_uplift": 0.04, "entry_acv_share": 0.95,
            "retention": 0.72, "base_retention": 0.66, "sales_team": False, "ae_cost": 0, "outreach_cost": 0.6, "gross_margin": 0.68,
            "build_cost": 60_000},
    "ranges": {"eligible_share": [0.15, 0.35], "uplift": [0.015, 0.06], "entry_acv_share": [0.8, 1.0],
               "retention": [0.6, 0.82], "upgrades_per_ae": [20, 60], "outreach_cost": [0.3, 1.2],
               "gross_margin": [0.6, 0.74]},
    "test": {**TEST, "baseline_upgrade_rate": 0.012, "guardrail_churn": 0.11, "guardrail_margin": 0.01,
             "one_sided": True},
    "lever": {**LEVER, "price_loss": 0.03},
    "window": 90, "counts": {"control": [25310, 305, 2803], "treatment": [25361, 589, 2832]},
}


def write_csv(path, rows: list[list]) -> None:
    with path.open("w", encoding="utf-8", newline="") as f:
        csv.writer(f, lineterminator="\n").writerows(rows)


def vimeo_rows() -> list[dict]:
    m = analysis.metrics()
    m = m[m["basis"] == "2025"]
    out = []
    for period in sorted(m["period"].unique()):
        for plan in ("Self-Serve", "Vimeo Enterprise", "OTT", "Add-Ons", "Other"):
            r = m[(m["period"] == period) & (m["segment"] == plan)].set_index("metric")["value"]
            subs = round(r["avg_subscribers_k"] * 1000) if "avg_subscribers_k" in r else None
            out.append({"period": period, "plan": plan, "subscribers": subs, "revenue": round(r["revenue_k"] * 1000)})
    return out


def app_rows() -> list[list]:
    """Twenty-four months of an app that does not exist: the base plan stops growing while its price holds revenue."""
    rng = random.Random(41)
    basic, premium, rows = 212_000.0, 19_500.0, []
    for i in range(24):
        price_b, price_p = (7.99 if i < 14 else 8.99), 13.99
        leave_b = basic * (0.034 + (0.012 if i in (14, 15) else 0)) * rng.uniform(0.95, 1.05)
        leave_p, up = premium * 0.027 * rng.uniform(0.95, 1.05), basic * 0.0031 * rng.uniform(0.92, 1.08)
        joined = (9_300 - 145 * i) * rng.uniform(0.95, 1.05)
        end_b, end_p = basic - leave_b - up + joined, premium - leave_p + up
        period = f"{2025 + i // 12}-{i % 12 + 1:02d}"
        for plan, a, b, price, left, moved in (("Basic", basic, end_b, price_b, leave_b, round(up)),
                                               ("Premium", premium, end_p, price_p, leave_p, "")):
            average = round((a + b) / 2)
            # part of the subscribers pays yearly at a discount, so revenue is below the list price
            rows.append([period, plan, average, round(average * price * 0.93), round(left), moved])
        basic, premium = end_b, end_p
    return rows


def write_inputs() -> None:
    TOOL.mkdir(parents=True, exist_ok=True)
    bet = {**C.BET, "sales_team": True, "base_retention": 1.0}
    ranges = {k: list(v) for k, v in C.SENSITIVITY.items()}
    test = {**TEST, "one_sided": True}
    base = analysis.baseline()
    vimeo = {"bet": bet, "ranges": ranges, "test": test, "lever": LEVER,
             # the memo starts from subscribers at the end of the quarter, not from the quarter's average
             "base": {k: base[k] for k in ("self_serve_subscribers", "self_serve_arpu", "enterprise_arpu")}}
    # results to try the readout on: Vimeo's from the memo's simulated test, the app's drawn at 4.5% real uplift
    sim = experiment.simulate()
    vimeo["window"], vimeo["counts"] = int(sim["design"]["window_days"]), {
        k: [sim[k]["accounts"], sim[k]["upgrades"], sim[k]["cancellations"]] for k in ("control", "treatment")}
    out = {"defaults": {"bet": bet, "ranges": ranges, "test": test, "lever": LEVER}, "vimeo": vimeo, "app": APP}
    (TOOL / "tool.json").write_text(json.dumps(out, indent=1) + "\n", encoding="utf-8")
    write_csv(TOOL / "example_vimeo.csv", [COLUMNS[:4], *([r["period"], r["plan"], "" if r["subscribers"] is None else
                                                           r["subscribers"], r["revenue"]] for r in vimeo_rows())])
    write_csv(TOOL / "example_app.csv", [COLUMNS, *app_rows()])
    write_csv(TOOL / "template.csv", [COLUMNS, ["2026-Q1", "Basic", 12000, 270000, 610, 40],
                                      ["2026-Q1", "Pro", 900, 81000, 25, ""], ["2026-Q2", "Basic", 12400, 279000, 640, 45],
                                      ["2026-Q2", "Pro", 960, 87400, 28, ""]])


def tidy(x):  # noqa: ANN001, ANN201
    """Ten significant figures and twelve decimals: the last digits of a logarithm differ between machines, and a
    probability of almost zero, left by a subtraction, is made of nothing but those digits."""
    if isinstance(x, float):
        return round(float(f"{x:.10g}"), 12) + 0.0
    if isinstance(x, dict):
        return {k: tidy(v) for k, v in x.items()}
    return [tidy(v) for v in x] if isinstance(x, list | tuple) else x


def answers(base: dict, bet: dict, ranges: dict, test: dict, lever: dict, counts: dict, window: int,
            draws: int) -> dict:
    be = S.breakeven(base, bet)
    return {"npv": S.npv(base, bet), "breakeven": be, "levers": S.levers(base, bet, lever),
            "sensitivity": S.sensitivity(base, bet, ranges), "joint": S.joint(base, bet, ranges, draws),
            "designs": S.designs(base, bet, test),
            "outcomes": S.outcomes(bet["uplift"], be["uplift"] or 0.0, base["self_serve_subscribers"]
                                   * bet["eligible_share"], window, test),
            "readout": S.readout(base, bet, test, counts, window)}


def write_vectors(n: int = 40, seed: int = 11) -> int:
    rng = random.Random(seed)
    cases = []
    for i in range(n):
        base = {"self_serve_subscribers": round(10 ** rng.uniform(3, 6.7)),
                "self_serve_arpu": round(10 ** rng.uniform(0.7, 3), 2)}
        base["enterprise_arpu"] = round(base["self_serve_arpu"] * 10 ** rng.uniform(0.1, 2.2), 2)
        planned = round(rng.uniform(0.002, 0.12), 4)
        bet = {"eligible_share": round(rng.uniform(0.01, 0.6), 3), "uplift": round(rng.uniform(0, 0.12), 4),
               "planned_uplift": planned, "entry_acv_share": round(rng.uniform(0.2, 1), 2),
               "retention": round(rng.uniform(0.4, 1.15), 2), "cannibalised_self_serve": rng.random() < 0.8,
               "ae_cost": round(rng.uniform(4e4, 2.5e5)), "upgrades_per_ae": rng.randint(10, 400),
               "outreach_cost": round(rng.uniform(0, 40), 2) if rng.random() < 0.9 else 0,
               "gross_margin": round(rng.uniform(0.3, 0.9), 2), "build_cost": round(rng.uniform(0, 5e5)) if i % 9 else 0,
               "years": rng.randint(1, 5), "base_retention": round(rng.uniform(0.4, 1), 2), "discount_rate": round(rng.uniform(0, 0.2), 3), "sales_team": i % 3 != 0}
        ranges = {f: [bet[f] * rng.uniform(0.4, 1), bet[f] * rng.uniform(1, 1.6)] for f in S.DRIVERS}
        test = {"alpha": rng.choice([0.05, 0.1]), "power": rng.choice([0.8, 0.9]), "one_sided": rng.random() < 0.7,
                "baseline_upgrade_rate": round(rng.uniform(0.0005, 0.06), 4),
                "guardrail_churn": round(rng.uniform(0.01, 0.2), 3), "guardrail_margin": round(rng.uniform(0.002, 0.02), 4)}
        lever = {"price_rise": round(rng.uniform(0, 0.2), 3), "price_loss": round(rng.uniform(0, 0.1), 3),
                 "points_kept": round(rng.uniform(0, 0.05), 3)}
        window, size = rng.choice(S.WINDOWS), rng.randint(200, 30000)
        rate = test["baseline_upgrade_rate"] * window / 90
        guarded = rng.random() < 0.6
        arm = lambda extra, size=size, rate=rate, guarded=guarded: [
            size + (rng.randint(-60, 60) if size > 1000 else 0), round(size * min(rate * extra, 0.9)),
            round(size * rng.uniform(0.02, 0.05)) if guarded else None]
        counts = {"control": arm(1), "treatment": arm(rng.uniform(0.8, 2.2))}
        given = {"base": base, "bet": bet, "ranges": ranges, "test": test, "lever": lever, "counts": counts,
                 "window": window, "draws": 60}
        cases.append({**given, "expected": tidy(answers(**given))})
    # the two examples, with the draws the page uses
    rows = [dict(zip(COLUMNS, r, strict=True)) for r in app_rows()]
    for name, base, x in (("vimeo", analysis.baseline(), {"bet": {**C.BET, "sales_team": True},
                                                          "ranges": {k: list(v) for k, v in C.SENSITIVITY.items()},
                                                          "test": {**TEST, "one_sided": True}, "lever": LEVER}),
                          ("app", S.start(rows, "2026-12", 1, "Basic", "Premium"), APP)):
        base = {k: base[k] for k in ("self_serve_subscribers", "self_serve_arpu", "enterprise_arpu")}
        given = {"base": base, **{k: x[k] for k in ("bet", "ranges", "test", "lever")}, "window": 180, "draws": C.ROBUSTNESS["draws"],
                 "counts": {"control": [11279, 92, 676], "treatment": [11279, 139, 690]}}
        cases.append({"name": name, **given, "expected": tidy(answers(**given))})
    bridges = [{"rows": r, "from": a, "to": b, "expected": tidy(S.bridge(r, a, b))} for r, a, b in (
        (vimeo_rows(), "2024Q3", "2025Q3"), (rows, "2025-12", "2026-12"),
        ([*rows[:4], {"plan": "New", "period": "2025-02", "subscribers": 5, "revenue": 60}], "2025-01", "2025-02"))]
    VECTORS.write_text(json.dumps({"cases": cases, "bridges": bridges}, indent=None, separators=(",", ":")) + "\n",
                       encoding="utf-8")
    return len(cases)


def main() -> None:
    write_inputs()
    print(f"tool -> web/tool/; {write_vectors()} services -> tests/fixtures/service_vectors.json")


if __name__ == "__main__":
    main()
