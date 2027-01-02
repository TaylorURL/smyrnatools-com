"""The sections every packet has, in the order they are joined. Each but the last ends with a page
break, so every section starts on a new page."""
from reportlab.lib.units import inch
from reportlab.platypus import PageBreak, Paragraph, Spacer, Table, TableStyle

from training_packets.AppScreenUtility import m_dashboard, m_login, m_top_nav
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
from training_packets.PacketColorConstants import RULE
from training_packets.PacketStyleConstants import (
    BODY,
    COVER_META,
    COVER_PRODUCT,
    COVER_SUB,
    COVER_TITLE,
    TABLE_CELL,
    TABLE_CELL_MUTED,
)


def build_cover(role_label, role_tagline):
    return [
        Spacer(1, 2.4 * inch),
        Paragraph("SMYRNA TOOLS - TRAINING PACKET", COVER_PRODUCT),
        Spacer(1, 18),
        Paragraph(role_label, COVER_TITLE),
        Spacer(1, 14),
        Paragraph(role_tagline, COVER_SUB),
        Spacer(1, 2.0 * inch),
        Paragraph(
            "Read once cover to cover. Keep open as a reference.",
            COVER_META,
        ),
        PageBreak(),
    ]


def build_at_a_glance(role_label, daily, weekly, screens):
    items = section("At a glance", eyebrow="Start here")
    items.extend(
        lead(
            "If you only remember one page, make it this one."
        )
    )

    items.extend(subsection("Every day"))
    rows = [["", "Action"]]
    for d in daily:
        rows.append([f"{daily.index(d) + 1:02d}", f"<b>{d['title']}.</b>  <font color='#4B5563'>{d['body']}</font>"])
    items.append(table(rows, col_widths=[0.5 * inch, 6.3 * inch], header=False))

    items.extend(subsection("Every week"))
    rows = [["", "Action"]]
    for d in weekly:
        rows.append([f"{weekly.index(d) + 1:02d}", f"<b>{d['title']}.</b>  <font color='#4B5563'>{d['body']}</font>"])
    items.append(table(rows, col_widths=[0.5 * inch, 6.3 * inch], header=False))

    items.extend(subsection("Where to find things"))
    rows = [["Need", "Screen", "Path"]]
    for s in screens:
        rows.append([s["need"], s["screen"], s["path"]])
    items.append(table(rows, col_widths=[1.9 * inch, 2.2 * inch, 2.7 * inch]))

    items.append(PageBreak())
    return items


def build_welcome(role_label, summary, responsibilities):
    items = section(f"Welcome, {role_label}", eyebrow="01")
    for p in summary:
        items.extend(body(p))

    items.extend(subsection("Your responsibilities"))
    rows = [["#", "Responsibility"]]
    for idx, resp in enumerate(responsibilities, 1):
        rows.append([f"{idx:02d}", resp])
    items.append(table(rows, col_widths=[0.5 * inch, 6.3 * inch], header=False))
    items.append(PageBreak())
    return items


def build_getting_started():
    items = section("Getting started", eyebrow="02")
    items.extend(lead("Sign in, find your way around, pick the right region."))

    items.extend(subsection("Sign in"))
    items.extend(step(1, "Go to smyrnatools.com",
                      "Chrome, Edge, or Safari. On a phone, type it into the address bar."))
    items.extend(step(2, "Enter your work email",
                      "The email your administrator provided."))
    items.extend(step(3, "Enter your password",
                      "First time only - you may be prompted to set a new one. 12+ characters with letters, numbers, a symbol."))
    items.extend(step(4, "Click Sign in",
                      "You'll land on the Dashboard."))
    items.extend(m_login())
    items.extend(
        tip(
            "If the reset email doesn't arrive within five minutes, your account may be Locked or Terminated. "
            "Ask your administrator."
        )
    )

    items.extend(subsection("Top navigation"))
    items.extend(
        body(
            "Everything starts from the dark bar at the top. Menus you can't use are hidden, "
            "so don't worry if your bar looks shorter than someone else's."
        )
    )
    items.extend(m_top_nav())

    items.extend(subsection("Region picker"))
    items.extend(
        body(
            "The picker on the top-right decides which plants and assets you see. "
            "If you cover multiple regions, switch between them here. Your last choice is remembered."
        )
    )
    items.extend(
        warn(
            "If a screen looks empty, the region is the first thing to check."
        )
    )
    items.append(PageBreak())
    return items


