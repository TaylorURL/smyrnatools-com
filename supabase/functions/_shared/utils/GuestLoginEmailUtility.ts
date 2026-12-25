/** The HTML of the email the admin gets when a Guest signs in. */
export function buildGuestLoginHtml(args: {
    email: string
    firstName: string | null
    lastName: string | null
    plantCode: string | null
    browser: string | null
    os: string | null
    device: string | null
    sessionId: string
    when: string
}): string {
    const escape = (value: unknown) =>
        String(value ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
    const displayName = [args.firstName, args.lastName].filter(Boolean).join(' ').trim() || '—'
    const device = [args.browser, args.os, args.device].filter(Boolean).join(' · ') || '—'
    const row = (label: string, value: string) => `
        <tr>
            <td style="padding:6px 14px 6px 0;font-size:12px;color:#64748b;font-weight:600;text-transform:uppercase;letter-spacing:0.04em;white-space:nowrap;vertical-align:top;">${escape(label)}</td>
            <td style="padding:6px 0;font-size:14px;color:#0f172a;">${value}</td>
        </tr>`
    return `<!doctype html><html><body style="margin:0;padding:24px;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
<div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:24px;">
    <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#64748b;">Guest sign-in</div>
    <div style="margin-top:6px;font-size:20px;font-weight:700;color:#0f172a;line-height:1.2;">A Guest user just signed in to Smyrna Tools</div>
    <table style="margin-top:20px;border-collapse:collapse;width:100%;">
        ${row('User', `<strong>${escape(displayName)}</strong><br><span style="color:#64748b;font-size:12px;">${escape(args.email)}</span>`)}
        ${row('Plant', escape(args.plantCode || '—'))}
        ${row('Device', escape(device))}
        ${row('Session', `<code style="font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12px;color:#475569;">${escape(args.sessionId)}</code>`)}
        ${row('When', escape(args.when))}
    </table>
    <div style="margin-top:20px;font-size:12px;color:#94a3b8;line-height:1.5;">
        You're receiving this because the signed-in user has the Guest role. Guests cannot access regular Tools surfaces — they land on the locked overlay. This notification fires on every Guest sign-in.
    </div>
</div>
</body></html>`
}
