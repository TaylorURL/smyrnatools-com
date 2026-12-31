"""Generate role-specific Smyrna Tools training packet PDFs into ../training/.
Color only on real UI elements (status pills, alerts); all else is black on white with grey rules."""
from pathlib import Path

from reportlab.lib.pagesizes import LETTER
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate

from training_packets.DistrictManagerPacketUtility import DISTRICT_MANAGER
from training_packets.GeneralManagerPacketUtility import GENERAL_MANAGER
from training_packets.PacketSectionUtility import (
    build_acknowledgement,
    build_at_a_glance,
    build_cover,
    build_dashboard,
    build_getting_started,
    build_help,
    build_troubleshooting,
    build_welcome,
)
from training_packets.PageChromeUtility import cover_page, page_chrome_factory
from training_packets.PlantManagerPacketUtility import PLANT_MANAGER
from training_packets.ShopManagerPacketUtility import SHOP_MANAGER

REPO_ROOT = Path(__file__).resolve().parent.parent
OUTPUT_DIR = REPO_ROOT / "training"


def build_packet(spec):
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    out = OUTPUT_DIR / spec["output_file"]
    doc = SimpleDocTemplate(
        str(out),
        pagesize=LETTER,
        leftMargin=0.85 * inch,
        rightMargin=0.85 * inch,
        topMargin=0.85 * inch,
        bottomMargin=0.75 * inch,
        title=f"Smyrna Tools - {spec['role_label']} Training",
        author="Smyrna Tools",
    )

    story = []
    story.extend(build_cover(spec["role_label"], spec["role_tagline"]))
    story.extend(
        build_at_a_glance(
            spec["role_label"],
            spec["quick_daily"],
            spec["quick_weekly"],
            spec["quick_screens"],
        )
    )
    story.extend(build_welcome(spec["role_label"], spec["summary"], spec["responsibilities"]))
    story.extend(build_getting_started())
    story.extend(build_dashboard(spec["dashboard_intro"]))
    story.extend(spec["body_builder"]())
    story.extend(build_troubleshooting())
    story.extend(build_help())
    story.extend(build_acknowledgement(spec["role_label"]))

    on_later = page_chrome_factory(spec["role_label"])
    doc.build(story, onFirstPage=cover_page, onLaterPages=on_later)
    return out


def main():
    # Each packet holds its content and a "body_builder" for the one section that differs by role.
    # To add a role, add its packet file and list it here.
    for spec in (PLANT_MANAGER, DISTRICT_MANAGER, SHOP_MANAGER, GENERAL_MANAGER):
        out = build_packet(spec)
        print(f"Wrote {out}")


if __name__ == "__main__":
    main()
