import React, { useState } from 'react'

import { getStatusTone } from '../../constants/statuses/StatusPaletteConstants'
import Badge from '../badges/Badge'
import CountedFilters from '../sections/CountedFilters'

const ROWS_SHOWN = 5
const PLURALS = { Person: 'People' }

const countLabel = (count, unit) => `${count.toLocaleString()} ${count === 1 ? unit : PLURALS[unit] || `${unit}s`}`

const LINK_BUTTON =
    'inline-flex min-h-9 items-center gap-2 rounded-[4px] border-none bg-transparent px-2 text-[13px] font-medium text-text-secondary transition-colors duration-150 hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent'

/** One truck or person and its action. The button covers the row, so a click anywhere does it. Where
 *  that is not opening the record, the name does. */
function QueueRow({ action, onOpen, plantName, row }) {
    const isPerson = row.type === 'Operator'
    return (
        <li className="relative grid min-h-11 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 border-t border-border-light px-4 py-1 text-[13px] transition-colors duration-150 hover:bg-bg-hover [@container(min-width:640px)]:grid-cols-[minmax(0,5fr)_minmax(0,5fr)_minmax(0,5fr)_minmax(0,3fr)_72px]">
            <span className="flex min-w-0 items-baseline gap-2">
                {action === 'Verify' ? (
                    <button
                        type="button"
                        aria-label={`Open ${row.name}`}
                        onClick={() => onOpen(row, 'Open')}
                        className="relative z-10 -my-1 min-h-9 min-w-9 cursor-pointer rounded-[4px] border-none bg-transparent p-0 text-left font-mono text-[13px] font-medium text-text-primary underline decoration-border-medium underline-offset-4 hover:decoration-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                        {row.name}
                    </button>
                ) : (
                    <span
                        className={`truncate font-medium text-text-primary ${isPerson || row.type === 'Pickup' ? '' : 'font-mono'}`}
                    >
                        {row.name}
                    </span>
                )}
                {!isPerson && <span className="shrink-0 text-xs text-text-secondary">{row.type}</span>}
            </span>
            <span className="col-start-1 flex min-w-0 flex-wrap items-center gap-x-2 text-text-secondary [@container(min-width:640px)]:col-start-2">
                {row.stage && <Badge tone={getStatusTone(row.stage)}>{row.stage}</Badge>}
                {row.detail && <span className="min-w-0">{row.detail}</span>}
                {row.when && <span className="tabular-nums [@container(min-width:640px)]:hidden">{row.when}</span>}
            </span>
            <span className="col-start-1 flex min-w-0 gap-2 text-text-secondary [@container(min-width:640px)]:col-start-3">
                <span className="font-mono">{row.plantCode || 'No Plant'}</span>
                <span className="truncate">{plantName}</span>
            </span>
            <span className="hidden whitespace-nowrap text-right tabular-nums text-text-primary [@container(min-width:640px)]:block">
                {row.when}
            </span>
            <button
                type="button"
                aria-label={`${action} ${row.name}`}
                onClick={() => onOpen(row, action)}
                className="btn-secondary col-start-2 row-span-3 row-start-1 justify-center px-3 after:absolute after:inset-0 [@container(min-width:640px)]:col-start-5 [@container(min-width:640px)]:row-span-1"
            >
                {action}
            </button>
        </li>
    )
}

