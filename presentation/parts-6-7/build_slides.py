"""Build RheinWerk slides 11–14 from the checked-in demo results."""

import argparse
import csv
from pathlib import Path
from xml.sax.saxutils import escape

import reportlab
from reportlab.lib.colors import HexColor
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas
from reportlab.platypus import Paragraph


HERE = Path(__file__).resolve().parent
REPO = HERE.parents[1]
PAGE_W, PAGE_H = 1440, 810
LEFT, RIGHT = 96, 1344
INK = HexColor("#14213D")
PAPER = HexColor("#FBFBF8")
MUTED = HexColor("#4A5568")
ACCENT = HexColor("#1F6F5C")
RULE = HexColor("#D9DDE3")
LIGHT_GREEN = HexColor("#EDF4EF")
REGULAR, BOLD = "Vera", "Vera Bold"


def rows(relative_path):
    with (REPO / relative_path).open(encoding="utf-8", newline="") as stream:
        return list(csv.DictReader(stream))


def text(page, value, x, top, size, *, font=REGULAR, color=INK, right=False):
    page.setFillColor(color)
    page.setFont(font, size)
    draw = page.drawRightString if right else page.drawString
    draw(x, PAGE_H - top, value)


def paragraph(page, value, x, top, width, *, size=25, color=MUTED):
    style = ParagraphStyle("body", fontName=REGULAR, fontSize=size, leading=size * 1.28, textColor=color)
    item = Paragraph(escape(value), style)
    _, height = item.wrap(width, PAGE_H)
    item.drawOn(page, x, PAGE_H - top - height)


def fill(page, x, top, width, height, color):
    page.setFillColor(color)
    page.rect(x, PAGE_H - top - height, width, height, stroke=0, fill=1)


def rule(page, x1, x2, top, color=RULE, width=1.6):
    page.setStrokeColor(color)
    page.setLineWidth(width)
    page.line(x1, PAGE_H - top, x2, PAGE_H - top)


def page_start(page, slide, title, subtitle, source):
    fill(page, 0, 0, PAGE_W, PAGE_H, PAPER)
    part, module = (6, "6A") if slide < 13 else (7, "6B")
    text(page, f"PART {part}   /   MODULE {module}", LEFT, 129, 20, font=BOLD, color=ACCENT)
    text(page, title, LEFT, 207, 53, font=BOLD)
    paragraph(page, subtitle, LEFT, 234, RIGHT - LEFT, size=27)
    text(page, f"Mahmoud Hussein  /  Slide {slide}  /  {source}", LEFT, 742, 17, color=MUTED)


def table(page, columns, records, top):
    for index, (heading, x) in enumerate(columns):
        text(page, heading, x, top, 21, font=BOLD, color=MUTED, right=index != 0)
    rule(page, LEFT, RIGHT, top + 16)
    for index, record in enumerate(records, 1):
        baseline = top + index * 56
        for column, (value, (_, x)) in enumerate(zip(record, columns, strict=True)):
            text(page, value, x, baseline, 28, font=BOLD if column == 0 else REGULAR, right=column != 0)
        rule(page, LEFT, RIGHT, baseline + 18)


def kib(value):
    return f"{int(value) / 1024:.1f} KiB"


def timings(value):
    return f"{float(value):.3f} ms"


def draw_export(page, pilot_totals, history):
    page_start(page, 11, "Parquet Export for Production History",
               "One row per shift and station, using the same reporting fields as Part 5.",
               "Part 5 station report and Part 6 export checks")
    columns = [
        ("SQLite source", "Rebuild Adam’s five seed-42 station rows from the operating records."),
        ("Parquet export", f"Write {history['rows']} reporting rows from {history['shifts']} simulated shifts to Parquet."),
        ("DuckDB validation", "Match every row, null count and station total to SQLite."),
    ]
    for index, (heading, description) in enumerate(columns):
        x = LEFT + 423 * index
        rule(page, x, x + 372, 335, ACCENT if index == 2 else INK, 3)
        text(page, heading, x, 377, 29, font=BOLD)
        paragraph(page, description, x, 399, 370)

    text(page, "Verified seed-42 handoff", LEFT, 535, 27, font=BOLD)
    table(page, (("Shift and station", LEFT), ("Finished", 710), ("Waiting", 875),
                 ("In process", 1082), ("Downtime", RIGHT)),
          [("pilot-01 / machining", pilot_totals["finished"], pilot_totals["waiting"],
            pilot_totals["active"], f"{int(pilot_totals['downtime_s']) // 60} min")], 584)


def draw_benchmark(page, pilot, history):
    page_start(page, 12, "Historical Reporting in DuckDB",
               "Both engines returned identical station totals. Timings include fetching every grouped row.",
               "Part 6 benchmark, median of 21 timed reads per engine")
    columns = (("Data", LEFT), ("SQLite read", 645), ("DuckDB read", 865),
               ("SQLite file", 1100), ("Parquet file", RIGHT))
    records = [
        (f"{item['shifts']} shift{'s' if item['shifts'] != '1' else ''} / {item['rows']} rows",
         timings(item["sqlite_median_ms"]), timings(item["duckdb_median_ms"]),
         kib(item["sqlite_bytes"]), kib(item["parquet_bytes"]))
        for item in (pilot, history)
    ]
    table(page, columns, records, 338)
    rule(page, LEFT, RIGHT, 522, INK, 2.5)
    text(page, "Parquet export time", LEFT, 572, 31, font=BOLD)
    paragraph(page, f"One export from each existing SQLite copy took {float(pilot['export_ms']):.1f} ms "
              f"for the pilot and {float(history['export_ms']):.1f} ms for {history['shifts']} shifts. "
              "That includes reading, transferring and writing the rows.",
              LEFT, 593, 1160)


