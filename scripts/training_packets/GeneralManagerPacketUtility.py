"""The general manager's packet: its role section and its content."""
from reportlab.lib.units import inch
from reportlab.platypus import PageBreak, Paragraph

from training_packets.AppScreenUtility import m_gm_report
from training_packets.PacketLayoutUtility import (
    body,
    lead,
    section,
    step,
    subsection,
    table,
    tip,
    warn,
)
from training_packets.PacketStyleConstants import BODY


def body_general_manager():
    items = section("Your cadence", eyebrow="04")
    items.extend(lead("15-20 minutes a day. The reading is the work."))

    items.extend(subsection("Monday morning (30 min)"))
    items.extend(step(1, "Dashboard, region picker on All Regions",
                      "Headline cards roll up the whole org."))
    items.extend(step(2, "Read every District Manager report",
                      "Reports → Review. Comment on at least one."))
    items.extend(step(3, "Scan escalated PM reports",
                      "DMs flag specific PM reports for your eyes."))
    items.extend(step(4, "Pick 2-3 items for the leadership call",
                      "Specifics, not generalities."))

    items.extend(subsection("Daily pulse (10 min)"))
    rows = [
        ["Metric", "Source", "Watch for"],
        ["Yardage vs. plan", "Dashboard headline", "Sharp drop without a known cause."],
        ["Open quality issues", "Quality tab", "Rising weekly trend."],
        ["Long-term shop", "Dashboard alerts", "New 30+ day entries."],
        ["Late reports", "Reports - Review", "Red flag on any role."],
    ]
    items.append(table(rows, col_widths=[1.8 * inch, 2.0 * inch, 3.0 * inch]))
    items.append(PageBreak())

    items.extend(section("General Manager report", eyebrow="05"))
    items.extend(
        lead(
            "Unlike the others, the GM report is numerical and per-plant. "
            "Eight numbers per plant. Last week and variance auto-fill."
        )
    )
    items.extend(m_gm_report())

    items.extend(subsection("Steps"))
    items.extend(step(1, "Reporting → Reports",
                      "Find the General Manager card for this week."))
    items.extend(step(2, "Fill the eight numbers for each plant",
                      "# Operators, # Runnable Trucks, Down Trucks, Operators Starting, Leaving, Training, Total Yardage, Total Hours."))
    items.extend(step(3, "Add a short note per plant",
                      "Optional but useful. One sentence."))
    items.extend(step(4, "Click Generate AI",
                      "Drafts a regional summary. Edit before submitting."))
    items.extend(step(5, "Submit",
                      "Board and reviewers notified."))
    items.extend(
        warn(
            "All eight rows per plant are required. Type 0 if the answer is zero - "
            "leaving fields blank blocks submission."
        )
    )
    items.append(PageBreak())

    items.extend(section("Reviewing reports", eyebrow="06"))
    items.extend(lead("You see every weekly report. Read them in priority order."))

    rows = [
        ["Report", "Cadence", "Your engagement"],
        ["District Manager", "Weekly (Sundays)", "Read every one. Comment on at least one."],
        ["NRMCA", "Weekly", "Compare against industry benchmarks."],
        ["Quality Control Manager", "Weekly", "Read recap. Follow up on themes."],
        ["Safety / Environmental", "Weekly", "Read every incident."],
        ["Plant Manager", "Weekly (Saturdays)", "Skim approved. Deep-dive on flagged plants."],
        ["Aggregate Production", "Weekly", "Skim totals. Investigate sharp swings."],
        ["Lost Load", "Ad-hoc", "Review patterns monthly."],
    ]
    items.append(table(rows, col_widths=[2.2 * inch, 1.6 * inch, 3.0 * inch]))
    items.extend(
        tip(
            "Public recognition. Private correction. "
            "Route corrective feedback through the DM - direct comments on a PM report "
            "undermine the DM's authority."
        )
    )
    items.append(PageBreak())

    items.extend(section("Looking across the organization", eyebrow="07"))

    items.extend(subsection("Leaderboards"))
    items.extend(
        body(
            "Ranking plants, regions, and individuals on a variety of metrics. "
            "When you spot an outlier, ask <i>what is the story behind this?</i> before drawing conclusions."
        )
    )
    rows = [
        ["Leaderboard", "Shows"],
        ["Plant Production", "Yardage and load count per plant, week over week."],
        ["Fleet Utilization", "Active vs. spare vs. shop per plant."],
        ["Quality Compliance", "Issues opened and resolved per plant."],
        ["Report Compliance", "On-time vs. late vs. missing per role."],
    ]
    items.append(table(rows, col_widths=[2.2 * inch, 4.6 * inch]))

    items.extend(subsection("NRMCA benchmarks"))
    items.extend(
        body(
            "Reporting → Calibrations &amp; Certifications. "
            "Treat industry benchmarks as context, not a target. "
            "A plant below average in a tight labor market may still be the best in its region."
        )
    )

    items.extend(subsection("Approving elevated actions"))
    items.extend(
        body(
            "Some actions require role weight above 75 (yours). DMs escalate when their permissions aren't enough."
        )
    )
    for line in [
        "Mark a new role as eligible for plant assignment.",
        "Re-open a submitted report so a PM can fix a number.",
        "Adjust district-level plant assignments after an org change.",
    ]:
        items.append(Paragraph(f"<font color='#9CA3AF'>—</font>  {line}", BODY))
    items.extend(
        warn(
            "Always confirm verbally or by email before approving. "
            "The system message alone isn't enough context."
        )
    )
    items.append(PageBreak())
    return items


