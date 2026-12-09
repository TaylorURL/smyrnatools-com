import React, { createContext } from 'react'

import { useMessages } from '../../hooks/messages/useMessages'

export const MessagesContext = createContext(null)

/** Shares one useMessages instance, so the unread badge always matches the other message views. */
export function MessagesProvider({ userId, children }) {
    const messagesHook = useMessages(userId)
    return <MessagesContext.Provider value={messagesHook}>{children}</MessagesContext.Provider>
}
