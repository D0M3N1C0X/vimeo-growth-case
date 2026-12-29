"""
The whole case in one command:

    python src/run_all.py

filings -> analysis -> business case -> test design and simulated readout -> workbook -> robustness -> memo -> brief ->
inputs of the interactive model and of the tool, and the vectors their JavaScript is tested against.
Deterministic: the same data and seeds give the same outputs.
"""
import time

import analysis
import build_brief
import build_memo
import build_tool
import build_web
import build_workbook
import business_case
import experiment
import report_html
import robustness


def main() -> None:
    start = time.perf_counter()
    a, bc, ex = analysis.run(), business_case.run(), experiment.run()
    w = build_workbook.build(a, bc, ex)
    print(f"workbook -> deliverables/vimeo_upgrade_case.xlsx ({len(w.checks)} reconciliation checks)")
    rb = robustness.run()
    robustness.write(rb)
    print("robustness -> report/robustness_*.csv")
    f = build_memo.write(a, bc, ex, experiment.operating_characteristics(), rb)
    report_html.build()
    print("memo -> report/memo.md, report/index.html, report/figures/")
    build_brief.build(f, rb)
    print("brief -> deliverables/brief.html (render the PDF with tools/render_brief.py)")
    build_web.write_inputs()
    print(f"web -> web/model/inputs.json; {build_web.write_vectors()} JavaScript test vectors")
    build_tool.main()
    print(f"done in {time.perf_counter() - start:.1f}s")


if __name__ == "__main__":
    main()
