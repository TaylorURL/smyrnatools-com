"""The shop manager's packet: its role section and its content."""
from reportlab.lib.units import inch
from reportlab.platypus import PageBreak

from training_packets.AppScreenUtility import m_maintenance_log, m_status_pills
from training_packets.PacketLayoutUtility import lead, section, step, subsection, table, tip, warn


def body_shop_manager():
    items = section("Your day", eyebrow="04")
    items.extend(lead("The Maintenance Log is your Dashboard. Open it first."))
    items.extend(m_maintenance_log())

    items.extend(subsection("Open the shop"))
    items.extend(step(1, "Reporting → Maintenance",
                      "Lands on Maintenance Log tab."))
    items.extend(step(2, "Filter to Overdue",
                      "These don't move to tomorrow."))
    items.extend(step(3, "Filter to Due Soon",
                      "Tomorrow's work. Plan the bays now."))
    items.extend(step(4, "Check the right rail",
                      "Pending Reviews are technician submissions bottlenecking the floor."))
    items.extend(step(5, "Walk the floor with the list",
                      "Pull up the log on your phone in the bay."))
    items.append(PageBreak())

    items.extend(section("Asset arrives", eyebrow="05"))
    items.extend(
        lead(
            "Mark it In Shop the moment it rolls in - not when the tech picks it up. "
            "PM spare-ratio math depends on you."
        )
    )
    items.extend(m_status_pills("Mixer"))

    items.extend(step(1, "Open the right asset list",
                      "Mixers, Tractors, Trailers, Heavy Equipment, or Pickup Trucks."))
    items.extend(step(2, "Click the row",
                      "Detail panel opens."))
    items.extend(step(3, "Pick In Shop",
                      "Two words. Matches the dropdown."))
    items.extend(step(4, "Comment with symptom and tech",
                      "'Rear seal leak - Garcia working it' is enough."))
    items.extend(step(5, "Save",
                      "Plant's spare count updates instantly."))
    items.append(PageBreak())

    items.extend(section("Forms", eyebrow="06"))

    items.extend(subsection("Author a new template"))
    items.extend(step(1, "Maintenance → Manage Forms",
                      "Second tab on the Maintenance screen."))
    items.extend(step(2, "Click Create form",
                      "Blank template opens."))
    items.extend(step(3, "Name and frequency",
                      "Name it clearly ('Quarterly brake inspection'). Pick frequency."))
    items.extend(step(4, "Add fields",
                      "Text, number, dropdown, checkbox, photo, signature. Keep it lean."))
    items.extend(step(5, "Save",
                      "Now assignable to assets."))

    items.extend(subsection("Review a submission"))
    items.extend(step(1, "Open Maintenance Log",
                      "Right rail shows Pending Reviews."))
    items.extend(step(2, "Click a submission",
                      "Completed form opens with all fields and photos."))
    items.extend(step(3, "Verify required fields and photos",
                      "Cross-check hours / mileage against history."))
    items.extend(step(4, "Approve or Return-to-draft",
                      "If returning, name the specific field that needs work."))
    items.extend(
        tip(
            "If a technician routinely sends incomplete forms, walk them through one in person. "
            "Returning via the system rarely sticks on its own."
        )
    )
    items.append(PageBreak())

    items.extend(section("Long-term shop", eyebrow="07"))
    items.extend(
        lead(
            "30+ days in shop becomes a long-term concern visible to PMs and the GM. That's your cue to decide."
        )
    )
    rows = [
        ["Decision", "When to choose", "Tell"],
        ["Continue repair", "Path to service exists within a reasonable horizon.", "PM - commit to a return date."],
        ["Send to vendor", "Beyond your shop's capability.", "PM + GM - update asset record with vendor."],
        ["Retire", "Repair cost approaches replacement cost.", "GM - works with finance."],
    ]
    items.append(table(rows, col_widths=[1.5 * inch, 3.2 * inch, 2.1 * inch]))
    items.extend(
        warn(
            "Don't let an asset sit at 30+ days without a call. "
            "PMs can't plan around 'maybe.' 'Retiring this one' beats indefinite limbo."
        )
    )
    items.append(PageBreak())
    return items


SHOP_MANAGER = {
    "role_label": "Shop Manager",
    "role_tagline": "Maintenance, inspections, shop throughput.",
    "output_file": "Smyrna_Tools_Training_Shop_Manager.pdf",
    "summary": [
        "You own the maintenance lifecycle of every rolling and stationary asset. "
        "The Maintenance module is your floor system: due/overdue work, history, review queue, form templates.",
        "This packet covers the Maintenance Log top to bottom and the calls you make "
        "when an asset has been in the shop too long.",
    ],
    "responsibilities": [
        "Triage the Maintenance Log every morning - Overdue first, Due Soon second.",
        "Move assets to and from In Shop status the moment they arrive and depart.",
        "Review and approve technician submissions.",
        "Author and maintain form templates.",
        "Generate regulatory PDFs on the day an inspection completes.",
    ],
    "quick_daily": [
        {"title": "Open the Maintenance Log", "body": "Filter to Overdue. Then Due Soon. That's today."},
        {"title": "Mark arriving assets In Shop", "body": "Same minute the truck rolls in."},
        {"title": "Clear Pending Reviews", "body": "These bottleneck the technicians. Move them daily."},
    ],
    "quick_weekly": [
        {"title": "Audit form templates", "body": "Field skipped 80% of the time? Make it optional or remove."},
        {"title": "Long-term shop review", "body": "Anything past 30 days needs a decision."},
    ],
    "quick_screens": [
        {"need": "See today's work", "screen": "Maintenance Log - Overdue", "path": "Reporting → Maintenance"},
        {"need": "Mark asset In Shop", "screen": "Asset detail", "path": "Assets → (type) → row"},
        {"need": "Review a submission", "screen": "Pending Reviews rail", "path": "Reporting → Maintenance"},
        {"need": "Create new form", "screen": "Manage Forms tab", "path": "Reporting → Maintenance → Manage Forms"},
        {"need": "Generate inspection PDF", "screen": "Approved submission", "path": "Reporting → Maintenance"},
    ],
    "dashboard_intro": (
        "The Dashboard gives useful context, but your real home screen is the Maintenance Log. "
        "Bookmark it."
    ),
    "body_builder": body_shop_manager,
}
