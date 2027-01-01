"""Text styles and the content width every training packet is drawn with."""
from reportlab.lib.enums import TA_CENTER

from training_packets.PacketColorConstants import INK, SLATE_MUTED
from training_packets.PacketStyleUtility import style

COVER_PRODUCT = style("CoverProduct", fontName="Helvetica", fontSize=9.5,
                      textColor=SLATE_MUTED, alignment=TA_CENTER, leading=12)
COVER_TITLE = style("CoverTitle", fontName="Helvetica-Bold", fontSize=42,
                    textColor=INK, alignment=TA_CENTER, leading=46)
COVER_SUB = style("CoverSub", fontName="Helvetica", fontSize=11,
                  textColor=SLATE_MUTED, alignment=TA_CENTER, leading=15)
COVER_META = style("CoverMeta", fontName="Helvetica", fontSize=8.5,
                   textColor=SLATE_MUTED, alignment=TA_CENTER, leading=12)

H1 = style("H1", fontName="Helvetica-Bold", fontSize=20, textColor=INK,
           leading=24, spaceBefore=0, spaceAfter=4)
H2 = style("H2", fontName="Helvetica-Bold", fontSize=12.5, textColor=INK,
           leading=17, spaceBefore=14, spaceAfter=4)
EYEBROW = style("Eyebrow", fontName="Helvetica-Bold", fontSize=8.5,
                textColor=SLATE_MUTED, leading=11, spaceAfter=2)
LEAD = style("Lead", fontSize=11, textColor=SLATE_MUTED, leading=15.5, spaceAfter=10)
BODY = style("Body", fontSize=10, textColor=INK, leading=14.5, spaceAfter=4)
BODY_TIGHT = style("BodyTight", fontSize=10, textColor=INK, leading=13.5, spaceAfter=2)
SMALL = style("Small", fontSize=8.5, textColor=SLATE_MUTED, leading=11)
STEP_BODY = style("StepBody", fontSize=10, textColor=SLATE_MUTED, leading=14)

TABLE_HEAD = style("TableHead", fontName="Helvetica-Bold", fontSize=8.5,
                   textColor=SLATE_MUTED, leading=11)
TABLE_CELL = style("TableCell", fontSize=10, textColor=INK, leading=13.5)
TABLE_CELL_MUTED = style("TableCellMuted", fontSize=10, textColor=SLATE_MUTED, leading=13.5)

CONTENT_WIDTH = 6.8  # inches
