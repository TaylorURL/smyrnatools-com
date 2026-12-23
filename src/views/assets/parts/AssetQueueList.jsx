import React, { useEffect, useRef } from 'react'

import Badge from '../../../components/badges/Badge'
import { getStatusTone } from '../../../constants/statuses/StatusPaletteConstants'
import AssetStatsUtility, { daysSince, displayStatus } from '../../../utils/statistics/AssetStatisticsUtility'

const CELL = 'border-b border-border-light px-2 py-0'
/** The plant and the marks have columns of their own where there is room. Without it they go under
 *  the driver and the status, the plant first. */
const PLANT_COLUMN = 'hidden [@container(min-width:540px)]:table-cell'
const PLANT_UNDER = '[@container(min-width:540px)]:hidden'
const MARKS_COLUMN = 'hidden [@container(min-width:500px)]:table-cell'
const MARKS_UNDER = '[@container(min-width:500px)]:hidden'

/** An icon with its count or its word for a screen reader. */
function Mark({ children, icon, label, tone }) {
    return (
        <span className="inline-flex items-center gap-1" title={label}>
            <i className={`fas ${icon} text-[12px] ${tone}`} aria-hidden="true" />
            {children && <span aria-hidden="true">{children}</span>}
            <span className="sr-only">{label}</span>
        </span>
    )
}

function QueueListRow({ isActive, isFirst, item, onChoose, operatorName, primaryField }) {
    const buttonRef = useRef(null)
    useEffect(() => {
        if (isActive) buttonRef.current?.scrollIntoView?.({ block: 'nearest' })
    }, [isActive])
    const status = displayStatus(item)
    const days = item.status === 'Retired' ? null : daysSince(item.statusChangedAt)
    const issues = Number(item.openIssuesCount || 0)
    const comments = Number(item.commentsCount || 0)
    const plant = item.assignedPlant || 'No Plant'
    const marks = (
        <span className="inline-flex items-center gap-2">
            {issues > 0 && (
                <Mark
                    icon="fa-wrench"
                    label={`${issues} Open ${issues === 1 ? 'Issue' : 'Issues'}`}
                    tone="text-status-danger"
                >
                    {issues}
                </Mark>
            )}
            {comments > 0 && (
                <Mark
                    icon="fa-comment"
                    label={`${comments} ${comments === 1 ? 'Comment' : 'Comments'}`}
                    tone="text-text-tertiary"
                >
                    {comments}
                </Mark>
            )}
            {item.status !== 'Retired' && !item.isVerified?.() && (
                <Mark icon="fa-hourglass-half" label="Not Verified" tone="text-status-warning" />
            )}
            {AssetStatsUtility.isServiceOverdue(item.lastServiceDate) && item.status !== 'Retired' && (
                <Mark icon="fa-calendar-xmark" label="Service Overdue" tone="text-status-danger" />
            )}
        </span>
    )
    return (
        <tr
            onClick={() => onChoose(item.id)}
            className={`cursor-pointer transition-colors duration-150 ${isActive ? 'bg-bg-tertiary shadow-[inset_3px_0_0_var(--accent-mark)]' : 'bg-bg-primary hover:bg-bg-hover'}`}
        >
            <td className={`${CELL} pl-2`}>
                <button
                    ref={buttonRef}
                    type="button"
                    data-queue-row={item.id}
                    aria-current={isActive ? 'true' : undefined}
                    tabIndex={isActive || isFirst ? 0 : -1}
                    className="h-9 w-full min-w-9 cursor-pointer rounded-[4px] border-none bg-transparent px-2 text-left font-mono text-[13px] font-semibold text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
                >
                    {item[primaryField] || 'No Number'}
                </button>
            </td>
            <td className={`${CELL} w-full max-w-0`}>
                <span className={`block leading-snug ${operatorName ? '' : 'text-text-secondary'}`}>
                    {operatorName || 'No Driver'}
                </span>
                <span className={`block font-mono text-xs text-text-secondary ${PLANT_UNDER}`}>{plant}</span>
            </td>
            <td className={`${CELL} ${PLANT_COLUMN} font-mono text-text-secondary`}>{plant}</td>
            <td className={`${CELL} whitespace-nowrap [@container_(max-width:499px)]:py-2`}>
                <Badge tone={getStatusTone(status)}>
                    {days === null ? status : `${status} · ${days === 0 ? 'Today' : `${days}d`}`}
                </Badge>
                <span className={`mt-1 block text-xs tabular-nums empty:hidden ${MARKS_UNDER}`}>{marks}</span>
            </td>
            <td
                className={`${CELL} ${MARKS_COLUMN} whitespace-nowrap pr-4 text-right text-xs tabular-nums text-text-primary`}
            >
                {marks}
            </td>
        </tr>
    )
}

