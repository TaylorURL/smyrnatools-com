import { MAX_BRIGHTNESS_VALUE } from '../../constants/accounts/MyAccountConstants'
import { formatCentralDate } from '../plans/PlanUtility'

/** Parses a 6-digit hex color string into its {r, g, b} components. */
const getRgbFromHex = (hex) => {
    const cleanHex = hex.replace('#', '')
    return {
        b: parseInt(cleanHex.substring(4, 6), 16),
        g: parseInt(cleanHex.substring(2, 4), 16),
        r: parseInt(cleanHex.substring(0, 2), 16)
    }
}

/** Darkens a color if its average brightness exceeds the threshold, ensuring
 *  sufficient contrast on white backgrounds. */
export const clampColorToMaxBrightness = (hex) => {
    const { b, g, r } = getRgbFromHex(hex)
    const currentBrightness = (r + g + b) / 3
    if (currentBrightness <= MAX_BRIGHTNESS_VALUE) return hex
    const scale = MAX_BRIGHTNESS_VALUE / currentBrightness
    const clampedR = Math.round(r * scale)
    const clampedG = Math.round(g * scale)
    const clampedB = Math.round(b * scale)
    return `#${clampedR.toString(16).padStart(2, '0')}${clampedG.toString(16).padStart(2, '0')}${clampedB.toString(16).padStart(2, '0')}`
}

/** Compact "X years Y months" label from a created_at timestamp. */
export function formatAccountAge(joinedAt) {
    if (!joinedAt) return '—'
    const joined = new Date(joinedAt)
    if (Number.isNaN(joined.getTime())) return '—'
    const now = new Date()
    const months = (now.getFullYear() - joined.getFullYear()) * 12 + (now.getMonth() - joined.getMonth())
    if (months < 1) return 'New'
    if (months < 12) return `${months}mo`
    const years = Math.floor(months / 12)
    const remainingMonths = months % 12
    return remainingMonths === 0 ? `${years}y` : `${years}y ${remainingMonths}mo`
}

export function formatJoinedDate(joinedAt) {
    if (!joinedAt) return '—'
    const d = new Date(joinedAt)
    if (Number.isNaN(d.getTime())) return '—'
    return formatCentralDate(d)
}

export function formatRelativeTime(timestamp) {
    if (!timestamp) return '—'
    const d = new Date(timestamp)
    if (Number.isNaN(d.getTime())) return '—'
    const diff = Date.now() - d.getTime()
    const mins = Math.floor(diff / 60000)
    const hours = Math.floor(diff / 3600000)
    const days = Math.floor(diff / 86400000)
    if (mins < 5) return 'Active now'
    if (mins < 60) return `${mins}m`
    if (hours < 24) return `${hours}h`
    return `${days}d`
}

/** Variant of `formatRelativeTime` that appends "ago" for elapsed values —
 *  used in the Security tab's session list. */
export function formatSessionTime(timestamp) {
    const date = new Date(timestamp)
    const now = new Date()
    const diffMs = now - date
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)
    if (diffMins < 5) return 'Active now'
    if (diffMins < 60) return `${diffMins}m ago`
    if (diffHours < 24) return `${diffHours}h ago`
    return `${diffDays}d ago`
}