GENERAL_MANAGER = {
    "role_label": "General Manager",
    "role_tagline": "Strategic visibility. Weekly accountability. The whole org, on one screen.",
    "output_file": "Smyrna_Tools_Training_General_Manager.pdf",
    "summary": [
        "You have the broadest view in Smyrna Tools - every region, every plant, every report. "
        "The platform is built to give you the data you need to lead without chasing spreadsheets.",
        "This packet covers your weekly cadence, the per-plant GM Report, "
        "and the cross-region screens where you spend most of your time.",
    ],
    "responsibilities": [
        "Submit the General Manager Report every Sunday - per-plant detail across the org.",
        "Review District Manager Reports and any escalated PM Reports.",
        "Monitor company-wide KPIs - yardage, utilization, quality, lost loads.",
        "Approve elevated actions when DMs escalate.",
        "Set the tone for data quality with your own report.",
    ],
    "quick_daily": [
        {"title": "Dashboard - All Regions", "body": "Headline cards roll up the whole org. 60-second read."},
        {"title": "Late reports", "body": "Anyone past their deadline shows in red."},
        {"title": "Long-term shop watch", "body": "New entries here are the leading indicator of asset issues."},
    ],
    "quick_weekly": [
        {"title": "Monday: read every DM Report", "body": "Reports → Review. Comment publicly on at least one."},
        {"title": "Sunday: submit GM Report", "body": "Eight numbers per plant, plus the AI summary."},
    ],
    "quick_screens": [
        {"need": "Submit GM Report", "screen": "Reports hub", "path": "Reporting → Reports"},
        {"need": "Read DM Reports", "screen": "Review tab", "path": "Reporting → Reports → Review"},
        {"need": "All-region rollup", "screen": "Dashboard", "path": "Dashboard (All Regions)"},
        {"need": "Industry benchmarks", "screen": "NRMCA module", "path": "Reporting → Calibrations & Certifications"},
        {"need": "Approve elevated action", "screen": "Admin screen", "path": "Admin → (section)"},
    ],
    "dashboard_intro": (
        "Switch the region picker to All Regions. "
        "The headline cards are designed for a 60-second read."
    ),
    "body_builder": body_general_manager,
}
