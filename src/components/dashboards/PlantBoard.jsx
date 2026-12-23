/* eslint-disable react/forbid-dom-props */
import React, { useMemo, useState } from 'react'

import { useIsMobile } from '../../hooks/devices/useIsMobile'
import {
    addTallies,
    BOARD_FLEETS,
    comparePlantCodes,
    compareWorstFirst
} from '../../utils/dashboards/PlantBoardUtility'
import EmptyState from '../layout/EmptyState'
import Skeleton from '../layout/Skeleton'
import Switcher from '../layout/Switcher'
import { FilterSelect } from '../sections/top-section/FilterSelect'
import PlantBoardDetail from './PlantBoardDetail'

const ORDERS = [
    { label: 'Worst First', value: 'worst' },
    { label: 'Plant Order', value: 'plant' }
]
const LOADING_ROWS = 12

const SEGMENTS = [
    { color: 'bg-status-active', count: (row) => row.running, key: 'running', label: 'Running' },
    { color: 'bg-status-spare', count: (row) => row.spare, key: 'spare', label: 'Spare' },
    { color: 'bg-status-shop', count: (row) => row.shop.length, key: 'shop', label: 'In Shop' },
    { color: 'bg-status-warning', count: (row) => row.stationary, key: 'stationary', label: 'Stationary' }
]

const ROW_FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent'
const CELL = 'px-1 text-right [@container(min-width:780px)]:px-2'
const HEAD_CELL =
    'sticky top-0 z-10 border-b border-border-medium bg-bg-tertiary px-1 py-2 font-medium [@container(min-width:780px)]:px-2'

/** Running, spare and in shop as one bar, as long as the plant's fleet is beside the largest one. */
function StatusBar({ largest, row, segments }) {
    const parts = segments.map((segment) => ({ ...segment, value: segment.count(row) })).filter(({ value }) => value)
    return (
        <div
            role="img"
            aria-label={parts.map(({ label, value }) => `${value} ${label}`).join(', ') || 'None'}
            className="flex h-3 gap-px overflow-hidden rounded-[3px]"
            style={{ width: `${(row.total / largest) * 100}%` }}
        >
            {parts.map(({ color, key, value }) => (
                <span key={key} className={color} style={{ flexGrow: value }} />
            ))}
        </div>
    )
}

/** Drivers beside the trucks they are for, red when there are fewer. */
function Drivers({ row }) {
    const short = row.drivers < row.needDrivers
    return (
        <span className={short ? 'font-semibold text-status-danger' : ''}>
            {row.drivers} <span className={short ? '' : 'text-text-secondary'}>of {row.needDrivers}</span>
        </span>
    )
}

/** A number that is quiet at zero. */
function Count({ tone = 'text-text-primary', value }) {
    return <span className={value > 0 ? `font-semibold ${tone}` : 'text-text-tertiary'}>{value}</span>
}

const chevron = (isOpen) =>
    `fas fa-chevron-right w-3 text-center text-[10px] text-text-secondary transition-transform duration-150 motion-reduce:transition-none ${isOpen ? 'rotate-90' : ''}`

