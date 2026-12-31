"""The district manager's packet: its role section and its content."""
from reportlab.lib.units import inch
from reportlab.platypus import PageBreak, Paragraph

from training_packets.AppScreenUtility import m_dm_report
from training_packets.PacketLayoutUtility import (
    lead,
    note,
    section,
    step,
    subsection,
    table,
    tip,
    warn,
)
from training_packets.PacketStyleConstants import BODY


def body_district_manager():
    items = section("Your week", eyebrow="04")
    items.extend(lead("Two non-negotiables: submit your report Sunday. Approve every PM report by Monday."))

    rows = [
        ["Day", "What you do", "Where"],
        ["Mon", "Read weekend output. Set priorities.", "Dashboard - Schedule + Fleet"],
        ["Tue", "Plant visits. Use the app on mobile.", "Mobile - any view"],
        ["Wed", "Mid-week pulse. Yardage and quality trends.", "Dashboard, Quality tab"],
        ["Thu", "Address shop and quality. Coordinate sharing.", "Maintenance, Review"],
        ["Fri", "Confirm PM reports are on track.", "Reports - My Reports"],
        ["Sat", "Spot-check that PMs submitted.", "Reports - Review"],
        ["Sun", "Write DM report. Review all PMs.", "Reports - DM card + Review"],
    ]
    items.append(table(rows, col_widths=[0.6 * inch, 3.6 * inch, 2.6 * inch]))
    items.append(PageBreak())

    items.extend(section("District Manager report", eyebrow="05"))
    items.extend(lead("Six free-text boxes, one per weekday. 3-5 sentences each. Brevity is a feature."))
    items.extend(m_dm_report())

    items.extend(subsection("Anatomy of a good daily recap"))
    rows = [
        ["Element", "Example"],
        ["What ran", "District poured 2,140 yards across 14 loads."],
        ["What broke", "Plant 41 mixer 308 down with a hydraulic leak - shop."],
        ["What you did", "Borrowed Plant 38 mixer 412 to cover three afternoon pours."],
        ["What's next", "Following up with shop on 308 return date Monday."],
    ]
    items.append(table(rows, col_widths=[1.5 * inch, 5.3 * inch]))
    items.extend(
        tip(
            "Block 30 minutes every Sunday. Same time every week. "
            "Momentum beats trying to remember Wednesday on Sunday night."
        )
    )
    items.append(PageBreak())

    items.extend(section("Reviewing PM reports", eyebrow="06"))
    items.extend(
        lead(
            "Approve without reading and you propagate bad data upward. "
            "Treat each review as a quick quality check."
        )
    )

    items.extend(step(1, "Open Reporting → Reports → Review",
                      "Each report shows Awaiting / Approved / Returned."))
    items.extend(step(2, "Click each report",
                      "Form opens read-only with side-by-side last week."))
    items.extend(step(3, "Sanity-check yardage and hours",
                      "Big swings (>20%) without a note are the usual issue."))
    items.extend(step(4, "Approve or Return-to-draft",
                      "Include a one-sentence reason if you return."))
    items.extend(
        warn(
            "Never edit a PM's submitted report yourself. Return it. "
            "Editing their numbers erodes their ownership of them."
        )
    )

    items.extend(subsection("Watch for"))
    for line in [
        "Yardage swings more than 20% week-over-week with no note.",
        "Hours and yardage that don't track together.",
        "Operator-sharing rows missing from the receiving plant's report.",
        "Empty or copy-pasted comments week after week.",
    ]:
        items.append(Paragraph(f"<font color='#9CA3AF'>—</font>  {line}", BODY))
    items.append(PageBreak())

    items.extend(section("Assigning users to plants", eyebrow="07"))
    items.extend(lead("You can assign anyone in your district to one or more plants."))

    items.extend(step(1, "Open People → Managers",
                      "Every manager in your district."))
    items.extend(step(2, "Click the manager",
                      "Detail panel opens with plant assignments at the top."))
    items.extend(step(3, "Check or uncheck plants",
                      "Only plants in your district appear. Takes effect on their next sign-in."))
    items.extend(step(4, "Save",
                      "Green toast confirms."))
    items.extend(
        note(
            "Only roles your administrator has marked <i>eligible</i> appear in the picker. "
            "If a role is missing, ask the administrator - don't substitute a different role.",
            label="Eligibility",
        )
    )
    items.append(PageBreak())
    return items


DISTRICT_MANAGER = {
    "role_label": "District Manager",
    "role_tagline": "Multi-plant oversight. Weekly cadence. District-wide accountability.",
    "output_file": "Smyrna_Tools_Training_District_Manager.pdf",
    "summary": [
        "You are accountable for the operational health of every plant in your district. "
        "Smyrna Tools rolls up the whole district into one view, "
        "plus the review queue you use to keep PM reports honest.",
        "This packet covers your weekly rhythm, the Review tab top to bottom, "
        "and the admin actions only DMs can take.",
    ],
    "responsibilities": [
        "Submit the District Manager Report every Sunday.",
        "Review and approve every Plant Manager Report before Monday.",
        "Monitor district-wide utilization, spare ratios, and long-term shop assets.",
        "Coordinate cross-plant operator sharing.",
        "Assign Plant Managers and Shop Managers to the correct plants.",
    ],
    "quick_daily": [
        {"title": "Dashboard - district view", "body": "Scan Alerts for red items across every plant."},
        {"title": "Quality tab", "body": "New issues show with a red dot."},
        {"title": "Clear Notifications", "body": "Bell icon. Each one deep-links."},
    ],
    "quick_weekly": [
        {"title": "Sunday: submit DM Report", "body": "Six weekday recaps. About 30 minutes."},
        {"title": "Sunday + Monday: review PM Reports", "body": "Read all. Approve or return-to-draft with a reason."},
    ],
    "quick_screens": [
        {"need": "Submit your DM Report", "screen": "Reports hub", "path": "Reporting → Reports"},
        {"need": "Approve PM Reports", "screen": "Review tab", "path": "Reporting → Reports → Review"},
        {"need": "Assign plants to a manager", "screen": "Manager detail", "path": "People → Managers"},
        {"need": "District fleet rollup", "screen": "Dashboard - Fleet", "path": "Dashboard"},
        {"need": "Compare plants", "screen": "Leaderboards", "path": "Dashboard - Fleet section"},
    ],
    "dashboard_intro": (
        "Switch the region picker to your district view. "
        "The Alerts and People sections are your morning anchors."
    ),
    "body_builder": body_district_manager,
}
