"""Pieces for drawn screen mockups. Drawings, not screenshots, so they survive app changes and
print well in black and white."""
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.units import inch
from reportlab.platypus import Paragraph, Spacer, Table, TableStyle

from training_packets.PacketStyleConstants import (
    CONTENT_WIDTH,
    EYEBROW,
    RULE,
    RULE_DARK,
    SLATE,
    SOFT,
    style,
)


def mockup(title, *content_rows):
    """A minimalist 'screen mockup' rendered as a bordered box.

    title appears as a small eyebrow on top; content is plain paragraphs.
    """
    title_row = Table(
        [[Paragraph(title.upper(), EYEBROW)]],
        colWidths=[CONTENT_WIDTH * inch],
    )
    title_row.setStyle(
        TableStyle(
            [
                ("LEFTPADDING", (0, 0), (-1, -1), 14),
                ("RIGHTPADDING", (0, 0), (-1, -1), 14),
                ("TOPPADDING", (0, 0), (-1, -1), 8),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
                ("LINEABOVE", (0, 0), (-1, -1), 0.4, RULE_DARK),
                ("LINEBELOW", (0, 0), (-1, -1), 0.4, RULE),
                ("LINEBEFORE", (0, 0), (0, -1), 0.4, RULE_DARK),
                ("LINEAFTER", (-1, 0), (-1, -1), 0.4, RULE_DARK),
                ("BACKGROUND", (0, 0), (-1, -1), SOFT),
            ]
        )
    )

    body_rows = [[r] for r in content_rows]
    body_table = Table(body_rows, colWidths=[CONTENT_WIDTH * inch])
    body_table.setStyle(
        TableStyle(
            [
                ("LEFTPADDING", (0, 0), (-1, -1), 14),
                ("RIGHTPADDING", (0, 0), (-1, -1), 14),
                ("TOPPADDING", (0, 0), (-1, -1), 6),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
                ("LINEBEFORE", (0, 0), (0, -1), 0.4, RULE_DARK),
                ("LINEAFTER", (-1, 0), (-1, -1), 0.4, RULE_DARK),
                ("LINEBELOW", (0, -1), (-1, -1), 0.4, RULE_DARK),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ]
        )
    )
    return [Spacer(1, 8), title_row, body_table, Spacer(1, 12)]


def pill(label, color):
    """A real UI status pill - shows actual UI color."""
    para = Paragraph(
        f"<font color='white'><b>{label}</b></font>",
        style("PillText", fontSize=8, alignment=TA_CENTER, leading=10),
    )
    t = Table([[para]], colWidths=[0.85 * inch], rowHeights=[0.2 * inch])
    t.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), color),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("ALIGN", (0, 0), (-1, -1), "CENTER"),
                ("LEFTPADDING", (0, 0), (-1, -1), 4),
                ("RIGHTPADDING", (0, 0), (-1, -1), 4),
                ("TOPPADDING", (0, 0), (-1, -1), 2),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 2),
            ]
        )
    )
    return t


def pill_row(pills):
    t = Table([pills], colWidths=[0.95 * inch] * len(pills), rowHeights=[0.26 * inch])
    t.setStyle(
        TableStyle(
            [
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 6),
                ("TOPPADDING", (0, 0), (-1, -1), 0),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
            ]
        )
    )
    return t


def btn(label, primary=False):
    """A minimalist button. Primary = filled slate; secondary = outlined."""
    if primary:
        text_color = "white"
        bg = SLATE
        border = SLATE
    else:
        text_color = "#0B0F14"
        bg = colors.white
        border = RULE_DARK
    para = Paragraph(
        f"<font color='{text_color}'><b>{label}</b></font>",
        style("BtnText", fontSize=9, alignment=TA_CENTER, leading=11),
    )
    t = Table([[para]], colWidths=[1.0 * inch], rowHeights=[0.26 * inch])
    t.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), bg),
                ("BOX", (0, 0), (-1, -1), 0.5, border),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("ALIGN", (0, 0), (-1, -1), "CENTER"),
                ("LEFTPADDING", (0, 0), (-1, -1), 6),
                ("RIGHTPADDING", (0, 0), (-1, -1), 6),
                ("TOPPADDING", (0, 0), (-1, -1), 3),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
            ]
        )
    )
    return t


def btn_row(buttons):
    cols = len(buttons)
    t = Table([buttons], colWidths=[1.1 * inch] * cols, rowHeights=[0.3 * inch])
    t.setStyle(
        TableStyle(
            [
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 6),
                ("TOPPADDING", (0, 0), (-1, -1), 0),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
            ]
        )
    )
    return t
