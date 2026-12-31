"""The colours every training packet is drawn with."""
from reportlab.lib import colors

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