def build_dashboard(intro):
    items = section("Dashboard", eyebrow="03")
    items.extend(lead(intro))
    items.extend(m_dashboard())

    rows = [
        ["Section", "What it tells you", "When to act"],
        ["Alerts", "Anything that needs a decision - shop, quality, missing reports.", "Anything red: same day."],
        ["Schedule", "Today's plan. Orders booked, what each plant is running.", "Before the first dispatch call."],
        ["Fleet", "Active / Spare / In Shop counts per asset type.", "If 'In Shop' is high, borrow trucks."],
        ["People", "Who's clocked in. Light duty. Starting this week.", "Before assigning today's work."],
    ]
    items.append(table(rows, col_widths=[0.95 * inch, 3.55 * inch, 2.3 * inch]))
    items.append(PageBreak())
    return items


def build_troubleshooting():
    items = section("Troubleshooting", eyebrow="When things look wrong")
    rows = [
        ["Symptom", "Cause", "Fix"],
        ["Grey 'Locked' overlay", "Your role is guest-only.", "Ask your administrator to upgrade you."],
        ["Grey 'Terminated' overlay", "HR marked your account terminated.", "Call HR or your administrator."],
        ["Fewer plants than expected", "Wrong region selected.", "Top-right: pick the correct region."],
        ["Submit does nothing", "A required field is missing.", "Scroll up. Red fields are missing."],
        ["'Forbidden: insufficient privileges'", "Your role weight is below the threshold.", "Have a DM or GM perform it."],
        ["Numbers don't refresh", "Cached page.", "Cmd-Shift-R (Mac) or Ctrl-Shift-R (Windows)."],
        ["Lost a form", "Drafts autosave - it's still there.", "Reopen the form. Your draft loads."],
        ["Can't find an operator or asset", "A filter is hiding it.", "Clear filters with the X. Search again."],
    ]
    items.append(table(rows, col_widths=[1.9 * inch, 2.3 * inch, 2.6 * inch]))
    items.append(PageBreak())
    return items


def build_help():
    items = section("Getting unstuck", eyebrow="Who to ask")

    items.extend(subsection("Self-serve first"))
    items.extend(step(1, "Use the Dashboard chat",
                      "Type plain English. It answers questions about your fleet."))
    items.extend(step(2, "Check Notifications",
                      "Bell icon shows recent system events with deep links."))
    items.extend(step(3, "Hover over icons",
                      "Every icon-only button has a label on hover."))

    items.extend(subsection("Ask your administrator"))
    for line in [
        "You can't see a plant, region, or report you should have access to.",
        "Your role changed and the new screens aren't appearing.",
        "Data is clearly wrong - negative counts, missing days, duplicates.",
        "A red error appears that isn't in the troubleshooting table.",
    ]:
        items.append(Paragraph(f"<font color='#9CA3AF'>—</font>  {line}", BODY))

    items.extend(subsection("Reporting a bug"))
    items.extend(step(1, "Screenshot the screen",
                      "Capture exactly what you see, including any error."))
    items.extend(step(2, "Note the time and what you clicked",
                      "The engineering team can find the matching log entry."))
    items.extend(step(3, "Send to your administrator",
                      "They route to engineering. Don't post screenshots publicly."))

    items.append(PageBreak())
    return items


def build_acknowledgement(role_label):
    items = section("Acknowledgement", eyebrow="Final page")
    items.extend(
        lead(
            f"After completing this packet, sign below to confirm you've read and understood "
            f"your responsibilities as a {role_label}."
        )
    )

    rows = [
        ["Full name", ""],
        ["Employee ID", ""],
        ["Plant / region", ""],
        ["Date completed", ""],
        ["Your signature", ""],
        ["Trainer name", ""],
        ["Trainer signature", ""],
    ]
    para_rows = []
    for r in rows:
        para_rows.append([Paragraph(r[0], TABLE_CELL_MUTED), Paragraph(r[1], TABLE_CELL)])
    t = Table(para_rows, colWidths=[1.8 * inch, 5.0 * inch])
    t.setStyle(
        TableStyle(
            [
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("LINEBELOW", (0, 0), (-1, -1), 0.5, RULE),
                ("TOPPADDING", (0, 0), (-1, -1), 18),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 18),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
            ]
        )
    )
    items.append(t)
    return items
