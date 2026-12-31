import React, { useEffect, useMemo, useRef, useState } from 'react'

import EmbeddedViewModal from '../../components/dashboards/EmbeddedViewModal'
import ChatHeader from '../../components/messages/ChatHeader'
import ChatMessages from '../../components/messages/ChatMessages'
import ComposeModal from '../../components/messages/ComposeModal'
import ConversationContextRail from '../../components/messages/ConversationContextRail'
import ConversationSidebar from '../../components/messages/ConversationSidebar'
import EmptyThreadPane from '../../components/messages/EmptyThreadPane'
import MessagesPageHeader from '../../components/messages/MessagesPageHeader'
import ReplyBar from '../../components/messages/ReplyBar'
import { useIsMobile } from '../../hooks/devices/useIsMobile'
import { useConfirm } from '../../hooks/dialogs/useConfirm'
import { useSharedMessages } from '../../hooks/messages/useSharedMessages'
import { UserService } from '../../services/users/UserService'
import { resolveAttachmentView } from '../../utils/messages/MessageDisplayUtility'

/** The inbox: conversations on the left, the open thread on the right (one at a time on phones).
 *  The parts live in `src/components/messages/`. */
function NotificationsView({ initialConversationId = null }) {
    const confirm = useConfirm()
    const isMobile = useIsMobile()
    const [composing, setComposing] = useState(false)
    const [activeConversationId, setActiveConversationId] = useState(initialConversationId)
    const [embeddedView, setEmbeddedView] = useState(null)
    const [embeddedViewSearch, setEmbeddedViewSearch] = useState('')
    const [search, setSearch] = useState('')
    const [activeFilter, setActiveFilter] = useState('all')

    const {
        conversations,
        deleteMessage,
        loading: msgLoading,
        markAllRead: markAllMsgRead,
        markConversationRead,
        mutedSet,
        pinnedSet,
        resolvedUserId,
        sendMessage,
        toggleMute,
        togglePin,
        unreadCount
    } = useSharedMessages()

    // Sync prop changes (e.g. clicking a conversation from the nav popup while already on this view)
    const handledConvoRef = useRef(initialConversationId)
    useEffect(() => {
        if (initialConversationId && initialConversationId !== handledConvoRef.current) {
            handledConvoRef.current = initialConversationId
            setActiveConversationId(initialConversationId)
            markConversationRead(initialConversationId)
        }
    }, [initialConversationId, markConversationRead])

    const activeConversation = useMemo(
        () => (activeConversationId ? conversations.find((c) => c.otherId === activeConversationId) || null : null),
        [activeConversationId, conversations]
    )

    const [userNames, setUserNames] = useState({})

    useEffect(() => {
        const ids = new Set(conversations.map((c) => c.otherId))
        const missing = [...ids].filter((id) => id && !userNames[id])
        if (!missing.length) return
        let cancelled = false
        const resolve = async () => {
            const names = {}
            await Promise.all(
                missing.map(async (id) => {
                    try {
                        names[id] = await UserService.getUserDisplayName(id)
                    } catch (error) {
                        console.error('Failed to load a display name:', error)
                    }
                })
            )
            // Setting nothing when every name failed keeps this from looping; the next message tries them again.
            if (!cancelled && Object.keys(names).length) setUserNames((prev) => ({ ...prev, ...names }))
        }
        resolve()
        return () => {
            cancelled = true
        }
    }, [conversations, userNames])

    const filteredConversations = useMemo(() => {
        const term = search.trim().toLowerCase()
        const matchesSearch = (c) => {
            if (!term) return true
            const name = (userNames[c.otherId] || '').toLowerCase()
            const subject = (c.lastMessage?.subject || '').toLowerCase()
            const body = (c.lastMessage?.body || '').toLowerCase()
            return name.includes(term) || subject.includes(term) || body.includes(term)
        }
        const matchesFilter = (c) => {
            if (activeFilter === 'unread') return c.unread > 0
            if (activeFilter === 'pinned') return pinnedSet.has(c.otherId)
            return true
        }
        return conversations.filter((c) => matchesSearch(c) && matchesFilter(c))
    }, [conversations, search, userNames, activeFilter, pinnedSet])

    const openConversation = (conv) => {
        setActiveConversationId(conv.otherId)
        if (conv.unread > 0) markConversationRead(conv.otherId)
    }

    const openAttachment = (type, meta) => {
        const resolved = resolveAttachmentView(type, meta)
        if (!resolved) return
        setEmbeddedView(resolved.viewKey)
        setEmbeddedViewSearch(resolved.search)
    }

    /** Soft-deletes every message in the active thread for this user. */
    const deleteConversation = async (otherId) => {
        const convo = conversations.find((c) => c.otherId === otherId)
        if (!convo) return
        const ok = await confirm({
            confirmLabel: 'Delete',
            message: 'Messages will disappear from your inbox.',
            title: 'Delete this conversation?'
        })
        if (!ok) return
        await Promise.all((convo.messages || []).map((m) => deleteMessage(m.id)))
        if (activeConversationId === otherId) setActiveConversationId(null)
    }

    /** A phone shows the list or the thread, never both. The right rail also hides itself in CSS
     *  where the three don't fit. */
    const showSidebar = !isMobile || !activeConversation
    const showThreadPane = !isMobile || !!activeConversation
    const showContextRail = !isMobile && !!activeConversation

    const activeIsPinned = activeConversation ? pinnedSet.has(activeConversation.otherId) : false
    const activeIsMuted = activeConversation ? mutedSet.has(activeConversation.otherId) : false

    return (
        <div className="absolute inset-0 flex flex-col bg-bg-secondary">
            <MessagesPageHeader
                conversationCount={conversations.length}
                unreadCount={unreadCount}
                onMarkAllRead={markAllMsgRead}
                onCompose={() => setComposing(true)}
            />

            <div className="flex-1 flex min-h-0">
                {showSidebar && (
                    <ConversationSidebar
                        activeConversationId={activeConversationId}
                        activeFilter={activeFilter}
                        conversations={filteredConversations}
                        loading={msgLoading}
                        mutedSet={mutedSet}
                        onFilterChange={setActiveFilter}
                        onSearchChange={setSearch}
                        onSelect={openConversation}
                        pinnedSet={pinnedSet}
                        search={search}
                        unreadCount={unreadCount}
                        userNames={userNames}
                    />
                )}

                {showThreadPane && (
                    <div className="flex-1 flex flex-col min-w-0 bg-bg-secondary">
                        {activeConversation ? (
                            <>
                                <ChatHeader
                                    conversation={activeConversation}
                                    isMobile={isMobile}
                                    isMuted={activeIsMuted}
                                    isPinned={activeIsPinned}
                                    onBack={() => setActiveConversationId(null)}
                                    onDelete={() => deleteConversation(activeConversation.otherId)}
                                    onToggleMute={() => toggleMute(activeConversation.otherId)}
                                    onTogglePin={() => togglePin(activeConversation.otherId)}
                                    userNames={userNames}
                                />
                                <ChatMessages
                                    conversation={activeConversation}
                                    onAttachmentClick={openAttachment}
                                    resolvedUserId={resolvedUserId}
                                    userNames={userNames}
                                />
                                <ReplyBar
                                    otherName={userNames[activeConversation.otherId] || 'Unknown'}
                                    onSend={async (body) => {
                                        await sendMessage(activeConversation.otherId, '', body)
                                    }}
                                />
                            </>
                        ) : (
                            <EmptyThreadPane onCompose={() => setComposing(true)} />
                        )}
                    </div>
                )}

                {showContextRail && activeConversation && (
                    <ConversationContextRail
                        conversation={activeConversation}
                        displayName={userNames[activeConversation.otherId] || 'Loading…'}
                        isMuted={activeIsMuted}
                        isPinned={activeIsPinned}
                        onAttachmentClick={openAttachment}
                        onDelete={() => deleteConversation(activeConversation.otherId)}
                        onToggleMute={() => toggleMute(activeConversation.otherId)}
                        onTogglePin={() => togglePin(activeConversation.otherId)}
                        resolvedUserId={resolvedUserId}
                    />
                )}
            </div>

            {composing && <ComposeModal onSend={sendMessage} onClose={() => setComposing(false)} />}

            {embeddedView && (
                <EmbeddedViewModal
                    embeddedView={embeddedView}
                    embeddedViewSearch={embeddedViewSearch}
                    onClose={() => {
                        setEmbeddedView(null)
                        setEmbeddedViewSearch('')
                    }}
                />
            )}
        </div>
    )
}

export default NotificationsView
