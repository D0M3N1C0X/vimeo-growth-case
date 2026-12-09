"""The one-page brief: rebuilt from the same facts as the memo, rendered from the current HTML, one page long."""
import hashlib
import re

import pandas as pd
import pytest

import build_brief
import build_memo as M
import config as C

DELIV = C.DELIVERABLES


@pytest.fixture(scope="module")
def page(a, bc, ex):
    rb = {k: pd.read_csv(C.REPORT / f"robustness_{k}.csv") for k in ("joint", "bar", "shifted_bar", "horizon")}
    committed = (DELIV / "brief.html").read_text(encoding="utf-8")
    try:
        fresh = build_brief.build(M.facts(a, bc, ex, None), rb)
    finally:
        (DELIV / "brief.html").write_text(committed, encoding="utf-8")
    return committed, fresh


def test_pdf_was_rendered_from_the_current_brief():
    recorded = (DELIV / "brief.pdf.sha256").read_text().split()[0]
    assert recorded == hashlib.sha256((DELIV / "brief.html").read_bytes()).hexdigest(), (
        "deliverables/brief.html changed: run python tools/render_brief.py")


def test_pdf_is_one_page():
    pdf = (DELIV / "brief.pdf").read_bytes()
    assert len(re.findall(rb"/Type\s*/Page(?!s)", pdf)) == 1


def test_brief_is_rebuilt_byte_for_byte(page):
    committed, fresh = page
    assert fresh == committed


def test_brief_carries_the_memo_figures(page, bc):
    committed, _ = page
    memo = (C.REPORT / "memo.md").read_text(encoding="utf-8")
    for figure in (M.usd_m(bc["model"]["npv"] / 1e6), M.pct(bc["breakeven_uplift"], 2), "20,982", "22,558"):
        assert figure in committed and figure in memo, figure
