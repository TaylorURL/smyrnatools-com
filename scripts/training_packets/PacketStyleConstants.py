"""Colours, text styles and the content width every training packet is drawn with."""
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet

INK = colors.HexColor("#0B0F14")         # near-black for body
SLATE = colors.HexColor("#1F2937")       # heading / accent
SLATE_MUTED = colors.HexColor("#4B5563")
RULE = colors.HexColor("#E5E7EB")        # hairline rule
RULE_DARK = colors.HexColor("#D1D5DB")
SOFT = colors.HexColor("#F9FAFB")        # very subtle row tint

# The app's status colours, used only inside screen mockups. The rest of the packet is black on
# white, so colour always means "this is the app".
UI_GREEN = colors.HexColor("#16A34A")
UI_BLUE = colors.HexColor("#1E40AF")
UI_TEAL = colors.HexColor("#0891B2")
UI_AMBER = colors.HexColor("#B45309")
UI_RED = colors.HexColor("#B91C1C")
UI_GRAY = colors.HexColor("#475569")

styles = getSampleStyleSheet()


# Builds every named style from shared defaults, so each style lists only what it changes.
def style(name, **overrides):
    base = ParagraphStyle(
        name,
        parent=styles["BodyText"],
        fontName="Helvetica",
        fontSize=10,
        textColor=INK,
        leading=14,
        spaceAfter=4,
        spaceBefore=0,
    )
    for k, v in overrides.items():
        setattr(base, k, v)
    return base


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
