import React from 'react'

import Badge from '../../../components/badges/Badge'
import CountBubble from '../../../components/badges/CountBubble'
import StatusHistoryBar from '../../../components/histories/StatusHistoryBar'
import PhoneLink from '../../../components/people/PhoneLink'
import { renderStarsOrNA } from '../../../utils/operators/OperatorRatingUtility'
import { getOperatorStatusTone } from '../../../utils/operators/OperatorStatusUtility'

/** 36px tall, with margins pulled in so they don't make the row taller. */
const ROW_BUTTON =
    'relative -my-2 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] border-none bg-transparent text-[12px] text-text-tertiary cursor-pointer transition-colors duration-150 hover:bg-bg-tertiary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary'

const computeDaysSinceStatusChange = (operator) => {
    const dateToUse = operator.statusChangedAt || operator.createdAt
    if (!dateToUse) return 1
    return Math.max(1, Math.floor((Date.now() - new Date(dateToUse).getTime()) / 86400000))
}

const COPY_CONFIRM_MS = 1500

const handleCopyName = (event, name) => {
    event.stopPropagation()
    navigator.clipboard.writeText(name)
    const icon = event.currentTarget.querySelector('i')
    if (!icon) return
    const original = icon.className
    icon.className = 'fas fa-check text-status-active'
    setTimeout(() => {
        icon.className = original
    }, COPY_CONFIRM_MS)
}

/** One operator row for ListViewModeSection. */
function OperatorListRow({
    className,
    duplicate,
    onOpenComments,
    onOpenHistory,
    onSelect,
    operator,
    style,
    trainerName
}) {
    const commentsLabel = `View comments${operator.commentsCount > 0 ? `, ${operator.commentsCount > 9 ? '9+' : operator.commentsCount}` : ''}`
    return (
        <tr onClick={() => onSelect(operator)} className={className} style={style}>
            <td className="font-mono tabular-nums">{operator.plantCode || '—'}</td>
            <td className="font-semibold">
                <div className="flex items-center gap-1">
                    <span className={duplicate ? 'duplicate' : ''}>{operator.name}</span>
                    <button
                        type="button"
                        onClick={(e) => handleCopyName(e, operator.name)}
                        title="Copy name"
                        aria-label="Copy operator name"
                        className={`${ROW_BUTTON} -mx-1`}
                    >
                        <i className="fas fa-copy"></i>
                    </button>
                </div>
            </td>
            <td className="whitespace-nowrap tabular-nums text-text-secondary">
                {operator.phone ? <PhoneLink phone={operator.phone} /> : '—'}
            </td>
            <td className="text-text-secondary">
                <Badge tone={getOperatorStatusTone(operator.status)} size="sm">
                    {operator.status || '—'}
                    {operator.status &&
                        operator.status !== 'Terminated' &&
                        ` · ${computeDaysSinceStatusChange(operator)}d`}
                </Badge>
                <StatusHistoryBar
                    itemId={operator.employeeId}
                    itemType="operator"
                    currentStatus={operator.status}
                    createdAt={operator.createdAt}
                />
            </td>
            <td className="text-text-secondary">
                <div className="flex items-center">{renderStarsOrNA(operator)}</div>
            </td>
            <td className="text-text-secondary">{trainerName || '—'}</td>
            <td>
                <div className="-ml-3 flex items-center">
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation()
                            onOpenComments(operator)
                        }}
                        title={commentsLabel}
                        aria-label={commentsLabel}
                        className={ROW_BUTTON}
                    >
                        <i className="fas fa-comments" aria-hidden="true"></i>
                        <CountBubble
                            count={operator.commentsCount}
                            size="sm"
                            tone="accent"
                            className="absolute right-0 top-0.5"
                        />
                    </button>
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation()
                            onOpenHistory(operator)
                        }}
                        title="View history"
                        aria-label="View history"
                        className={ROW_BUTTON}
                    >
                        <i className="fas fa-history"></i>
                    </button>
                </div>
            </td>
        </tr>
    )
}

export default OperatorListRow
