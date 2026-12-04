"""Build the Amanat inheritance (Mirath / Faraid) guide PDF.

Run:  python scripts/build_inheritance_pdf.py
Out:  public/docs/amanat-inheritance-rules.pdf

The guide summarises, in plain words, how a deceased investor's gold is
distributed. Every rule is cited to the Qur'an or to a published fatwa, and the
original sources are linked so readers can verify them.
"""

from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    KeepTogether,
    ListFlowable,
    ListItem,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

OUT = Path(__file__).resolve().parent.parent / "public" / "docs" / "amanat-inheritance-rules.pdf"

NAVY = colors.HexColor("#0B2545")
GOLD = colors.HexColor("#C9972B")
GOLD_SOFT = colors.HexColor("#FBF5E6")
LINE = colors.HexColor("#E6E8EC")
MUTED = colors.HexColor("#4B5563")

SOURCES = [
    (
        "Qur'an, Surah An-Nisa 4:11 (children and parents)",
        "https://quran.com/4/11",
    ),
    (
        "Qur'an, Surah An-Nisa 4:12 (spouses; debts and bequests first)",
        "https://quran.com/4/12",
    ),
    (
        "Qur'an, Surah An-Nisa 4:176 (brothers and sisters - kalalah)",
        "https://quran.com/4/176",
    ),
    (
        "Darul Ifta, Jamia Uloom Islamia Allama Binori Town, Karachi - Fatwa No. 144610101465: "
        "distribution among a widow, one son and two daughters",
        "https://www.banuri.edu.pk/readquestion/144610101465/20-04-2025",
    ),
    (
        "Darul Ifta, Darul Uloom Deoband - Fatwa 786/655/H=05/1435: dividing houses, cash and 450 g gold "
        "among four sons and two daughters (original)",
        "http://www.darulifta-deoband.com/home/en/qa/51806",
    ),
    (
        "Same Deoband fatwa - archived copy (IslamQA.org)",
        "https://islamqa.org/hanafi/darulifta-deoband/110122/",
    ),
    (
        "Muslim Family Laws Ordinance, 1961 (Pakistan) - Section 4, orphaned grandchildren "
        "(Sindh Judicial Academy, amended text)",
        "https://sja.gos.pk/assets/Updated_Laws/Muslim%20Family%20Laws%20Ordinance.1961%20%28Amendments%20upto%20date%29.pdf",
    ),
]