function BoardTable({ hasDrivers, hasService, isOpen, largest, onToggle, renderDetail, rows, segments, total }) {
    const cells = (row, bar) => (
        <>
            {segments.map(({ count, key }) => (
                <td key={key} className={CELL}>
                    <Count value={count(row)} tone={key === 'shop' ? 'text-status-shop' : undefined} />
                </td>
            ))}
            <td className="w-[26%] pl-4 pr-6 [@container(max-width:899.98px)]:hidden">{bar}</td>
            {hasDrivers && (
                <td className={CELL}>
                    <Drivers row={row} />
                </td>
            )}
            {hasDrivers && (
                <td className={CELL}>
                    <Count value={row.unverified.length} />
                </td>
            )}
            {hasService && (
                <td className={CELL}>
                    <Count value={row.overdue.length} />
                </td>
            )}
            {hasService && (
                <td className={`${CELL} !pr-4`}>
                    <Count value={row.issueCount} />
                </td>
            )}
        </>
    )
    return (
        <table className="w-full border-separate border-spacing-0 text-[13px] tabular-nums text-text-primary">
            <thead>
                <tr className="bg-bg-tertiary text-right text-xs text-text-secondary">
                    <th scope="col" className={`${HEAD_CELL} !pl-10 text-left`}>
                        Plant
                    </th>
                    {segments.map(({ color, key, label }) => (
                        <th key={key} scope="col" className={`${HEAD_CELL} whitespace-nowrap`}>
                            <span
                                className={`mr-1 inline-block h-2 w-2 rounded-[2px] align-baseline ${color}`}
                                aria-hidden="true"
                            />
                            {label}
                        </th>
                    ))}
                    <th scope="col" className={`${HEAD_CELL} !pl-4 text-left [@container(max-width:899.98px)]:hidden`}>
                        Fleet
                    </th>
                    {hasDrivers && (
                        <th scope="col" className={HEAD_CELL}>
                            Drivers for Trucks
                        </th>
                    )}
                    {hasDrivers && (
                        <th scope="col" className={HEAD_CELL}>
                            Not Verified This Week
                        </th>
                    )}
                    {hasService && (
                        <th scope="col" className={HEAD_CELL}>
                            Service Overdue
                        </th>
                    )}
                    {hasService && (
                        <th scope="col" className={`${HEAD_CELL} !pr-4`}>
                            Open Issues
                        </th>
                    )}
                </tr>
            </thead>
            <tbody>
                <tr className="h-10 bg-bg-secondary font-semibold [&>*]:border-b [&>*]:border-border-medium">
                    <th scope="row" className="pl-10 pr-2 text-left font-semibold">
                        {rows.length} {rows.length === 1 ? 'Plant' : 'Plants'}
                    </th>
                    {cells(
                        total,
                        <span className="font-normal text-text-secondary">
                            {total.total.toLocaleString()} Total ·{' '}
                            {total.total ? Math.round((total.running / total.total) * 100) : 0}% Running
                        </span>
                    )}
                </tr>
                {rows.map((row) => {
                    const open = isOpen(row)
                    return (
                        <React.Fragment key={row.code}>
                            <tr
                                onClick={() => onToggle(row)}
                                className={`h-10 cursor-pointer transition-colors duration-150 hover:bg-bg-tertiary [&>*]:border-b [&>*]:border-border-light ${open ? 'bg-bg-tertiary' : 'bg-bg-primary'}`}
                            >
                                <th scope="row" className="p-0 text-left font-normal">
                                    <button
                                        type="button"
                                        aria-expanded={open}
                                        className={`flex min-h-10 w-full cursor-pointer items-center gap-3 border-none bg-transparent py-1 pl-4 pr-2 text-left ${ROW_FOCUS}`}
                                    >
                                        <i className={chevron(open)} aria-hidden="true" />
                                        <span className="font-mono text-text-secondary">{row.code}</span>
                                        <span className="font-heading leading-tight [@container(min-width:1000px)]:whitespace-nowrap text-[15px] font-semibold">
                                            {row.name}
                                        </span>
                                    </button>
                                </th>
                                {cells(row, <StatusBar largest={largest} row={row} segments={segments} />)}
                            </tr>
                            {open && (
                                <tr>
                                    <td
                                        colSpan={2 + segments.length + (hasDrivers ? 2 : 0) + (hasService ? 2 : 0)}
                                        className="border-b border-border-medium bg-bg-secondary p-0"
                                    >
                                        {renderDetail(row)}
                                    </td>
                                </tr>
                            )}
                        </React.Fragment>
                    )
                })}
            </tbody>
        </table>
    )
}

/** One plant's numbers in words, for the phone. Zeros are left out except running. */
function PhoneNumbers({ hasDrivers, row, segments }) {
    const problems = [
        hasDrivers && row.drivers < row.needDrivers && `${row.drivers} Drivers for ${row.needDrivers} Trucks`,
        row.issueCount > 0 && `${row.issueCount} Open Issue${row.issueCount === 1 ? '' : 's'}`,
        row.overdue.length > 0 && `${row.overdue.length} Service Overdue`,
        row.unverified.length > 0 && `${row.unverified.length} Not Verified`
    ].filter(Boolean)
    return (
        <>
            <span className="flex flex-wrap gap-x-3 text-[13px]">
                {segments.map(({ color, count, key, label }) =>
                    count(row) > 0 || key === 'running' ? (
                        <span key={key} className="whitespace-nowrap">
                            <span className={`mr-1 inline-block h-2 w-2 rounded-[2px] ${color}`} aria-hidden="true" />
                            <span className="font-semibold tabular-nums">{count(row)}</span> {label}
                        </span>
                    ) : null
                )}
            </span>
            {problems.length > 0 && <span className="text-xs text-text-secondary">{problems.join(' · ')}</span>}
        </>
    )
}