def draw_storage(page, history):
    page_start(page, 13, "Storage Choices for the Pilot",
               "Keep SQLite for operating records and this reporting workload.",
               "Seed-42 lookup and Part 6 reporting benchmark")
    text(page, "Look up a specimen by ID", LEFT, 338, 30, font=BOLD)
    fill(page, LEFT, 360, 695, 139, LIGHT_GREEN)
    for index, line in enumerate(("SELECT specimen_id, part_id, revision_id", "FROM specimen", "WHERE specimen_id = ?")):
        text(page, line, LEFT + 26, 398 + 35 * index, 22)
    text(page, "pilot-0001", LEFT, 551, 42, font=BOLD, color=ACCENT)
    paragraph(page, "The index lookup returned part 1, revision housing-A. "
              "A separate trace showed why it failed fit. The clearance was 183 µm against a 160 µm upper limit.",
              LEFT, 574, 690)

    x = 854
    text(page, "Export history when needed", x, 338, 30, font=BOLD)
    rule(page, x, RIGHT, 365, ACCENT, 3)
    text(page, kib(history["parquet_bytes"]), x, 438, 60, font=BOLD)
    paragraph(page, f"Parquet for {history['shifts']} shifts. The SQLite copy used "
              f"{kib(history['sqlite_bytes'])} and served the grouped query faster.",
              x, 461, RIGHT - x)
    paragraph(page, "Use Parquet for a portable handoff. Revisit scheduled exports when "
              "there are more shifts or more report readers.", x, 570, RIGHT - x)


def draw_trials(page, trial_rows):
    baseline, faster, shorter = trial_rows
    gain = int(faster["accepted"]) - int(baseline["accepted"])
    target = int(faster["accepted"]) + int(faster["shortfall"])
    page_start(page, 14, "Pilot Comparison and Decision",
               f"Faster machining adds {gain} accepted housings and leaves a gap of {faster['shortfall']}.",
               "Three seed-42 simulations, 450 minutes each, with the same releases and tests")
    text(page, "Accepted housings pass both tests and finish packing by cutoff.", LEFT, 298, 20, color=MUTED)
    bar_left, bar_width = 375, 390
    target_x = bar_left + bar_width
    text(page, "Accepted housings", bar_left, 334, 21, font=BOLD, color=MUTED)
    text(page, f"{target} target", target_x, 334, 19, font=BOLD, color=MUTED, right=True)
    for heading, x in (("Machining queue", 986), ("Failed / tested", 1202), ("Downtime", RIGHT)):
        text(page, heading, x, 334, 20, font=BOLD, color=MUTED, right=True)
    page.setStrokeColor(MUTED)
    page.setDash(4, 5)
    page.line(target_x, PAGE_H - 351, target_x, PAGE_H - 569)
    page.setDash()

    labels = ("Baseline", "A  Faster machining", "B  Shorter stops")
    for index, (label, record) in enumerate(zip(labels, (baseline, faster, shorter), strict=True)):
        y = 394 + index * 76
        color = ACCENT if index == 1 else MUTED
        text(page, label, LEFT, y, 22, font=BOLD if index == 1 else REGULAR)
        bar_end = bar_left + bar_width * int(record["accepted"]) / target
        fill(page, bar_left, y - 25, bar_end - bar_left, 31, color)
        text(page, record["accepted"], bar_end + 12, y, 26, font=BOLD, color=color)
        for value, x in (
            (record["machining_waiting"], 986),
            (f"{record['rejected']}/{record['tested']} ({float(record['inspection_failure_pct']):.1f}%)", 1202),
            (f"{int(record['machining_downtime_s']) // 60} min", RIGHT),
        ):
            text(page, value, x, y, 24, right=True)
        rule(page, LEFT, RIGHT, y + 23)

    text(page, "Validate the faster cycle first", LEFT, 632, 30, font=BOLD)
    paragraph(page, "Run repeat pilots at 37 to 53 s per machining cycle. Check fit failures "
              "and the release schedule before committing to 600.", LEFT, 651, 1190)


def build(output):
    fonts = Path(reportlab.__file__).parent / "fonts"
    pdfmetrics.registerFont(TTFont(REGULAR, str(fonts / "Vera.ttf")))
    pdfmetrics.registerFont(TTFont(BOLD, str(fonts / "VeraBd.ttf")))
    pilot, history = rows("evidence/part-6/comparison.csv")
    machining = next(row for row in rows("evidence/part-6/station-totals.csv")
                     if row["dataset"] == "pilot" and row["station"] == "machining")
    trial_rows = rows("evidence/part-7/trial-results.csv")
    page = Canvas(str(output), pagesize=(PAGE_W, PAGE_H), pageCompression=1, invariant=1,
                  initialFontName=REGULAR)
    page.setTitle("RheinWerk Components | Parts 6 and 7 | Slides 11–14")
    page.setAuthor("RheinWerk Components project team")
    draw_export(page, machining, history)
    page.showPage()
    draw_benchmark(page, pilot, history)
    page.showPage()
    draw_storage(page, history)
    page.showPage()
    draw_trials(page, trial_rows)
    page.showPage()
    page.save()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", nargs="?", type=Path, default=HERE / "Parts6-7-deck.pdf")
    build(parser.parse_args().output)
