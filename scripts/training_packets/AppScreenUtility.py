"""One builder per app screen the packets illustrate. These are shared across roles, so a change
here shows up in every packet that references the screen."""
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.units import inch
from reportlab.platypus import Paragraph, Spacer, Table, TableStyle

from training_packets.PacketColorConstants import (
    INK,
    RULE,
    RULE_DARK,
    SOFT,
    UI_AMBER,
    UI_BLUE,
    UI_GRAY,
    UI_GREEN,
    UI_RED,
    UI_TEAL,
)
from training_packets.PacketStyleConstants import (
    BODY,
    BODY_TIGHT,
    CONTENT_WIDTH,
    EYEBROW,
    SMALL,
    TABLE_CELL_MUTED,
    TABLE_HEAD,
)
from training_packets.PacketStyleUtility import style
from training_packets.ScreenMockupUtility import btn, btn_row, mockup, pill, pill_row


def m_login():
    field = lambda label, val: Table(
        [
            [Paragraph(label.upper(), EYEBROW)],
            [Paragraph(val, BODY_TIGHT)],
        ],
        colWidths=[CONTENT_WIDTH * inch - 28],
        style=TableStyle(
            [
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                ("TOPPADDING", (0, 0), (-1, -1), 0),
                ("BOTTOMPADDING", (0, 1), (-1, 1), 6),
                ("LINEBELOW", (0, 1), (-1, 1), 0.6, INK),
            ]
        ),
    )
    return mockup(
        "Sign-in screen",
        Paragraph("<b>Smyrna Ready Mix</b>", BODY),
        Paragraph("Welcome back.", SMALL),
        Spacer(1, 10),
        field("Email", "you@smyrnareadymix.com"),
        Spacer(1, 10),
        field("Password", "***********"),
        Spacer(1, 14),
        Table(
            [[btn("Sign in", primary=True), Paragraph("<i>Forgot password?</i>", SMALL)]],
            colWidths=[1.1 * inch, 5.0 * inch],
            style=TableStyle(
                [
                    ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                    ("LEFTPADDING", (0, 0), (-1, -1), 0),
                    ("RIGHTPADDING", (1, 0), (1, 0), 0),
                    ("LEFTPADDING", (1, 0), (1, 0), 16),
                ]
            ),
        ),
    )


def m_top_nav():
    nav_items = [
        ("SRM", True),
        ("Dashboard", False),
        ("Tools", False),
        ("Assets", False),
        ("People", False),
        ("Reporting", False),
        ("Admin", False),
        ("Region", False),
        ("Bell", False),
        ("Online", False),
        ("You", False),
    ]
    cells = []
    for label, _ in nav_items:
        para = Paragraph(
            f"<font color='#4B5563' size='9'>{label}</font>",
            style("NavCell", fontSize=9, alignment=TA_CENTER, leading=11),
        )
        cells.append(para)
    nav = Table(
        [cells],
        colWidths=[0.55, 0.95, 0.55, 0.7, 0.7, 0.85, 0.55, 0.65, 0.4, 0.5, 0.4],
        rowHeights=[0.32 * inch],
    )
    nav = Table(
        [cells],
        colWidths=[w * inch for w in [0.55, 0.95, 0.55, 0.7, 0.7, 0.85, 0.55, 0.65, 0.4, 0.5, 0.4]],
        rowHeights=[0.32 * inch],
    )
    nav.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), SOFT),
                ("BOX", (0, 0), (-1, -1), 0.4, RULE_DARK),
                ("LINEAFTER", (0, 0), (-2, -1), 0.4, RULE),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("ALIGN", (0, 0), (-1, -1), "CENTER"),
            ]
        )
    )
    return mockup(
        "Top navigation",
        nav,
        Spacer(1, 6),
        Paragraph(
            "Left side: <b>logo</b>, then your menu groups. "
            "Right side: <b>region picker</b>, notifications bell, online users, your initials.",
            BODY,
        ),
        Paragraph(
            "Menus appear only if you have permission. If a group is missing, "
            "you don't have access - that's by design.",
            SMALL,
        ),
    )


def m_status_pills(label, include_extras=False):
    pills = [
        pill("Active", UI_GREEN),
        pill("Spare", UI_TEAL),
        pill("In Shop", UI_BLUE),
        pill("Retired", UI_GRAY),
    ]
    if include_extras:
        pills.extend([pill("Stationary", colors.HexColor("#0F766E")), pill("Sold", colors.HexColor("#7C2D12"))])

    return mockup(
        f"{label} statuses",
        pill_row(pills),
        Spacer(1, 6),
        Paragraph(
            "These are the exact words and colors you'll see in the dropdown. "
            "<b>In Shop</b> is two words.",
            BODY,
        ),
    )


def m_dashboard():
    grid = Table(
        [
            [
                Paragraph("<b>Side nav</b>", EYEBROW),
                Paragraph("<b>Main</b>", EYEBROW),
                Paragraph("<b>Right rail</b>", EYEBROW),
            ],
            [
                Paragraph("Alerts<br/>Schedule<br/>Fleet<br/>People", BODY_TIGHT),
                Paragraph("KPI strip<br/>Fleet table<br/>People table<br/>Alerts list", BODY_TIGHT),
                Paragraph("At-a-glance<br/>label / value snapshot", BODY_TIGHT),
            ],
        ],
        colWidths=[1.6 * inch, 2.7 * inch, 2.3 * inch],
    )
    grid.setStyle(
        TableStyle(
            [
                ("LEFTPADDING", (0, 0), (-1, -1), 10),
                ("RIGHTPADDING", (0, 0), (-1, -1), 10),
                ("TOPPADDING", (0, 0), (-1, 0), 4),
                ("BOTTOMPADDING", (0, 0), (-1, 0), 4),
                ("TOPPADDING", (0, 1), (-1, 1), 6),
                ("BOTTOMPADDING", (0, 1), (-1, 1), 8),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("INNERGRID", (0, 0), (-1, -1), 0.4, RULE),
                ("BOX", (0, 0), (-1, -1), 0.4, RULE_DARK),
            ]
        )
    )
    return mockup(
        "Dashboard",
        grid,
        Spacer(1, 6),
        Paragraph(
            "Small red numbers next to Alerts and People are unread counts. "
            "Tap a row to jump to that section.",
            SMALL,
        ),
    )