function BoardList({ hasDrivers, isOpen, largest, onToggle, renderDetail, rows, segments, total }) {
    return (
        <div className="text-text-primary">
            <div className="flex flex-col gap-1 border-b border-border-medium bg-bg-tertiary px-4 py-2">
                <span className="text-[13px] font-semibold">
                    {rows.length} {rows.length === 1 ? 'Plant' : 'Plants'}, {total.total.toLocaleString()} Total
                </span>
                <PhoneNumbers hasDrivers={hasDrivers} row={total} segments={segments} />
            </div>
            {rows.map((row) => {
                const open = isOpen(row)
                return (
                    <div key={row.code} className="border-b border-border-light last:border-b-0">
                        <button
                            type="button"
                            aria-expanded={open}
                            onClick={() => onToggle(row)}
                            className={`flex w-full cursor-pointer flex-col gap-1 border-none px-4 py-2 text-left ${ROW_FOCUS} ${open ? 'bg-bg-tertiary' : 'bg-transparent'}`}
                        >
                            <span className="flex w-full items-baseline gap-2">
                                <span className="font-mono text-[13px] text-text-secondary">{row.code}</span>
                                <span className="min-w-0 flex-1 truncate font-heading text-[15px] font-semibold">
                                    {row.name}
                                </span>
                                <i className={chevron(open)} aria-hidden="true" />
                            </span>
                            <span className="block w-full">
                                <StatusBar largest={largest} row={row} segments={segments} />
                            </span>
                            <PhoneNumbers hasDrivers={hasDrivers} row={row} segments={segments} />
                        </button>
                        {open && (
                            <div className="border-t border-border-light bg-bg-secondary">{renderDetail(row)}</div>
                        )}
                    </div>
                )
            })}
        </div>
    )
}

/** A row per plant: what runs, what is down, who can drive and what is overdue. One fleet at a time or
 *  all together, worst plant first. A row opens to the trucks behind its numbers. */
export default function PlantBoard({ actions, isLoading, onOpenRecord, plants, shopMoves }) {
    const isMobile = useIsMobile()
    const [fleet, setFleet] = useState('all')
    const [order, setOrder] = useState('worst')
    const [openCodes, setOpenCodes] = useState(() => new Map())

    const fleets = BOARD_FLEETS.filter(({ key }) => !plants.length || plants[0].fleets[key])
    const shownFleet = fleets.some(({ key }) => key === fleet) ? fleet : 'all'
    const { rows, total } = useMemo(() => {
        const list = plants.map(({ code, fleets: tallies, name }) => ({
            code,
            name,
            ...(tallies[shownFleet] ?? addTallies(Object.values(tallies)))
        }))
        list.sort(order === 'worst' ? compareWorstFirst : comparePlantCodes)
        return { rows: list, total: addTallies(list) }
    }, [order, plants, shownFleet])

    const segments = SEGMENTS.filter(({ count, key }) => key !== 'stationary' || count(total) > 0)
    // A plant alone on the board starts open.
    const isOpen = (row) => openCodes.get(row.code) ?? rows.length === 1
    const chosen = fleets.find(({ key }) => key === shownFleet)
    const board = {
        hasDrivers: !chosen || Boolean(chosen.position),
        hasService: !chosen?.untracked,
        isOpen,
        largest: Math.max(1, ...rows.map((row) => row.total)),
        onToggle: (row) => setOpenCodes((codes) => new Map(codes).set(row.code, !isOpen(row))),
        renderDetail: (row) => <PlantBoardDetail onOpenRecord={onOpenRecord} row={row} shopMoves={shopMoves} />,
        rows,
        segments,
        total
    }
    const fleetOptions = [{ label: 'All', value: 'all' }, ...fleets.map(({ key, label }) => ({ label, value: key }))]

    return (
        <section aria-label="Plants" className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
                {isMobile ? (
                    <div className="min-w-0 flex-1">
                        <FilterSelect
                            ariaLabel="Fleet"
                            options={fleetOptions.map((option) =>
                                option.value === 'all' ? { ...option, label: 'All Fleets' } : option
                            )}
                            value={shownFleet}
                            onChange={setFleet}
                        />
                    </div>
                ) : (
                    <Switcher ariaLabel="Fleet" options={fleetOptions} value={shownFleet} onChange={setFleet} />
                )}
                <div className="ml-auto flex items-center gap-2 max-md:w-full max-md:justify-between">
                    <Switcher ariaLabel="Order" options={ORDERS} value={order} onChange={setOrder} />
                    <div className="flex items-center gap-2">{actions}</div>
                </div>
            </div>
            <div
                className="overflow-clip rounded-card border border-border-light bg-bg-primary [container-type:inline-size]"
                aria-busy={isLoading}
            >
                {isLoading ? (
                    <>
                        <span role="status" className="sr-only">
                            Loading dashboard
                        </span>
                        <div className="h-9 border-b border-border-medium bg-bg-tertiary" />
                        {Array.from({ length: LOADING_ROWS }, (_, index) => (
                            <div
                                key={index}
                                className="flex h-10 items-center justify-between gap-6 border-b border-border-light px-4 last:border-b-0 max-md:h-20"
                            >
                                <Skeleton className="h-3 w-44" />
                                <Skeleton className="h-3 w-2/5" />
                            </div>
                        ))}
                    </>
                ) : rows.length === 0 ? (
                    <EmptyState icon="fa-industry" title="No Plants">
                        There are no plants in this region.
                    </EmptyState>
                ) : isMobile ? (
                    <BoardList {...board} />
                ) : (
                    <BoardTable {...board} />
                )}
            </div>
        </section>
    )
}
