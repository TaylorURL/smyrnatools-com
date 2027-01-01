"""Builds the text styles the training packets use."""
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet

from training_packets.PacketColorConstants import INK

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