def build() -> None:
    OUT.parent.mkdir(parents=True, exist_ok=True)
    ss = getSampleStyleSheet()
    h1 = ParagraphStyle("h1", parent=ss["Title"], textColor=NAVY, fontSize=20, leading=24, spaceAfter=4)
    sub = ParagraphStyle("sub", parent=ss["Normal"], textColor=MUTED, fontSize=10, alignment=TA_CENTER, spaceAfter=10)
    h2 = ParagraphStyle("h2", parent=ss["Heading2"], textColor=NAVY, fontSize=13, spaceBefore=12, spaceAfter=6)
    body = ParagraphStyle("body", parent=ss["Normal"], fontSize=9.6, leading=13.5)
    small = ParagraphStyle("small", parent=body, fontSize=8.4, leading=11.5, textColor=MUTED)
    cell = ParagraphStyle("cell", parent=body, fontSize=8.8, leading=11.5)
    cellb = ParagraphStyle("cellb", parent=cell, fontName="Helvetica-Bold")

    def tbl(rows, widths, header=True):
        t = Table(rows, colWidths=widths, repeatRows=1 if header else 0)
        style = [
            ("GRID", (0, 0), (-1, -1), 0.5, LINE),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ]
        if header:
            style += [("BACKGROUND", (0, 0), (-1, 0), NAVY), ("TEXTCOLOR", (0, 0), (-1, 0), colors.white)]
        t.setStyle(TableStyle(style))
        return t

    def hp(text):
        return Paragraph(f"<font color='white'><b>{text}</b></font>", cell)

    story = [
        Paragraph("Amanat - How a Deceased Investor's Gold Is Distributed", h1),
        Paragraph("Islamic inheritance (Mirath / Faraid) - Hanafi school, as applied by the Amanat platform", sub),
    ]

    note = Table(
        [[Paragraph(
            "<b>Important.</b> This guide explains the general rules in plain words and cites the original sources. "
            "Every real case is reviewed by Amanat's Shariah Officer. Families with heirs not listed in Section 3, "
            "or any doubt, should obtain a written fatwa from a recognised Darul Ifta before distribution.",
            body,
        )]],
        colWidths=[170 * mm],
    )
    note.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), GOLD_SOFT),
        ("BOX", (0, 0), (-1, -1), 0.8, GOLD),
        ("LEFTPADDING", (0, 0), (-1, -1), 8),
        ("TOPPADDING", (0, 0), (-1, -1), 7),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
    ]))
    story += [note]

    # 1. Order of payment
    story += [Paragraph("1. What is paid before heirs receive anything", h2)]
    steps = [
        "Funeral and burial expenses, paid from the estate in a reasonable, moderate amount.",
        "All debts of the deceased (loans, unpaid bills, and any unpaid mahr owed to the wife).",
        "The deceased's will (wasiyyah), only up to one-third of what remains, and only for people who are not heirs.",
        "Everything left is divided among the legal heirs by the fixed shares in Section 3.",
    ]
    story += [
        ListFlowable([ListItem(Paragraph(s, body)) for s in steps], bulletType="1", leftIndent=14),
        Spacer(1, 3),
        Paragraph(
            "Source: Qur'an 4:11-12 (shares apply \"after any bequest or debt\"); this exact order is stated in the "
            "Binori Town fatwa No. 144610101465.",
            small,
        ),
    ]

    # 2. What counts as estate gold
    story += [Paragraph("2. Which gold is part of the estate", h2)]
    story += [ListFlowable([
        ListItem(Paragraph("All IGLD gold held in the deceased investor's Amanat account on the date of death.", body)),
        ListItem(Paragraph(
            "Gold the deceased had already given away during life, with full possession handed over (for example "
            "gold given to children at marriage), belongs to the receiver and is <b>not</b> inherited.", body)),
        ListItem(Paragraph(
            "No heir may take gold before the distribution; doing so takes the other heirs' shares.", body)),
    ], bulletType="bullet", leftIndent=14)]
    story += [Paragraph("Source: Darul Uloom Deoband fatwa 786/655/H=05/1435 and related Deoband rulings.", small)]

    # 3. Shares table
    story += [Paragraph("3. Fixed shares of close family (what Amanat calculates)", h2)]
    rows = [
        [hp("Heir"), hp("If the deceased left children"), hp("If no children"), hp("Qur'an")],
        [Paragraph("Husband", cellb), Paragraph("1/4", cell), Paragraph("1/2", cell), Paragraph("4:12", cell)],
        [Paragraph("Wife (one or more wives share it equally)", cellb), Paragraph("1/8", cell), Paragraph("1/4", cell), Paragraph("4:12", cell)],
        [Paragraph("Father", cellb), Paragraph("1/6 (plus the remainder if there are only daughters)", cell),
         Paragraph("Takes the remainder after other shares", cell), Paragraph("4:11", cell)],
        [Paragraph("Mother", cellb), Paragraph("1/6", cell),
         Paragraph("1/3 (1/6 if the deceased had two or more brothers/sisters)", cell), Paragraph("4:11", cell)],
        [Paragraph("Sons and daughters together", cellb),
         Paragraph("Share the remainder; each son gets twice a daughter's share", cell), Paragraph("-", cell), Paragraph("4:11", cell)],
        [Paragraph("Daughter(s) with no son", cellb), Paragraph("One daughter 1/2; two or more share 2/3", cell),
         Paragraph("-", cell), Paragraph("4:11", cell)],
    ]
    story += [tbl(rows, [42 * mm, 58 * mm, 46 * mm, 24 * mm])]
    story += [Spacer(1, 4), Paragraph(
        "A son is a residuary heir: when sons are present, brothers and sisters of the deceased receive nothing. "
        "Brothers, sisters, grandchildren and grandparents inherit only in specific situations (Qur'an 4:176 and the "
        "classical rules) and are handled manually by the Shariah Officer with a fatwa.",
        small,
    )]

    # 4. Worked examples from the fatwas
    story += [Paragraph("4. Worked examples taken from the fatwas (100 g of gold)", h2)]
    ex1 = [
        [hp("Heir"), hp("Shares (of 32)"), hp("Percent"), hp("Gold from 100 g")],
        [Paragraph("Widow", cell), Paragraph("4", cell), Paragraph("12.50%", cell), Paragraph("12.5000 g", cell)],
        [Paragraph("Son", cell), Paragraph("14", cell), Paragraph("43.75%", cell), Paragraph("43.7500 g", cell)],
        [Paragraph("Daughter 1", cell), Paragraph("7", cell), Paragraph("21.875%", cell), Paragraph("21.8750 g", cell)],
        [Paragraph("Daughter 2", cell), Paragraph("7", cell), Paragraph("21.875%", cell), Paragraph("21.8750 g", cell)],
    ]
    story += [KeepTogether([
        Paragraph("<b>Example A - widow, one son, two daughters</b> (Binori Town fatwa No. 144610101465)", body),
        Spacer(1, 3),
        tbl(ex1, [50 * mm, 40 * mm, 40 * mm, 40 * mm]),
    ])]
    ex2 = [
        [hp("Heir"), hp("Shares (of 10)"), hp("Percent"), hp("Gold from 100 g")],
        [Paragraph("Each of 4 sons", cell), Paragraph("2", cell), Paragraph("20%", cell), Paragraph("20 g each", cell)],
        [Paragraph("Each of 2 daughters", cell), Paragraph("1", cell), Paragraph("10%", cell), Paragraph("10 g each", cell)],
    ]
    story += [Spacer(1, 8), KeepTogether([
        Paragraph("<b>Example B - four sons, two daughters</b> (Darul Uloom Deoband fatwa 786/655/H=05/1435)", body),
        Spacer(1, 3),
        tbl(ex2, [50 * mm, 40 * mm, 40 * mm, 40 * mm]),
    ])]

    # 5. How Amanat applies it
    story += [Paragraph("5. How Amanat carries this out", h2)]
    story += [ListFlowable([
        ListItem(Paragraph("A family member informs Amanat. The Shariah Officer opens a case with the NADRA death "
                           "certificate and Family Registration Certificate (FRC).", body)),
        ListItem(Paragraph("The account is paused so no gold can be moved, sold or sent.", body)),
        ListItem(Paragraph("The officer records the heirs; the system calculates each share exactly as in Section 3 "
                           "and shows it for review.", body)),
        ListItem(Paragraph("After approval, every heir receives their grams in one blockchain transaction, with a public "
                           "receipt. Heirs can keep the gold or cash it out to their bank.", body)),
    ], bulletType="1", leftIndent=14)]

    story += [Paragraph("6. Pakistani law note", h2), Paragraph(
        "Under Section 4 of the Muslim Family Laws Ordinance 1961, children of a son or daughter who died before "
        "the deceased (orphaned grandchildren) receive the share their parent would have received. Amanat refers "
        "such cases to the Shariah Officer and legal advice before distribution.",
        body,
    )]

    # Sources
    story += [Paragraph("7. Original sources (open to verify)", h2)]
    story += [ListFlowable([
        ListItem(Paragraph(f"{title}<br/><font color='#2459C4'><link href='{url}'>{url}</link></font>", small))
        for title, url in SOURCES
    ], bulletType="bullet", leftIndent=12)]
    story += [Spacer(1, 10), Paragraph(
        "Prepared for the Amanat final-year project (synthetic data). Sources accessed 4 December 2026.", small)]

    def on_page(canvas, doc):
        canvas.saveState()
        canvas.setFillColor(NAVY)
        canvas.rect(0, A4[1] - 10 * mm, A4[0], 10 * mm, stroke=0, fill=1)
        canvas.setFillColor(GOLD)
        canvas.setFont("Helvetica-Bold", 9)
        canvas.drawString(15 * mm, A4[1] - 6.5 * mm, "AMANAT - Digital gold, held in trust")
        canvas.setFillColor(MUTED)
        canvas.setFont("Helvetica", 8)
        canvas.drawRightString(A4[0] - 15 * mm, 10 * mm, f"Page {doc.page}")
        canvas.restoreState()

    doc = SimpleDocTemplate(
        str(OUT), pagesize=A4, leftMargin=20 * mm, rightMargin=20 * mm, topMargin=18 * mm, bottomMargin=16 * mm,
        title="Amanat - Inheritance rules for gold", author="Amanat",
    )
    doc.build(story, onFirstPage=on_page, onLaterPages=on_page)
    print(f"wrote {OUT} ({OUT.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    build()
