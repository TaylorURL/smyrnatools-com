import { useContext } from 'react'

import { MessagesContext } from '../../context/messages/MessagesContext'

/** @returns The shared messages hook (conversations, unreadCount, markAsRead, etc.) */
export function useSharedMessages() {
    const context = useContext(MessagesContext)
    if (!context) throw new Error('useSharedMessages must be used within a MessagesProvider')
    return context
}
