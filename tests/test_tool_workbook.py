"""The workbook the tool writes: every formula, calculated by LibreOffice, gives the figure the page wrote beside it,
and when an assumption changes the sheet follows src/service.py."""
import json
import shutil
import subprocess

import openpyxl
import pytest

import config as C
import service as S

NODE, OFFICE = shutil.which("node"), shutil.which("soffice")
CASES = ["vimeo", "app", "hand", "team", "never", "free"]
# rows of the assumptions sheet, by the name the English workbook gives them
CHANGES = {"Eligible share of the starting plan": ("eligible_share", 1.3),
           "Upgraded revenue kept, year on year": ("retention", 0.9), "Gross margin": ("gross_margin", 0.95),
           "Contact cost per eligible subscriber": ("outreach_cost", 1.2)}


@pytest.fixture(scope="module")
def books(tmp_path_factory):
    if not NODE or not OFFICE:
        pytest.skip("needs Node.js and LibreOffice")
    d = tmp_path_factory.mktemp("tool")
    subprocess.run([NODE, str(C.ROOT / "tests" / "js" / "check_tool.mjs"), str(d)], check=True, capture_output=True)
    (d / "bare").mkdir()
    for path in sorted(d.glob("*.xlsx")):
        # openpyxl keeps the formulas and drops their stored values, so LibreOffice has to calculate each one
        wb = openpyxl.load_workbook(path)
        wb.save(d / "bare" / path.name)
        if path.stem.endswith("_en"):
            ws = wb.worksheets[1]
            for row in ws.iter_rows(min_row=2):
                if row[0].value in CHANGES:
                    row[1].value *= CHANGES[row[0].value][1]
            wb.save(d / "bare" / f"changed_{path.name}")
    subprocess.run([OFFICE, f"-env:UserInstallation=file://{d}/profile", "--headless",
                    "--convert-to", "xlsx:Calc MS Excel 2007 XML", "--outdir", str(d / "done"),
                    *map(str, sorted((d / "bare").glob("*.xlsx")))], check=True, capture_output=True, timeout=240)
    return d


def test_every_formula_gives_the_figure_beside_it(books):
    checked = 0
    for path in sorted(books.glob("*.xlsx")):
        formulas, page = openpyxl.load_workbook(path), openpyxl.load_workbook(path, data_only=True)
        sheet = openpyxl.load_workbook(books / "done" / path.name, data_only=True)
        for ws in formulas:
            for row in ws.iter_rows():
                for c in row:
                    if c.data_type == "f":
                        want, got = page[ws.title][c.coordinate].value, sheet[ws.title][c.coordinate].value
                        where = f"{path.name} {ws.title}!{c.coordinate} {c.value}"
                        assert got == pytest.approx(want, rel=1e-6, abs=1e-6), where
                        checked += 1
    assert checked > 700


@pytest.mark.parametrize("case", CASES)
def test_the_sheet_follows_a_changed_assumption(books, case):
    known = json.loads((books / "summary.json").read_text())[case]
    bet = dict(known["bet"])
    for key, times in CHANGES.values():
        bet[key] *= times
    ws = openpyxl.load_workbook(books / "done" / f"changed_{case}_en.xlsx", data_only=True).worksheets[0]
    value = {r[0].value: r[1].value for r in ws.iter_rows() if r[0].value}
    npv = next(v for k, v in value.items() if k.startswith("Net present value"))
    assert npv == pytest.approx(S.npv(known["base"], bet), rel=1e-6)
    assert npv != pytest.approx(known["npv"], rel=1e-3)
    be = S.breakeven(known["base"], bet)
    if known["be"]["state"] == "at" == be["state"]:
        bar = next(v for k, v in value.items() if k.startswith("Break-even"))
        assert bar == pytest.approx(be["uplift"] * 1000, rel=1e-6)
