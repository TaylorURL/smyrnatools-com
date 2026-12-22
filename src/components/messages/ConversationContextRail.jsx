import React, { useMemo } from 'react'

import { ATTACHMENT_ICONS, resolveAttachmentView } from '../../constants/messages/NotificationsConstants'
import DateUtility from '../../utils/dates/DateUtility'
import UserAvatar from '../users/UserAvatar'

/** One ruled block of the panel: its title, an optional count and the content. */
function ContextSection({ children, count, label }) {
    return (
        <section className="border-t border-border-light px-4 py-4">
            <h3 className="m-0 mb-3 flex items-center justify-between font-heading text-[15px] font-semibold text-text-primary">
                {label}
                {count != null && (
                    <span className="font-sans text-[12px] font-normal tabular-nums text-text-secondary">{count}</span>
                )}
            </h3>
            {children}
        </section>
    )
}

function ContextStat({ label, value }) {
    return (
        <div className="flex items-center justify-between py-1 text-[13px]">
            <dt className="text-text-secondary">{label}</dt>
            <dd className="m-0 font-medium tabular-nums text-text-primary">{value}</dd>
        </div>
    )
}

/** Right-hand panel beside the open thread on wide screens: profile, shared assets, activity and
 *  pin, mute and delete. Shown from 1440 px, where the list, the thread and it all fit; the chat
 *  header has the same buttons. */
export default function ConversationContextRail({
    conversation,
    displayName,
    isMuted,
    isPinned,
    onAttachmentClick,
    onDelete,
    onToggleMute,
    onTogglePin,
    resolvedUserId
}) {
    /** Memo'd to keep `[]` referentially stable for the derivations below. */
    const messages = useMemo(() => conversation.messages || [], [conversation.messages])

    /** Every asset attached in the thread, once each (keyed by `type:itemNumber`). */
    const sharedAssets = useMemo(() => {
        const seen = new Map()
        messages.forEach((msg) => {
            if (!msg.attachmentType || !msg.attachmentMeta) return
            const key = `${msg.attachmentType}:${msg.attachmentMeta.itemNumber || msg.id}`
            if (seen.has(key)) return
            seen.set(key, { meta: msg.attachmentMeta, type: msg.attachmentType })
        })
        return [...seen.values()]
    }, [messages])

    /** Sent and received counts, time since the last message, and attachment count for "Activity". */
    const stats = useMemo(() => {
        let sent = 0
        let received = 0
        messages.forEach((msg) => {
            if (resolvedUserId && String(msg.senderId) === String(resolvedUserId)) sent += 1
            else received += 1
        })
        return {
            attachments: sharedAssets.length,
            lastActivity: conversation.lastMessage?.createdAt,
            received,
            sent,
            total: messages.length
        }
    }, [messages, resolvedUserId, conversation.lastMessage, sharedAssets.length])

    return (
        <aside className="hidden w-[280px] shrink-0 flex-col overflow-y-auto border-l border-border-light bg-bg-primary min-[1440px]:flex">
            <div className="flex items-center gap-3 px-4 py-4">
                <UserAvatar name={displayName} userId={conversation.otherId} size={56} rounded="md" />
                <div className="min-w-0">
                    <div className="truncate font-heading text-[15px] font-semibold text-text-primary">
                        {displayName}
                    </div>
                    <div className="mt-1 text-[12px] tabular-nums text-text-secondary">
                        {stats.total} message{stats.total === 1 ? '' : 's'} · last{' '}
                        {DateUtility.formatTimeAgo(stats.lastActivity)}
                    </div>
                </div>
            </div>

            <ContextSection label="Shared Assets" count={sharedAssets.length}>
                {sharedAssets.length === 0 ? (
                    <p className="m-0 text-[13px] text-text-secondary">No assets referenced in this thread yet.</p>
                ) : (
                    <div className="flex flex-col gap-2">
                        {sharedAssets.map(({ meta, type }) => {
                            const icon = ATTACHMENT_ICONS[type] || 'fas fa-paperclip'
                            const label = (() => {
                                if (type === 'issue') return 'Issue'
                                return type.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
                            })()
                            const isViewable = !!resolveAttachmentView(type, meta)
                            return (
                                <button
                                    type="button"
                                    key={`${type}-${meta.itemNumber || Math.random()}`}
                                    onClick={() => isViewable && onAttachmentClick?.(type, meta)}
                                    disabled={!isViewable}
                                    className="btn-secondary w-full disabled:cursor-default disabled:opacity-100"
                                >
                                    <i
                                        className={`${icon} w-4 text-center text-[12px] text-text-secondary`}
                                        aria-hidden="true"
                                    />
                                    <span className="min-w-0 truncate font-mono tabular-nums">
                                        {meta.itemNumber || '—'}
                                    </span>
                                    <span className="ml-auto font-normal text-text-secondary">{label}</span>
                                    {isViewable && (
                                        <i
                                            className="fas fa-external-link-alt text-[12px] text-text-secondary"
                                            aria-hidden="true"
                                        />
                                    )}
                                </button>
                            )
                        })}
                    </div>
                )}
            </ContextSection>

            <ContextSection label="Activity">
                <dl className="m-0">
                    <ContextStat label="Sent" value={stats.sent} />
                    <ContextStat label="Received" value={stats.received} />
                    <ContextStat label="Attachments" value={stats.attachments} />
                    <ContextStat label="Total" value={stats.total} />
                </dl>
            </ContextSection>

            <ContextSection label="Quick Actions">
                <div className="flex flex-col gap-2">
                    <button type="button" onClick={onTogglePin} className="btn-secondary w-full">
                        <i className="fas fa-thumbtack w-4 text-center text-[12px]" aria-hidden="true" />
                        {isPinned ? 'Unpin conversation' : 'Pin Conversation'}
                    </button>
                    <button type="button" onClick={onToggleMute} className="btn-secondary w-full">
                        <i
                            className={`fas ${isMuted ? 'fa-bell-slash' : 'fa-bell'} w-4 text-center text-[12px]`}
                            aria-hidden="true"
                        />
                        {isMuted ? 'Unmute notifications' : 'Mute Notifications'}
                    </button>
                    <button type="button" onClick={onDelete} className="btn-danger w-full">
                        <i className="fas fa-trash-alt w-4 text-center text-[12px]" aria-hidden="true" />
                        Delete Conversation
                    </button>
                </div>
            </ContextSection>
        </aside>
    )
}
