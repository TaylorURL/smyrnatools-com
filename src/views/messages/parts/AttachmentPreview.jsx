import React from 'react'

import Badge from '../../../components/badges/Badge'
import { ATTACHMENT_ICONS } from '../../../constants/messages/NotificationsConstants'
import { resolveAttachmentView } from '../../../utils/messages/MessageDisplayUtility'

const SEVERITY_TONE = { High: 'danger', Low: 'success' }

/** Attachment inside a chat bubble: icon, type, unit number and, for an issue, its severity and
 *  text. */
export default function AttachmentPreview({ meta, type }) {
    const icon = ATTACHMENT_ICONS[type] || 'fas fa-paperclip'
    const label =
        type === 'issue' ? 'Issue' : type?.replace(/_/g, ' ')?.replace(/\b\w/g, (c) => c.toUpperCase()) || 'Attachment'
    const isViewable = !!resolveAttachmentView(type, meta)
    return (
        <div className="flex items-start gap-2 text-[13px] text-text-primary">
            <i
                className={`${icon} w-4 shrink-0 text-center text-[12px] leading-5 text-text-secondary`}
                aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
                <div className="flex min-h-5 flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="font-medium">{label}</span>
                    {meta.itemNumber && <span className="font-mono tabular-nums">{meta.itemNumber}</span>}
                    {meta.severity && <Badge tone={SEVERITY_TONE[meta.severity] || 'info'}>{meta.severity}</Badge>}
                </div>
                {meta.issueText && <p className="m-0 mt-1 break-words text-text-secondary">{meta.issueText}</p>}
            </div>
            {isViewable && (
                <i
                    className="fas fa-external-link-alt shrink-0 text-[12px] leading-5 text-text-secondary"
                    aria-hidden="true"
                />
            )}
        </div>
    )
}
