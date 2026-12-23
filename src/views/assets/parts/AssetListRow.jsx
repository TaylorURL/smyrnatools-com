import React from 'react'

import Badge from '../../../components/badges/Badge'
import CountBubble from '../../../components/badges/CountBubble'
import StatusHistoryBar from '../../../components/histories/StatusHistoryBar'
import StarRating from '../../../components/ratings/StarRating'
import { getStatusTone } from '../../../constants/statuses/StatusPaletteConstants'

/** Row buttons are 36px square with their margins pulled in, so a row stays one line tall unless
 *  the operator has trainees to list. */
const ICON_BUTTON_CLASS =
    'relative -my-2 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] border-none bg-transparent text-[12px] text-text-tertiary cursor-pointer transition-colors duration-150 hover:bg-bg-tertiary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary'
const COPY_BUTTON_CLASS = `${ICON_BUTTON_CLASS} -mx-1`

/** Long text wraps, so a column can shrink to its longest word. */
const TEXT_CLASS = 'block max-w-40 break-words 2xl:max-w-60'

/** A button's name with its count as the bubble draws it. */
const withCount = (label, count) => (count > 0 ? `${label}, ${count > 9 ? '9+' : count}` : label)

/** One row of the asset list. Cells come from the config's columns, each drawn by its `type`. */
export default function AssetListRow({
    className,
    config,
    duplicates,
    item,
    onComment,
    onHistory,
    onIssue,
    onOperatorComment,
    onOperatorHistory,
    onSelect,
    onSendMessage,
    onVerify,
    operators,
    plants,
    style,
    tractors
}) {
    const { columns } = config.listConfig

    /** Copies text and briefly shows a tick. The icon class is set directly, not through state, so
     *  the table doesn't re-render. */
    const handleCopy = (event, text) => {
        event.stopPropagation()
        navigator.clipboard.writeText(text)
        const icon = event.currentTarget.querySelector('i')
        if (!icon) return
        const original = icon.className
        icon.className = 'fas fa-check text-status-active'
        setTimeout(() => {
            icon.className = original
        }, 1500)
    }

    const copyButton = (text, title = 'Copy') => (
        <button
            type="button"
            onClick={(event) => handleCopy(event, text)}
            title={title}
            aria-label={title}
            className={COPY_BUTTON_CLASS}
        >
            <i className="fas fa-copy" />
        </button>
    )

    const renderCell = (col) => {
        const cellClass = col.bold ? 'font-semibold' : undefined

        if (col.type === 'status') {
            const displayStatus = col.getDisplayStatus ? col.getDisplayStatus(item) : item.status
            const dateToUse = item.statusChangedAt || item.createdAt
            const days = dateToUse
                ? Math.max(1, Math.floor((Date.now() - new Date(dateToUse).getTime()) / 86400000))
                : 1
            const daysSuffix = displayStatus && displayStatus !== 'Retired' ? ` · ${days}d` : ''
            return (
                <td key={col.key} className={cellClass}>
                    <div
                        className={
                            col.inline
                                ? 'flex items-center gap-2 [&>:last-child]:mt-0 [&>:last-child]:w-14'
                                : 'flex flex-col gap-1'
                        }
                    >
                        <Badge
                            tone={getStatusTone(displayStatus)}
                            size="sm"
                            className={col.inline ? 'whitespace-nowrap' : 'self-start'}
                        >
                            {`${displayStatus || '---'}${daysSuffix}`}
                        </Badge>
                        <StatusHistoryBar
                            itemId={item.id}
                            itemType={config.historyType}
                            currentStatus={item.status}
                            createdAt={item.createdAt}
                        />
                    </div>
                </td>
            )
        }

        if (col.type === 'truckNumber') {
            const val = col.getValue ? col.getValue(item) : item[col.key]
            return (
                <td key={col.key} className="font-mono font-semibold">
                    {val ? (
                        <div className="flex items-center gap-1">
                            <span className="tabular-nums">{val}</span>
                            {copyButton(val, col.copyTitle || 'Copy')}
                        </div>
                    ) : (
                        '---'
                    )}
                </td>
            )
        }

        if (col.type === 'operator') {
            const operator = operators.find((op) => op.employeeId === item[col.lookupField || 'assignedOperator'])
            const assignedTrainees = operator?.isTrainer
                ? operators.filter((op) => op.assignedTrainer === operator.employeeId)
                : []
            return (
                <td key={col.key} className={cellClass}>
                    {operator?.name ? (
                        <div className="flex flex-col gap-1">
                            <div className="flex items-center gap-1">
                                <span className={`${TEXT_CLASS} font-medium`} title={operator.name}>
                                    {operator.name}
                                </span>
                                {copyButton(operator.name, 'Copy operator name')}
                                <span className="ml-auto inline-flex items-center border-l border-border-light pl-1">
                                    <button
                                        type="button"
                                        onClick={(event) => {
                                            event.stopPropagation()
                                            onOperatorComment?.(operator)
                                        }}
                                        className={ICON_BUTTON_CLASS}
                                        title={withCount('Operator comments', operator.commentsCount)}
                                        aria-label={withCount('Operator comments', operator.commentsCount)}
                                    >
                                        <i className="fas fa-comment" aria-hidden="true" />
                                        <CountBubble
                                            count={operator.commentsCount}
                                            size="sm"
                                            tone="accent"
                                            className="absolute right-0 top-0.5"
                                        />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={(event) => {
                                            event.stopPropagation()
                                            onOperatorHistory?.(operator)
                                        }}
                                        className={ICON_BUTTON_CLASS}
                                        title="Operator history"
                                        aria-label="Operator history"
                                    >
                                        <i className="fas fa-history" aria-hidden="true" />
                                    </button>
                                </span>
                            </div>
                            {assignedTrainees.length > 0 && (
                                <div className="flex flex-wrap items-center gap-1">
                                    {assignedTrainees.map((trainee) => (
                                        <Badge
                                            key={trainee.employeeId}
                                            tone="warning"
                                            variant="soft"
                                            size="sm"
                                            weight="semibold"
                                            uppercase={false}
                                            icon="user-graduate"
                                            title={`Trainee: ${trainee.name}`}
                                        >
                                            {trainee.name}
                                        </Badge>
                                    ))}
                                </div>
                            )}
                        </div>
                    ) : (
                        <span className="italic text-text-secondary">Unassigned</span>
                    )}
                </td>
            )
        }

        if (col.type === 'stars') {
            const rating = item[col.ratingField || col.key] || 0
            const showNAForRetired = col.naForRetired && item.status === 'Retired'
            return (
                <td key={col.key} className={cellClass}>
                    {showNAForRetired ? (
                        <span className="text-text-secondary">N/A</span>
                    ) : (
                        <div className={`flex items-center gap-x-2 gap-y-1 ${col.inline ? '' : 'flex-wrap'}`}>
                            <StarRating value={rating} tone="warning" size="xs" />
                            {col.dirtyWarning && rating > 0 && rating < 3 && (
                                <Badge tone="danger" variant="soft" size="xs">
                                    Dirty
                                </Badge>
                            )}
                        </div>
                    )}
                </td>
            )
        }

        if (col.type === 'verified') {
            const isVerified = col.getIsVerified ? col.getIsVerified(item) : item.isVerified?.()
            return (
                <td key={col.key} className={cellClass}>
                    {item.status === 'Retired' ? (
                        <Badge tone="neutral" variant="soft" size="sm">
                            N/A
                        </Badge>
                    ) : (
                        <Badge
                            as="button"
                            tone={isVerified ? 'success' : 'warning'}
                            size="sm"
                            icon={isVerified ? 'check-circle' : 'exclamation-circle'}
                            onClick={(event) => {
                                event.stopPropagation()
                                onVerify?.(item.id, config.getModalIdentifier(item))
                            }}
                            title={isVerified ? 'Verified' : 'Click to verify'}
                            aria-label={isVerified ? 'Verified' : 'Verify'}
                            className={isVerified ? '!cursor-default' : ''}
                        >
                            {isVerified ? 'Verified' : 'Verify'}
                        </Badge>
                    )}
                </td>
            )
        }

        if (col.type === 'tractor') {
            const tractor = item.assignedTractor ? tractors.find((t) => t.id === item.assignedTractor) : null
            return (
                <td key={col.key} className={`tabular-nums ${cellClass || ''}`}>
                    {tractor?.truckNumber || '---'}
                </td>
            )
        }

        if (col.type === 'vin') {
            const vinVal = col.getValue ? col.getValue(item) : item[col.key]
            const normalizedKey = col.normalize?.(item)
            const isDuplicate = normalizedKey && duplicates[col.duplicateKey]?.has(normalizedKey)
            return (
                <td key={col.key} className="font-mono text-text-secondary">
                    {vinVal ? (
                        <div className="flex items-center gap-1">
                            <span className="text-[12px] tabular-nums">{vinVal}</span>
                            {copyButton(vinVal, 'Copy VIN')}
                            {isDuplicate && (
                                <Badge
                                    tone="warning"
                                    variant="soft"
                                    size="xs"
                                    icon="exclamation-triangle"
                                    title="Duplicate VIN"
                                    role="img"
                                    aria-label="Duplicate VIN"
                                />
                            )}
                        </div>
                    ) : (
                        '---'
                    )}
                </td>
            )
        }

        if (col.type === 'textWithWarning') {
            const val = col.getValue ? col.getValue(item) : item[col.key]
            const normalizedKey = col.normalize?.(item)
            const isDuplicate = normalizedKey && duplicates[col.duplicateKey]?.has(normalizedKey)
            return (
                <td key={col.key} className={cellClass}>
                    <div className="flex items-center gap-2">
                        <span className={TEXT_CLASS} title={val || undefined}>
                            {val || '---'}
                        </span>
                        {isDuplicate && (
                            <Badge
                                tone="warning"
                                variant="soft"
                                size="xs"
                                icon="exclamation-triangle"
                                title={col.warningTitle}
                                role="img"
                                aria-label={col.warningTitle}
                            />
                        )}
                    </div>
                </td>
            )
        }

        if (col.type === 'number') {
            const val = col.getValue ? col.getValue(item) : item[col.key]
            const hasWarning = col.getWarning?.(item)
            return (
                <td key={col.key} className={cellClass}>
                    {val != null ? (
                        <span className="inline-flex items-center gap-2">
                            <span className="tabular-nums font-mono">{val}</span>
                            {hasWarning && (
                                <Badge
                                    tone="danger"
                                    variant="soft"
                                    size="xs"
                                    icon="exclamation-triangle"
                                    title={col.warningTitle}
                                    role="img"
                                    aria-label={col.warningTitle}
                                />
                            )}
                        </span>
                    ) : (
                        '---'
                    )}
                </td>
            )
        }

        if (col.type === 'actions') {
            const identifier = config.getModalIdentifier(item)
            return (
                <td key={col.key} className={cellClass}>
                    <div className="-ml-3 flex items-center">
                        <button
                            type="button"
                            onClick={(event) => {
                                event.stopPropagation()
                                onComment(item.id, identifier)
                            }}
                            className={ICON_BUTTON_CLASS}
                            title={withCount('View comments', item.commentsCount)}
                            aria-label={withCount('View comments', item.commentsCount)}
                        >
                            <i className="fas fa-comments" />
                            <CountBubble
                                count={item.commentsCount}
                                size="sm"
                                tone="accent"
                                className="absolute right-0 top-0.5"
                            />
                        </button>
                        <button
                            type="button"
                            onClick={(event) => {
                                event.stopPropagation()
                                onIssue(item.id, identifier)
                            }}
                            className={ICON_BUTTON_CLASS}
                            title={withCount('View issues', item.openIssuesCount)}
                            aria-label={withCount('View issues', item.openIssuesCount)}
                        >
                            <i className="fas fa-tools" />
                            <CountBubble
                                count={item.openIssuesCount}
                                size="sm"
                                tone="danger"
                                className="absolute right-0 top-0.5"
                            />
                        </button>
                        <button
                            type="button"
                            onClick={(event) => {
                                event.stopPropagation()
                                onHistory(item)
                            }}
                            className={ICON_BUTTON_CLASS}
                            title="View history"
                            aria-label="View history"
                        >
                            <i className="fas fa-history" />
                        </button>
                        <button
                            type="button"
                            onClick={(event) => {
                                event.stopPropagation()
                                onSendMessage?.(item, identifier)
                            }}
                            className={ICON_BUTTON_CLASS}
                            title="Send as message"
                            aria-label="Send as message"
                        >
                            <i className="fas fa-paper-plane" />
                        </button>
                    </div>
                </td>
            )
        }

        if (col.type === 'plant') {
            const plant = plants.find((p) => p.code === item[col.key || 'assignedPlant'])
            const plantName = plant?.name || item[col.key || 'assignedPlant']
            return (
                <td key={col.key || 'plant'} className={cellClass}>
                    <span className={TEXT_CLASS} title={plantName || undefined}>
                        {plantName || '---'}
                    </span>
                </td>
            )
        }

        const val = col.getValue ? col.getValue(item) : item[col.key]
        return (
            <td key={col.key} className={cellClass}>
                <span className={TEXT_CLASS} title={val ? String(val) : undefined}>
                    {val || '---'}
                </span>
            </td>
        )
    }

    return (
        <tr className={className} onClick={() => onSelect(item.id)} style={style}>
            {columns.map(renderCell)}
        </tr>
    )
}
