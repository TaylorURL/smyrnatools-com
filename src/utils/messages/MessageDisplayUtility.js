import { ATTACHMENT_VIEW_MAP, ITEM_TYPE_VIEW_MAP } from '../../constants/messages/NotificationsConstants'
import { formatCentralDate, formatCentralTime } from '../plans/PlanUtility'

/** Hours-and-minutes formatter shared by the chat thread and the row preview. */
export function formatMessageTime(dateString) {
    if (!dateString) return ''
    return formatCentralTime(dateString)
}

/** "Today" / "Yesterday" / "23 May 2025" date dividers in the chat. */
export function getDateLabel(dateString) {
    const date = new Date(dateString)
    const now = new Date()
    if (date.toDateString() === now.toDateString()) return 'Today'
    const yesterday = new Date(now)
    yesterday.setDate(yesterday.getDate() - 1)
    if (date.toDateString() === yesterday.toDateString()) return 'Yesterday'
    return formatCentralDate(date, { day: 'numeric', month: 'long', year: 'numeric' })
}

/** Resolves the embedded view key and search term from an attachment. */
export function resolveAttachmentView(type, meta) {
    if (type === 'issue' || type === 'asset') {
        const viewKey = ITEM_TYPE_VIEW_MAP[meta?.itemType]
        return viewKey ? { search: meta?.itemNumber || '', viewKey } : null
    }
    const viewKey = ATTACHMENT_VIEW_MAP[type]
    return viewKey ? { search: meta?.itemNumber || '', viewKey } : null
}
