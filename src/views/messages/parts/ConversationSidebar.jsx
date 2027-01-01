import React, { useMemo } from 'react'

import Badge from '../../../components/badges/Badge'
import CountBubble from '../../../components/badges/CountBubble'
import DialogSearchField from '../../../components/dialogs/DialogSearchField'
import EmptyState from '../../../components/layout/EmptyState'
import Skeleton, { SkeletonStack } from '../../../components/layout/Skeleton'
import TabButton from '../../../components/layout/TabButton'
import UserAvatar from '../../../components/users/UserAvatar'
import { ATTACHMENT_ICONS, FILTER_PILLS, SECTION_LABEL_CLASS } from '../../../constants/messages/NotificationsConstants'
import DateUtility from '../../../utils/dates/DateUtility'

function SidebarSection({ badge, children, label }) {
    return (
        <div>
            <div className="flex items-center gap-2 border-b border-border-light bg-bg-secondary px-4 py-1 md:pl-6">
                <span className={`${SECTION_LABEL_CLASS} text-text-secondary`}>{label}</span>
                {badge > 0 && <span className="text-[12px] tabular-nums text-text-secondary">{badge}</span>}
            </div>
            <div>{children}</div>
        </div>
    )
}

function ConversationRow({ active, conversation, displayName, muted = false, onSelect, pinned = false }) {
    const latest = conversation.lastMessage
    const hasUnread = conversation.unread > 0 && !muted
    const previewColor = hasUnread ? 'text-text-primary' : 'text-text-secondary'
    /** The thread's latest attachment, shown as a chip on the row so it is visible without
     *  opening the thread. */
    const lastAttachment = useMemo(
        () => (conversation.messages || []).find((m) => m.attachmentType && m.attachmentMeta) || null,
        [conversation.messages]
    )
    const attachmentLabel =
        lastAttachment?.attachmentMeta?.itemNumber || (lastAttachment?.attachmentType === 'issue' ? 'Issue' : null)
    const attachmentIconClass = lastAttachment
        ? ATTACHMENT_ICONS[lastAttachment.attachmentType] || 'fas fa-paperclip'
        : null
    /** Strip the leading FA prefix so Badge's `icon` prop receives the suffix
     *  only (e.g. `paperclip`, `mixer`). */
    const attachmentIconName = attachmentIconClass ? attachmentIconClass.replace(/^fa[a-z]?\s+fa-/, '') : null

    return (
        <button
            type="button"
            onClick={() => onSelect(conversation)}
            aria-current={active ? 'true' : undefined}
            className={`flex w-full cursor-pointer items-start gap-3 border-0 border-b border-solid border-border-light px-4 py-3 text-left md:pl-6 transition-colors duration-150 ease-out motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent ${
                active ? 'bg-bg-tertiary' : 'bg-transparent hover:bg-bg-hover'
            }`}
        >
            <UserAvatar name={displayName} userId={conversation.otherId} size={36} rounded="md">
                {hasUnread && (
                    <CountBubble count={conversation.unread} size="sm" className="absolute -right-1.5 -top-1.5" />
                )}
            </UserAvatar>
            <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-2">
                        {pinned && (
                            <i
                                className="fas fa-thumbtack rotate-45 text-[12px] text-text-secondary"
                                aria-hidden="true"
                            />
                        )}
                        {muted && (
                            <i className="fas fa-bell-slash text-[12px] text-text-secondary" aria-hidden="true" />
                        )}
                        <span
                            className={`truncate text-[13px] ${hasUnread ? 'font-semibold' : 'font-medium'} text-text-primary`}
                        >
                            {displayName}
                        </span>
                    </span>
                    <span className="shrink-0 text-[12px] tabular-nums text-text-secondary">
                        {DateUtility.formatTimeAgo(latest?.createdAt)}
                    </span>
                </div>
                {latest?.subject && (
                    <p className={`m-0 mt-1 truncate text-[12px] font-medium ${previewColor}`}>{latest.subject}</p>
                )}
                <p className={`m-0 mt-1 truncate text-[12px] ${previewColor}`}>{latest?.body}</p>
                {attachmentLabel && (
                    <Badge icon={attachmentIconName} className="mt-2 font-mono tabular-nums">
                        {attachmentLabel}
                    </Badge>
                )}
            </div>
        </button>
    )
}

