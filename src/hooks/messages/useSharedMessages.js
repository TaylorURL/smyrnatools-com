import { useContext } from 'react'

import { MessagesContext } from '../../context/messages/MessagesContext'

/** Throws outside `MessagesProvider`. */
export function useSharedMessages() {
    const context = useContext(MessagesContext)
    if (!context) throw new Error('useSharedMessages must be used within a MessagesProvider')
    return context
}
