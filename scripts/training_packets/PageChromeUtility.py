"""Headers and footers, drawn by page callbacks so they take no room from the content. The cover
has its own callback because it has no page number."""
from reportlab.lib.pagesizes import LETTER
from reportlab.lib.units import inch

from training_packets.PacketStyleConstants import RULE, RULE_DARK, SLATE_MUTED, SOFT


def cover_page(canvas, doc):
    canvas.saveState()
    canvas.setFillColor(SOFT)
    canvas.rect(0, LETTER[1] - 0.4 * inch, LETTER[0], 0.4 * inch, fill=1, stroke=0)
    canvas.setStrokeColor(RULE_DARK)
    canvas.setLineWidth(0.4)
    canvas.line(0.85 * inch, LETTER[1] - 0.4 * inch, LETTER[0] - 0.85 * inch, LETTER[1] - 0.4 * inch)

    canvas.setFillColor(SLATE_MUTED)
    canvas.setFont("Helvetica", 8.5)
    canvas.drawString(0.85 * inch, LETTER[1] - 0.27 * inch, "SMYRNA TOOLS")
    canvas.drawRightString(LETTER[0] - 0.85 * inch, LETTER[1] - 0.27 * inch, "Training")

    # The footer rule reuses the stroke colour and width set above, so
    # changing those for the top band silently restyles this line too.
    canvas.line(0.85 * inch, 0.55 * inch, LETTER[0] - 0.85 * inch, 0.55 * inch)
    canvas.setFont("Helvetica", 7.5)
    canvas.drawString(0.85 * inch, 0.4 * inch, "Confidential - Internal use only")
    canvas.drawRightString(LETTER[0] - 0.85 * inch, 0.4 * inch, "v2026.20.8")
    canvas.restoreState()


def page_chrome_factory(role_label):
    def _on_page(canvas, doc):
        canvas.saveState()
        canvas.setFillColor(SLATE_MUTED)
        canvas.setFont("Helvetica-Bold", 8.5)
        canvas.drawString(0.85 * inch, LETTER[1] - 0.5 * inch, "SMYRNA TOOLS")
        canvas.setFont("Helvetica", 8.5)
        canvas.drawString(2.0 * inch, LETTER[1] - 0.5 * inch, role_label)
        canvas.setFont("Helvetica", 8.5)
        canvas.drawRightString(LETTER[0] - 0.85 * inch, LETTER[1] - 0.5 * inch, f"{doc.page:02d}")

        canvas.setStrokeColor(RULE)
        canvas.setLineWidth(0.4)
        canvas.line(0.85 * inch, LETTER[1] - 0.6 * inch, LETTER[0] - 0.85 * inch, LETTER[1] - 0.6 * inch)

        canvas.setStrokeColor(RULE)
        canvas.line(0.85 * inch, 0.5 * inch, LETTER[0] - 0.85 * inch, 0.5 * inch)
        canvas.setFillColor(SLATE_MUTED)
        canvas.setFont("Helvetica", 7.5)
        canvas.drawString(0.85 * inch, 0.36 * inch, f"{role_label} Training Packet")
        canvas.drawRightString(LETTER[0] - 0.85 * inch, 0.36 * inch, "v2026.20.8")
        canvas.restoreState()

    return _on_page
