import React, { createContext, useContext } from 'react'

import { useMessages } from '../../hooks/messages/useMessages'

const MessagesContext = createContext(null)

/** Shares one useMessages instance, so the unread badge always matches the other message views. */
export function MessagesProvider({ userId, children }) {
    const messagesHook = useMessages(userId)
    return <MessagesContext.Provider value={messagesHook}>{children}</MessagesContext.Provider>
}

/** @returns The shared messages hook (conversations, unreadCount, markAsRead, etc.) */
export function useSharedMessages() {
    const context = useContext(MessagesContext)
    if (!context) throw new Error('useSharedMessages must be used within a MessagesProvider')
    return context
}
