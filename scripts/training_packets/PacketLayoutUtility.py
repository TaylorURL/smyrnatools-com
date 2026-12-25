"""Builders for the packet body. Most return a list (with spacing) to extend the story with; two
return a single element to append."""
from reportlab.lib.units import inch
from reportlab.platypus import Paragraph, Spacer, Table, TableStyle

from training_packets.PacketStyleConstants import (
    BODY,
    CONTENT_WIDTH,
    EYEBROW,
    H1,
    H2,
    INK,
    LEAD,
    RULE,
    SLATE,
    SMALL,
    STEP_BODY,
    TABLE_CELL,
    TABLE_HEAD,
)


def hr():
    t = Table([[""]], colWidths=[CONTENT_WIDTH * inch], rowHeights=[1])
    t.setStyle(
        TableStyle(
            [
                ("LINEBELOW", (0, 0), (-1, -1), 0.4, RULE),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                ("TOPPADDING", (0, 0), (-1, -1), 0),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
            ]
        )
    )
    return t


def section(title, eyebrow=None):
    items = [Spacer(1, 4)]
    if eyebrow:
        items.append(Paragraph(eyebrow.upper(), EYEBROW))
    items.append(Paragraph(title, H1))
    items.append(Spacer(1, 6))
    items.append(hr())
    items.append(Spacer(1, 10))
    return items


def subsection(title):
    return [Paragraph(title, H2)]


def lead(text):
    return [Paragraph(text, LEAD)]


def body(text):
    return [Paragraph(text, BODY)]


def small(text):
    return [Paragraph(text, SMALL)]


def step(num, title, *body_lines):
    """A clean numbered step: '01 — Title' on left, body indented under."""
    head = Paragraph(
        f"<font color='#9CA3AF' size='10'><b>{num:02d}</b></font>  "
        f"<font color='#0B0F14'><b>{title}</b></font>",
        BODY,
    )
    rows = [[head]]
    for line in body_lines:
        rows.append([Paragraph(line, STEP_BODY)])
    t = Table(rows, colWidths=[CONTENT_WIDTH * inch])
    t.setStyle(
        TableStyle(
            [
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                ("TOPPADDING", (0, 0), (-1, -1), 1),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 1),
                ("LEFTPADDING", (0, 1), (0, -1), 24),
                ("TOPPADDING", (0, 0), (0, 0), 6),
                ("BOTTOMPADDING", (0, -1), (-1, -1), 6),
            ]
        )
    )
    return [t]


def note(text, label="Note"):
    """Subtle note with a single thin left rule, no fill."""
    para = Paragraph(
        f"<font color='#1F2937'><b>{label}.</b></font>  "
        f"<font color='#4B5563'>{text}</font>",
        BODY,
    )
    t = Table([[para]], colWidths=[CONTENT_WIDTH * inch])
    t.setStyle(
        TableStyle(
            [
                ("LINEBEFORE", (0, 0), (0, 0), 1.5, SLATE),
                ("LEFTPADDING", (0, 0), (-1, -1), 12),
                ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                ("TOPPADDING", (0, 0), (-1, -1), 6),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
            ]
        )
    )
    return [Spacer(1, 4), t, Spacer(1, 4)]


def warn(text):
    return note(text, label="Important")


def tip(text):
    return note(text, label="Tip")


def table(rows, col_widths, header=True):
    """Borderless table with hairline horizontal rules. No fills."""
    para_rows = []
    for r_idx, row in enumerate(rows):
        row_paras = []
        for cell in row:
            if r_idx == 0 and header:
                row_paras.append(Paragraph(str(cell).upper(), TABLE_HEAD))
            else:
                row_paras.append(Paragraph(str(cell), TABLE_CELL) if isinstance(cell, str) else cell)
        para_rows.append(row_paras)

    t = Table(para_rows, colWidths=col_widths, hAlign="LEFT")
    cmds = [
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (-1, -1), 16),
        ("TOPPADDING", (0, 0), (-1, -1), 9),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 9),
        ("LINEBELOW", (0, 0), (-1, -1), 0.4, RULE),
    ]
    if header:
        cmds += [
            ("LINEABOVE", (0, 1), (-1, 1), 0.6, INK),
            ("LINEBELOW", (0, 0), (-1, 0), 0.6, INK),
            ("BOTTOMPADDING", (0, 0), (-1, 0), 6),
            ("TOPPADDING", (0, 0), (-1, 0), 0),
        ]
    t.setStyle(TableStyle(cmds))
    return t