def m_pm_report():
    return mockup(
        "Plant Manager weekly report",
        Paragraph(
            "Left column: <b>Operators sent to other plants</b> - click "
            "<i>Add operator</i>, pick the destination plant, pick the operator, type hours (0-80).",
            BODY,
        ),
        Spacer(1, 4),
        Paragraph(
            "Right column: <b>Yards per man-hour</b> with grade pill "
            "(Excellent / Good / Average / Poor). Auto-calculated.",
            BODY,
        ),
        Spacer(1, 4),
        Paragraph(
            "Below: <b>Weekly trends</b> showing the last several weeks of yardage, hours, YPH.",
            BODY,
        ),
        Spacer(1, 10),
        btn_row([btn("Save draft"), btn("Submit", primary=True)]),
        Spacer(1, 6),
        Paragraph(
            "Yardage and total hours are auto-pulled from the Plant Production report. "
            "You don't type those.",
            SMALL,
        ),
    )


def m_dm_report():
    rows = [
        [Paragraph("<b>" + day + "</b>", BODY_TIGHT), Paragraph(f"<i>Notes for {day.lower()}…</i>", SMALL)]
        for day in ("Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday")
    ]
    t = Table(rows, colWidths=[1.0 * inch, 5.6 * inch])
    t.setStyle(
        TableStyle(
            [
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                ("TOPPADDING", (0, 0), (-1, -1), 10),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 10),
                ("LINEBELOW", (0, 0), (-1, -1), 0.4, RULE),
            ]
        )
    )
    return mockup(
        "District Manager weekly report",
        t,
        Spacer(1, 10),
        btn_row([btn("Save draft"), btn("Submit", primary=True)]),
        Spacer(1, 6),
        Paragraph("Each day is a free-text box. 3-5 sentences each is right.", SMALL),
    )


def m_gm_report():
    metric_rows = [
        ["Metric", "Last week", "This week", "Variance"],
        ["# of Operators", "(auto)", "____", "(auto)"],
        ["# of Runnable Trucks", "(auto)", "____", "(auto)"],
        ["Down Trucks", "(auto)", "____", "(auto)"],
        ["Operators Starting", "(auto)", "____", "(auto)"],
        ["Operators Leaving", "(auto)", "____", "(auto)"],
        ["New Operators Training", "(auto)", "____", "(auto)"],
        ["Total Yardage", "(auto)", "____", "(auto)"],
        ["Total Hours", "(auto)", "____", "(auto)"],
    ]
    para_rows = []
    for r_idx, row in enumerate(metric_rows):
        cells = []
        for c_idx, cell in enumerate(row):
            if r_idx == 0:
                cells.append(Paragraph(cell.upper(), TABLE_HEAD))
            elif c_idx == 0:
                cells.append(Paragraph(cell, BODY_TIGHT))
            else:
                cells.append(Paragraph(cell, TABLE_CELL_MUTED))
        para_rows.append(cells)
    t = Table(para_rows, colWidths=[2.2 * inch, 1.45 * inch, 1.45 * inch, 1.45 * inch])
    t.setStyle(
        TableStyle(
            [
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 12),
                ("TOPPADDING", (0, 0), (-1, -1), 7),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
                ("LINEBELOW", (0, 0), (-1, -1), 0.4, RULE),
                ("LINEABOVE", (0, 1), (-1, 1), 0.6, INK),
                ("LINEBELOW", (0, 0), (-1, 0), 0.6, INK),
            ]
        )
    )
    return mockup(
        "General Manager weekly report - per plant",
        Paragraph("Each plant gets its own block with this table:", BODY),
        Spacer(1, 6),
        t,
        Spacer(1, 12),
        btn_row([btn("Generate AI"), btn("Save draft"), btn("Submit", primary=True)]),
        Spacer(1, 6),
        Paragraph(
            "All eight rows per plant are required. Last week and variance are auto-filled.",
            SMALL,
        ),
    )


def m_maintenance_log():
    pills = pill_row(
        [
            pill("OK", UI_GREEN),
            pill("Due Soon", UI_AMBER),
            pill("Overdue", UI_RED),
            pill("Never", UI_GRAY),
        ]
    )
    return mockup(
        "Maintenance log",
        Paragraph("<b>Tabs:</b>  Maintenance Log    |    Manage Forms", BODY),
        Spacer(1, 6),
        Paragraph("<b>Status filter:</b>", BODY_TIGHT),
        Spacer(1, 4),
        pills,
        Spacer(1, 8),
        Paragraph("<b>Other filters:</b>  Search    |    Plant dropdown    |    Category dropdown", BODY_TIGHT),
        Spacer(1, 8),
        Paragraph(
            "Below: a table of every asset with last-service date, service type, and status. "
            "Click any row to open the asset detail.",
            BODY,
        ),
        Spacer(1, 6),
        Paragraph(
            "Right rail: Due Items, Pending Reviews, My Submissions, My Forms.",
            SMALL,
        ),
    )