/** Five rows with the gutters and height of a `ConversationRow`. */
function SidebarSkeleton() {
    return (
        <SkeletonStack count={5} gapClassName="gap-0">
            {() => (
                <div className="flex items-start gap-3 border-b border-border-light px-4 py-3 md:pl-6">
                    <Skeleton className="h-9 w-9 shrink-0" />
                    <div className="flex min-w-0 flex-1 flex-col gap-2 py-1">
                        <Skeleton className="h-3 w-3/5" />
                        <Skeleton className="h-3 w-4/5" />
                    </div>
                </div>
            )}
        </SkeletonStack>
    )
}

/** Thread list on the left, split into Pinned, Unread and Recent. The filter tabs narrow it
 *  further on top of the search box. */
export default function ConversationSidebar({
    activeConversationId,
    activeFilter = 'all',
    conversations,
    loading,
    mutedSet,
    onFilterChange,
    onSearchChange,
    onSelect,
    pinnedSet,
    search,
    unreadCount,
    userNames
}) {
    const pinned = conversations.filter((c) => pinnedSet.has(c.otherId))
    const unread = conversations.filter((c) => c.unread > 0 && !pinnedSet.has(c.otherId))
    const recent = conversations.filter((c) => c.unread === 0 && !pinnedSet.has(c.otherId))

    const counts = {
        all: conversations.length,
        pinned: pinned.length,
        unread: conversations.reduce((sum, c) => sum + (c.unread > 0 ? 1 : 0), 0)
    }

    return (
        <aside className="shrink-0 flex flex-col min-h-0 w-full md:w-[300px] lg:w-[320px] bg-bg-primary border-r border-border-light">
            <div className="shrink-0 px-4 pt-3 md:pl-6">
                <DialogSearchField
                    type="search"
                    value={search}
                    onChange={onSearchChange}
                    placeholder="Search conversations…"
                    label="Search conversations"
                />
            </div>

            <div className="mt-1 flex shrink-0 gap-6 border-b border-border-light px-4 md:pl-6">
                {FILTER_PILLS.map(({ id, label }) => (
                    <TabButton
                        key={id}
                        isActive={activeFilter === id}
                        onClick={() => onFilterChange?.(id)}
                        label={
                            <>
                                {label} <span className="font-normal tabular-nums">{counts[id] ?? 0}</span>
                            </>
                        }
                    />
                ))}
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto">
                {loading ? (
                    <SidebarSkeleton />
                ) : conversations.length === 0 ? (
                    <EmptyState
                        icon="fa-inbox"
                        title={
                            activeFilter === 'unread'
                                ? 'No unread messages'
                                : activeFilter === 'pinned'
                                  ? 'Nothing pinned yet'
                                  : 'No conversations'
                        }
                    >
                        {activeFilter === 'pinned' ? 'Pin a thread to keep it on top' : 'Start one with Compose'}
                    </EmptyState>
                ) : (
                    <>
                        {pinned.length > 0 && (
                            <SidebarSection badge={pinned.length} label="Pinned">
                                {pinned.map((conv) => (
                                    <ConversationRow
                                        key={conv.otherId}
                                        active={conv.otherId === activeConversationId}
                                        conversation={conv}
                                        displayName={userNames[conv.otherId] || 'Loading…'}
                                        muted={mutedSet?.has(conv.otherId)}
                                        onSelect={onSelect}
                                        pinned
                                    />
                                ))}
                            </SidebarSection>
                        )}
                        {unread.length > 0 && (
                            <SidebarSection badge={unreadCount} label="Unread">
                                {unread.map((conv) => (
                                    <ConversationRow
                                        key={conv.otherId}
                                        active={conv.otherId === activeConversationId}
                                        conversation={conv}
                                        displayName={userNames[conv.otherId] || 'Loading…'}
                                        muted={mutedSet?.has(conv.otherId)}
                                        onSelect={onSelect}
                                    />
                                ))}
                            </SidebarSection>
                        )}
                        {recent.length > 0 && (
                            <SidebarSection label={pinned.length || unread.length ? 'Recent' : 'All'}>
                                {recent.map((conv) => (
                                    <ConversationRow
                                        key={conv.otherId}
                                        active={conv.otherId === activeConversationId}
                                        conversation={conv}
                                        displayName={userNames[conv.otherId] || 'Loading…'}
                                        muted={mutedSet?.has(conv.otherId)}
                                        onSelect={onSelect}
                                    />
                                ))}
                            </SidebarSection>
                        )}
                    </>
                )}
            </div>
        </aside>
    )
}
