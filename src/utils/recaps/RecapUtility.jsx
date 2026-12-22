import React from 'react'

import Badge from '../../components/badges/Badge'
import { FIELD_NAME_LABELS, INACTIVE_STATUSES } from '../../constants/recaps/RecapConstants'
import { formatCentralDate, formatCentralDateTime } from '../plans/PlanUtility'

export const formatFieldName = (fieldName) => {
    if (!fieldName) return 'Unknown Field'
    return FIELD_NAME_LABELS[fieldName] || fieldName.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

/** Shows a change-log value. Values are stored as text, so 'null', '0' and 'true' are matched as
 *  strings; a terminated operator comes back as a struck-through name with a badge. */
export const formatValue = (value, fieldName, operatorNames) => {
    if (value === null || value === undefined || value === '' || value === 'null') return 'None'
    if (fieldName === 'assigned_operator') {
        if (value === '0') return 'None'
        const opData = operatorNames[value]
        if (opData) {
            const isTerminated = opData.status === 'Terminated'
            if (isTerminated) {
                return (
                    <span className="inline-flex flex-wrap items-center gap-2">
                        <span className="line-through">{opData.name}</span>
                        <Badge tone="neutral">Terminated</Badge>
                    </span>
                )
            }
            return opData.name
        }
        return value
    }
    if (fieldName === 'cleanliness_rating' || fieldName === 'condition_rating') {
        const num = parseInt(value)
        if (!isNaN(num)) return `${num} Star${num !== 1 ? 's' : ''}`
    }
    if (fieldName === 'last_service_date' || fieldName === 'last_chip_date') {
        try {
            return formatCentralDate(value)
        } catch {
            return value
        }
    }
    if (fieldName === 'down_in_yard' || fieldName === 'is_trainer' || fieldName === 'automatic_restriction') {
        return value === 'true' || value === true ? 'Yes' : 'No'
    }
    if (fieldName === 'rating') {
        const num = parseFloat(value)
        if (!isNaN(num)) return num.toFixed(1)
    }
    if (fieldName === 'pending_start_date') {
        try {
            return formatCentralDate(value)
        } catch {
            return value
        }
    }
    return String(value)
}

export const formatDate = (dateStr) => {
    try {
        const date = new Date(dateStr)
        const now = new Date()
        const diff = now - date
        const mins = Math.floor(diff / 60000)
        const hours = Math.floor(diff / 3600000)
        const days = Math.floor(diff / 86400000)
        if (mins < 1) return 'Just now'
        if (mins < 60) return `${mins}m ago`
        if (hours < 24) return `${hours}h ago`
        if (days < 7) return `${days}d ago`
        return formatCentralDateTime(date, {
            day: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
            month: 'short'
        })
    } catch {
        return dateStr
    }
}

export const isTerminatedGroup = (group) => {
    if (group.type !== 'operator') return false
    const status = (group.status || '').toLowerCase()
    if (status === 'terminated' || status === 'do not hire') return true
    return group.changes.some((c) => {
        if (c.field_name !== 'status') return false
        const val = (c.new_value || '').toLowerCase()
        return val === 'terminated' || val === 'do not hire'
    })
}

export { INACTIVE_STATUSES }
