"""The plant manager's packet: its role section and its content."""
from reportlab.lib.units import inch
from reportlab.platypus import PageBreak

from training_packets.AppScreenUtility import m_pm_report, m_status_pills
from training_packets.PacketLayoutUtility import (
    body,
    lead,
    note,
    section,
    step,
    subsection,
    table,
    tip,
    warn,
)


def body_plant_manager():
    items = section("Weekly report", eyebrow="04")
    items.extend(lead("Saturday. Five minutes if your statuses are current."))
    items.extend(m_pm_report())

    items.extend(subsection("Field by field"))
    rows = [
        ["Field", "Source", "Your job"],
        ["Yardage", "Auto-pulled from Plant Production.", "Spot-check. Don't retype."],
        ["Total Hours", "Auto-pulled from time records.", "Spot-check. Flag your DM if off."],
        ["Operators sent", "You enter one row per helper.",
         "Click Add operator. Destination plant. Operator. Hours."],
        ["YPH", "App calculates yardage / hours.",
         "Read the grade pill. No action needed."],
    ]
    items.append(table(rows, col_widths=[1.4 * inch, 2.6 * inch, 2.8 * inch]))

    items.extend(subsection("Steps"))
    items.extend(step(1, "Open Reporting → Reports",
                      "Reports hub opens on the My Reports tab."))
    items.extend(step(2, "Find the Plant Manager card for this week",
                      "Yellow dot = due. Red dot = overdue."))
    items.extend(step(3, "Click the card to open the form",
                      "Operators-sent table on left. YPH metric on right."))
    items.extend(step(4, "Add each operator you sent out",
                      "Add operator → destination plant → operator → hours."))
    items.extend(step(5, "Click Submit",
                      "Card turns green. Your DM is notified."))
    items.extend(
        note(
            "Save draft if you need to come back. Drafts auto-save every few seconds.",
            label="Drafts",
        )
    )
    items.append(PageBreak())

    items.extend(section("Fleet", eyebrow="05"))
    items.extend(lead("Update status the same shift it changes. Comments survive forever."))
    items.extend(m_status_pills("Mixer"))

    items.extend(subsection("Change a status"))
    items.extend(step(1, "Open Assets → Mixers (or Tractors / Trailers / Heavy Equipment / Pickup Trucks)",
                      "List shows every asset at your plant for the current region."))
    items.extend(step(2, "Click the asset row",
                      "Detail panel opens."))
    items.extend(step(3, "Open the Status dropdown",
                      "Pick exactly: Active, Spare, In Shop, or Retired."))
    items.extend(step(4, "Write a quick comment",
                      "Always say why. 'Rear seal leak - shop 5/13' beats 'shop'."))
    items.extend(step(5, "Save",
                      "Logged in asset history with your name and timestamp."))
    items.extend(
        tip(
            "Attach a phone photo to the comment if you have one. "
            "The shop manager sees it when they open the asset."
        )
    )
    items.append(PageBreak())

    items.extend(section("Lost loads and quality", eyebrow="06"))

    items.extend(subsection("Lost load - spilled, rejected, returned"))
    items.extend(
        body(
            "Use this when concrete didn't get delivered. Open it before the truck reaches the yard."
        )
    )
    items.extend(step(1, "Reporting → Reports → Quick Rail → Lost Load Report"))
    items.extend(step(2, "Pick the truck and order",
                      "Both are on the original ticket."))
    items.extend(step(3, "Choose a root cause",
                      "Spilled, customer rejected, ticket error. Be honest."))
    items.extend(step(4, "Narrative and photos",
                      "Two phone photos beats one paragraph."))
    items.extend(step(5, "Submit",
                      "QC Manager and your DM are notified instantly."))
    items.extend(warn("When in doubt, file it. Deleting an extra is easy. Adding a week later is hard."))

    items.extend(subsection("Quality issue - delivered but defective"))
    items.extend(
        body(
            "Different from lost load. Use this when concrete <i>was</i> delivered but had a problem - "
            "slump, mix, late, customer complaint."
        )
    )
    items.extend(step(1, "Reporting → Reports → Quality",
                      "Or use the Quality Issues side rail."))
    items.extend(step(2, "Click New quality issue",
                      "A modal opens."))
    items.extend(step(3, "Fill order, ticket, mix, category, severity",
                      "Severity controls whether it pages QC now or shows in their daily roll-up."))
    items.extend(step(4, "Describe, attach photos, submit",
                      "QC owns the resolution. You'll see updates on the thread."))

    items.append(PageBreak())
    return items


PLANT_MANAGER = {
    "role_label": "Plant Manager",
    "role_tagline": "Every shift, every truck, every yard.",
    "output_file": "Smyrna_Tools_Training_Plant_Manager.pdf",
    "summary": [
        "You run the day at your plant. Smyrna Tools is the screen you keep open - "
        "it tracks every asset, every operator, and every report tied to your facility.",
        "This packet is short on theory and long on exact button clicks. "
        "It's designed to make you self-sufficient in one read.",
    ],
    "responsibilities": [
        "Submit the Plant Manager Report every Saturday.",
        "Keep asset statuses current the day they change.",
        "File a Lost Load Report when a load is spilled, returned, or rejected.",
        "File a Quality Issue when concrete is delivered but defective.",
        "Coordinate operator-sharing with neighbor plants and log it.",
    ],
    "quick_daily": [
        {"title": "Open the Dashboard", "body": "Scan Alerts and Fleet. Anything red is your first decision."},
        {"title": "Update asset statuses", "body": "Active / Spare / In Shop / Retired - same day, every change."},
        {"title": "Clear Notifications", "body": "Bell icon. Each item deep-links to the screen that needs you."},
    ],
    "quick_weekly": [
        {"title": "Saturday: submit weekly report", "body": "Reporting → Reports → Plant Manager card."},
        {"title": "Monday: read DM feedback", "body": "Fix anything returned to draft and resubmit."},
    ],
    "quick_screens": [
        {"need": "Submit weekly report", "screen": "Reports hub", "path": "Reporting → Reports"},
        {"need": "Change mixer status", "screen": "Mixer detail", "path": "Assets → Mixers"},
        {"need": "Report a spilled load", "screen": "Lost Load modal", "path": "Reporting → Reports → Quick Rail"},
        {"need": "File a quality issue", "screen": "Quality Issue modal", "path": "Reporting → Reports → Quality"},
        {"need": "See trucks in shop", "screen": "Dashboard - Fleet", "path": "Dashboard"},
        {"need": "Check shop alerts", "screen": "Dashboard - Alerts", "path": "Dashboard"},
    ],
    "dashboard_intro": (
        "Your Dashboard shows just your plant. The Alerts card is the most important - "
        "anything red is a decision before dispatch finalizes."
    ),
    "body_builder": body_plant_manager,
}
