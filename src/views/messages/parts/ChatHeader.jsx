import React from 'react'

import UserAvatar from '../../../components/users/UserAvatar'

/** Square button in the chat header, pressed in while what it turns on is on. */
function ChatHeaderIconButton({ active = false, className = 'btn-secondary', icon, onClick, title }) {
    return (
        <button
            type="button"
            onClick={onClick}
            title={title}
            aria-label={title}
            className={`${className} w-9 justify-center px-0 ${active ? 'bg-bg-tertiary' : ''}`}
        >
            <i className={`fas ${icon} text-[12px]`} aria-hidden="true" />
        </button>
    )
}

/** Header of the open thread: the other person, message count, and pin, mute and delete buttons.
 *  On mobile a back arrow returns to the list. */
export default function ChatHeader({
    conversation,
    isMobile,
    isMuted = false,
    isPinned = false,
    onBack,
    onDelete,
    onToggleMute,
    onTogglePin,
    userNames
}) {
    const name = userNames[conversation.otherId] || 'Conversation'
    const messageCount = conversation.messages.length
    return (
        <div className="flex items-center gap-3 px-4 py-2 shrink-0 bg-bg-primary border-b border-border-light md:px-6">
            {isMobile && (
                <button
                    type="button"
                    onClick={onBack}
                    className="-ml-2 flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[4px] border-0 bg-transparent text-text-secondary transition-colors duration-150 hover:bg-bg-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary motion-reduce:transition-none"
                    aria-label="Back to inbox"
                >
                    <i className="fas fa-arrow-left text-[14px]" aria-hidden="true" />
                </button>
            )}
            <UserAvatar name={name} userId={conversation.otherId} size={36} rounded="md" />
            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                    <h2 className="m-0 truncate font-heading text-[15px] font-semibold text-text-primary">{name}</h2>
                    {isPinned && (
                        <i className="fas fa-thumbtack rotate-45 text-[12px] text-text-secondary" title="Pinned" />
                    )}
                    {isMuted && <i className="fas fa-bell-slash text-[12px] text-text-secondary" title="Muted" />}
                </div>
                <div className="m-0 text-[12px] tabular-nums text-text-secondary">
                    {messageCount} message{messageCount !== 1 ? 's' : ''}
                </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
                <ChatHeaderIconButton
                    active={isPinned}
                    icon="fa-thumbtack"
                    onClick={onTogglePin}
                    title={isPinned ? 'Unpin conversation' : 'Pin conversation'}
                />
                <ChatHeaderIconButton
                    active={isMuted}
                    icon={isMuted ? 'fa-bell-slash' : 'fa-bell'}
                    onClick={onToggleMute}
                    title={isMuted ? 'Unmute notifications' : 'Mute notifications'}
                />
                <ChatHeaderIconButton
                    className="btn-danger"
                    icon="fa-trash-alt"
                    onClick={onDelete}
                    title="Delete conversation"
                />
            </div>
        </div>
    )
}