function SortHeading({ align = '', className = '', filters, label, sortLabel }) {
    const direction = filters.sortKey === sortLabel ? filters.sortDirection : null
    return (
        <th
            scope="col"
            aria-sort={direction ? (direction === 'asc' ? 'ascending' : 'descending') : undefined}
            className={`sticky top-[var(--heading-top,0px)] z-10 border-b border-border-light bg-bg-secondary p-0 ${className}`}
        >
            <button
                type="button"
                onClick={() => filters.handleHeaderClick(sortLabel)}
                className={`flex h-9 w-full items-center gap-1 whitespace-nowrap rounded-[4px] border-none bg-transparent px-2 text-xs font-medium transition-colors duration-150 hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent ${align} ${direction ? 'text-text-primary' : 'text-text-secondary'}`}
            >
                {label}
                {direction && (
                    <i
                        className={`fas fa-arrow-${direction === 'asc' ? 'up' : 'down'} text-[10px]`}
                        aria-hidden="true"
                    />
                )}
            </button>
        </th>
    )
}

/** A dense list of trucks to work through: number, driver, plant, status with its days, and marks
 *  for open issues, comments, a missing verification and overdue service. The up and down arrows
 *  move through it. `outside` are search matches the filters leave out. */
export default function AssetQueueList({ activeId, config, filters, items, onChoose, operators, outside }) {
    const names = new Map(operators.map((operator) => [operator.employeeId, operator.name]))
    const inOrder = [...items, ...outside]

    const handleKeyDown = (event) => {
        const step = { ArrowDown: 1, ArrowUp: -1 }[event.key]
        const current = event.target.dataset?.queueRow
        if (!step || !current) return
        event.preventDefault()
        const next = inOrder[inOrder.findIndex((item) => item.id === current) + step]
        if (!next) return
        event.currentTarget.querySelector(`[data-queue-row="${next.id}"]`)?.focus()
        if (activeId) onChoose(next.id)
    }

    const renderRow = (item, index) => (
        <QueueListRow
            key={item.id}
            isActive={item.id === activeId}
            isFirst={index === 0 && !inOrder.some(({ id }) => id === activeId)}
            item={item}
            onChoose={onChoose}
            operatorName={names.get(item.assignedOperator)}
            primaryField={config.primaryField}
        />
    )

    return (
        <table
            onKeyDown={handleKeyDown}
            className="w-full border-separate border-spacing-0 text-left text-[13px] text-text-primary"
        >
            <thead>
                <tr>
                    <SortHeading className="pl-2" filters={filters} label={config.primaryLabel} sortLabel="Truck #" />
                    <SortHeading filters={filters} label="Driver" sortLabel="Operator" />
                    <SortHeading className={PLANT_COLUMN} filters={filters} label="Plant" sortLabel="Plant" />
                    <SortHeading filters={filters} label="Status" sortLabel="Status" />
                    <SortHeading
                        align="justify-end pr-4"
                        className={MARKS_COLUMN}
                        filters={filters}
                        label="Attention"
                        sortLabel="Verified"
                    />
                </tr>
            </thead>
            <tbody>{items.map(renderRow)}</tbody>
            {outside.length > 0 && (
                <tbody>
                    <tr>
                        <th
                            colSpan={5}
                            scope="rowgroup"
                            className="border-b border-border-light bg-bg-secondary px-4 py-2 text-xs font-medium text-text-secondary"
                        >
                            Potential Matches Outside the Filters: {outside.length}
                        </th>
                    </tr>
                    {outside.map((item) => renderRow(item, -1))}
                </tbody>
            )}
        </table>
    )
}