/** One job: its name, how much of it there is and where, then its rows, longest waiting first. */
function QueueGroup({ group, isOnly, note, onOpen, onOpenList, plantNames }) {
    const [expanded, setExpanded] = useState(false)
    const showAll = expanded || isOnly
    const rows = showAll ? group.rows : group.rows.slice(0, ROWS_SHOWN)
    const hidden = group.rows.length - ROWS_SHOWN
    const plantCount = new Set(group.rows.map((row) => row.plantCode).filter(Boolean)).size
    return (
        <section aria-label={group.label} className="border-t border-border-medium">
            <header className="flex flex-wrap items-center gap-x-3 bg-bg-secondary px-4 py-1">
                <h2 className="m-0 flex min-h-9 items-center font-heading text-[15px] font-semibold text-text-primary">
                    {group.label}
                </h2>
                <span className="text-[13px] tabular-nums text-text-secondary">
                    {countLabel(group.rows.length, group.unit)}
                    {plantCount > 0 && ` at ${countLabel(plantCount, 'Plant')}`}
                </span>
                {note && (
                    <span className="flex items-center gap-2 text-[13px] text-text-primary">
                        <i className="fas fa-circle-exclamation text-status-danger" aria-hidden="true" />
                        {note}
                    </span>
                )}
                {group.lists && (
                    <span className="-mr-2 ml-auto flex">
                        {group.lists.map((list) => (
                            <button
                                key={list.status}
                                type="button"
                                aria-label={`${list.label} List`}
                                onClick={() => onOpenList(list.status)}
                                className={LINK_BUTTON}
                            >
                                {list.label} List
                            </button>
                        ))}
                    </span>
                )}
            </header>
            <ul className="m-0 list-none p-0">
                {rows.map((row) => (
                    <QueueRow
                        key={`${row.type}-${row.id}`}
                        action={group.action}
                        onOpen={onOpen}
                        plantName={plantNames[row.plantCode]}
                        row={row}
                    />
                ))}
            </ul>
            {hidden > 0 && !isOnly && (
                <div className="border-t border-border-light px-2 py-1">
                    <button
                        type="button"
                        aria-expanded={expanded}
                        onClick={() => setExpanded(!expanded)}
                        className={LINK_BUTTON}
                    >
                        {expanded ? 'Show Fewer' : `View ${hidden} More`}
                        <i
                            className={`fas fa-chevron-down text-[10px] ${expanded ? 'rotate-180' : ''}`}
                            aria-hidden="true"
                        />
                    </button>
                </div>
            )}
        </section>
    )
}

/** What needs doing at the plants in scope, grouped by the job. A button per job narrows the list to
 *  it and shows all of it. */
export default function DashboardWorkQueue({ groups, onOpen, onOpenList, plantNames, shopOverSpare }) {
    const [chosen, setChosen] = useState('all')
    const withRows = groups.filter((group) => group.rows.length > 0)
    // The chosen job can empty when the plant changes.
    const current = withRows.some((group) => group.id === chosen) ? chosen : 'all'
    const shown = current === 'all' ? withRows : withRows.filter((group) => group.id === current)
    const total = withRows.reduce((sum, group) => sum + group.rows.length, 0)
    const clear = groups.filter((group) => group.rows.length === 0).map((group) => group.label)

    return (
        <section
            aria-label="Work Queue"
            className="min-w-0 overflow-clip rounded-card border border-border-light bg-bg-primary [container-type:inline-size]"
        >
            {withRows.length > 0 && (
                <CountedFilters
                    label="Work Queue Filters"
                    onChange={setChosen}
                    options={[
                        { count: total, id: 'all', label: 'All' },
                        ...withRows.map(({ id, label, rows }) => ({ count: rows.length, id, label }))
                    ]}
                    value={current}
                />
            )}
            {shown.map((group) => (
                <QueueGroup
                    key={group.id}
                    group={group}
                    isOnly={current !== 'all'}
                    note={
                        group.id === 'down' && shopOverSpare
                            ? `More Mixers in Shop (${shopOverSpare.shop}) Than Spare (${shopOverSpare.spare})`
                            : ''
                    }
                    onOpen={onOpen}
                    onOpenList={onOpenList}
                    plantNames={plantNames}
                />
            ))}
            {withRows.length === 0 && (
                <p className="m-0 p-4 text-[13px] text-text-secondary">Nothing needs doing at these plants.</p>
            )}
            {withRows.length > 0 && clear.length > 0 && current === 'all' && (
                <p className="m-0 border-t border-border-medium px-4 py-3 text-[13px] text-text-secondary">
                    All clear: {clear.join(', ')}.
                </p>
            )}
        </section>
    )
}
