import React, { useEffect, useMemo, useRef } from 'react'

import UserAvatar from '../../../components/users/UserAvatar'
import { formatMessageTime, getDateLabel, resolveAttachmentView } from '../../../utils/messages/MessageDisplayUtility'
import AttachmentPreview from './AttachmentPreview'

/** Scrolling message list: grouped by date, back-to-back bubbles from one sender merged, and it
 *  scrolls to the bottom when a new message arrives. */
export default function ChatMessages({ conversation, onAttachmentClick, resolvedUserId, userNames }) {
    const scrollRef = useRef(null)
    const otherName = userNames[conversation.otherId] || ''

    const chronological = useMemo(
        () => [...conversation.messages].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)),
        [conversation.messages]
    )

    const dateGroups = useMemo(() => {
        const groups = []
        let currentKey = ''
        chronological.forEach((msg) => {
            const key = new Date(msg.createdAt).toDateString()
            if (key !== currentKey) {
                currentKey = key
                groups.push({ label: getDateLabel(msg.createdAt), messages: [] })
            }
            groups[groups.length - 1].messages.push(msg)
        })
        return groups
    }, [chronological])

    useEffect(() => {
        const el = scrollRef.current
        if (el) el.scrollTop = el.scrollHeight
    }, [chronological.length])

    return (
        <div ref={scrollRef} className="flex-1 overflow-y-auto min-h-0 bg-bg-secondary px-4 py-4 md:px-6">
            {dateGroups.map((group) => (
                <React.Fragment key={group.label}>
                    <div className="my-4 flex items-center gap-3 text-[12px] tabular-nums text-text-secondary before:h-px before:flex-1 before:bg-border-light before:content-[''] after:h-px after:flex-1 after:bg-border-light after:content-[''] first:mt-0">
                        {group.label}
                    </div>

                    {group.messages.map((msg, idx) => {
                        const isMine =
                            resolvedUserId &&
                            (msg.senderId === resolvedUserId || String(msg.senderId) === String(resolvedUserId))
                        const prev = idx > 0 ? group.messages[idx - 1] : null
                        const next = idx < group.messages.length - 1 ? group.messages[idx + 1] : null
                        const sameSenderAsPrev =
                            prev && (prev.senderId === msg.senderId || String(prev.senderId) === String(msg.senderId))
                        const sameSenderAsNext =
                            next && (next.senderId === msg.senderId || String(next.senderId) === String(msg.senderId))
                        const showAvatar = !isMine && !sameSenderAsNext
                        const showTimestamp = !sameSenderAsNext

                        return (
                            <div
                                key={msg.id}
                                className={`flex ${sameSenderAsPrev ? 'mt-1' : 'mt-3'} ${isMine ? 'flex-row-reverse' : 'flex-row'} items-end gap-2`}
                            >
                                {!isMine && (
                                    <div className="w-6 flex-shrink-0 self-end">
                                        {showAvatar && (
                                            <UserAvatar
                                                name={otherName}
                                                userId={conversation.otherId}
                                                size={24}
                                                rounded="md"
                                            />
                                        )}
                                    </div>
                                )}

                                <div
                                    className={`min-w-0 max-w-[min(85%,60ch)] rounded-card border px-3 py-2 text-[13px] ${
                                        isMine
                                            ? 'border-accent bg-accent text-[color:var(--on-accent)]'
                                            : 'border-border-light bg-bg-primary text-text-primary'
                                    }`}
                                >
                                    {msg.subject && <p className="m-0 mb-1 break-words font-medium">{msg.subject}</p>}

                                    {msg.attachmentType &&
                                        msg.attachmentMeta &&
                                        (() => {
                                            const isViewable = !!resolveAttachmentView(
                                                msg.attachmentType,
                                                msg.attachmentMeta
                                            )
                                            const box =
                                                'my-2 w-full rounded-[4px] border border-border-light bg-bg-secondary p-2 text-left'
                                            const preview = (
                                                <AttachmentPreview
                                                    type={msg.attachmentType}
                                                    meta={msg.attachmentMeta}
                                                />
                                            )
                                            return isViewable ? (
                                                <button
                                                    type="button"
                                                    className={`${box} block cursor-pointer transition-colors duration-150 hover:bg-bg-hover active:bg-bg-tertiary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary motion-reduce:transition-none`}
                                                    onClick={() =>
                                                        onAttachmentClick?.(msg.attachmentType, msg.attachmentMeta)
                                                    }
                                                >
                                                    {preview}
                                                </button>
                                            ) : (
                                                <div className={box}>{preview}</div>
                                            )
                                        })()}

                                    <p className="m-0 whitespace-pre-wrap break-words leading-relaxed">{msg.body}</p>

                                    {showTimestamp && (
                                        <div
                                            className={`mt-1 flex items-center gap-2 text-[12px] tabular-nums ${isMine ? 'justify-end' : 'text-text-secondary'}`}
                                        >
                                            {formatMessageTime(msg.createdAt)}
                                            {isMine && (
                                                <i
                                                    className={`fas ${msg.isRead ? 'fa-check-double' : 'fa-check'}`}
                                                    aria-hidden="true"
                                                />
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )
                    })}
                </React.Fragment>
            ))}
        </div>
    )
}
