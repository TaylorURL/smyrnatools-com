/* eslint-disable react/forbid-dom-props */
import React from 'react'

import { useIsMobile } from '../../hooks/devices/useIsMobile'
import { Panel } from '../layout/Panel'

/** Resolve allocation bar color via semantic status tokens. */
const allocationColorClass = (pct) =>
    pct >= 80 ? 'bg-status-active' : pct >= 50 ? 'bg-status-warning' : 'bg-status-danger'

const COUNT_HEADINGS = ['Total', 'Active', 'Spare', 'In Shop', 'Stationary']

/** Shared by the first cell of every row: it stays put when the table scrolls sideways. */
const FIRST_CELL = 'sticky left-0 z-10 bg-inherit py-2 pl-4 pr-2 text-left'

/** Shared by the count cells. On a narrow panel three of them fill the space between the two fixed
 *  columns (208px together), so no count is half hidden before the table is scrolled. */
const COUNT_CELL =
    'min-w-[calc((100cqi-208px)/3)] px-1 py-2 text-right [@container(min-width:480px)]:min-w-0 [@container(min-width:480px)]:px-2 [@container(min-width:640px)]:px-3'

/** Shared by the last cell of every row: it stays put too, so on a narrow panel the counts scroll
 *  between the asset type and its allocation. */
const LAST_CELL =
    'sticky right-0 z-10 border-l border-l-border-light bg-inherit py-2 pl-2 pr-4 [@container(min-width:640px)]:border-l-0'

/** Allocation bar with its percent. */
function AllocationBar({ percent }) {
    const pct = Math.min(100, Math.max(0, percent || 0))
    return (
        <div className="flex min-w-16 items-center gap-1">
            <div
                className="h-1.5 flex-1 overflow-hidden rounded-full bg-bg-tertiary"
                role="progressbar"
                aria-valuenow={pct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`Allocation ${pct} percent`}
            >
                <div
                    className={`h-full rounded-full transition-[width] duration-300 ease-out motion-reduce:transition-none ${allocationColorClass(pct)}`}
                    style={{ width: `${pct}%` }}
                />
            </div>
            <span className="w-9 text-right tabular-nums">{pct}%</span>
        </div>
    )
}

/** One row of the fleet table. A count the asset type doesn't have shows as a dash. */
function FleetRow({ active, allocation, dotColor, isTotal, label, shop, spare, stationary, total }) {
    return (
        <tr
            className={`[&>*]:border-t ${
                isTotal
                    ? 'bg-bg-secondary font-semibold [&>*]:border-t-border-medium'
                    : 'bg-bg-primary transition-colors duration-150 hover:bg-bg-hover [&>*]:border-t-border-light'
            }`}
        >
            <th scope="row" className={`${FIRST_CELL} ${isTotal ? 'font-semibold' : 'font-normal'}`}>
                <span className="flex items-center gap-2">
                    <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ background: dotColor }}
                        aria-hidden="true"
                    />
                    {label}
                </span>
            </th>
            {[total, active, spare, shop, stationary].map((count, index) => (
                <td
                    key={COUNT_HEADINGS[index]}
                    className={`${COUNT_CELL} tabular-nums ${count == null ? 'text-text-secondary' : ''}`}
                >
                    {count ?? '—'}
                </td>
            ))}
            <td className={`w-1/4 ${LAST_CELL}`}>
                <AllocationBar percent={allocation} />
            </td>
        </tr>
    )
}

/** One asset type on a phone: its name and allocation over its counts, so nothing is off the side of the
 *  screen. A count the asset type doesn't have is left out. */
function FleetPhoneRow({ active, allocation, dotColor, isTotal, label, shop, spare, stationary, total }) {
    const counts = [total, active, spare, shop, stationary]
        .map((count, index) => [COUNT_HEADINGS[index], count])
        .filter(([, count]) => count != null)
    return (
        <li
            className={`border-b border-border-light px-4 py-3 text-[13px] leading-5 text-text-primary last:border-b-0 ${isTotal ? 'bg-bg-secondary font-semibold' : ''}`}
        >
            <div className="flex items-center justify-between gap-4">
                <span className="flex items-center gap-2">
                    <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ background: dotColor }}
                        aria-hidden="true"
                    />
                    {label}
                </span>
                <div className="w-28">
                    <AllocationBar percent={allocation} />
                </div>
            </div>
            <dl className="m-0 mt-2 grid grid-flow-col auto-cols-fr gap-2">
                {counts.map(([heading, count]) => (
                    <div key={heading}>
                        <dt className="whitespace-nowrap text-[12px] font-normal text-text-secondary">{heading}</dt>
                        <dd className="m-0 font-semibold tabular-nums">{count}</dd>
                    </div>
                ))}
            </dl>
        </li>
    )
}

/** Fleet table: one row per asset type with its status counts and allocation, then a totals row. On a
 *  phone each asset type is a block of its own instead. */
export default function FleetOverviewSection({ displayStats, isAggregate, stats }) {
    const isMobile = useIsMobile()
    const m = displayStats.mixers || {}
    const t = displayStats.tractors || {}
    const tr = displayStats.trailers || {}
    const e = displayStats.equipment || {}
    const p = stats.pickups || {}

    const sumActive = (record) => Number(record?.activeOperators ?? record?.active ?? 0)
    const totals = {
        active: (isAggregate ? 0 : sumActive(m)) + sumActive(t) + sumActive(tr) + sumActive(e) + Number(p.active || 0),
        shop:
            (isAggregate ? 0 : Number(m.shop || 0)) +
            Number(t.shop || 0) +
            Number(tr.shop || 0) +
            Number(e.shop || 0) +
            Number(p.shop || 0),
        spare:
            (isAggregate ? 0 : Number(m.spare || 0)) +
            Number(t.spare || 0) +
            Number(tr.spare || 0) +
            Number(e.spare || 0),
        stationary: Number(p.stationary || 0),
        total:
            (isAggregate ? 0 : Number(m.total || 0)) +
            Number(t.total || 0) +
            Number(tr.total || 0) +
            Number(e.total || 0) +
            Number(p.total || 0)
    }
    const totalAllocation = totals.total > 0 ? Math.round((totals.active / totals.total) * 100) : 0

    const rows = [
        !isAggregate && {
            active: m.activeOperators ?? m.active,
            allocation: m.allocationPercent,
            dotColor: 'var(--tint-info-ink-deep)',
            label: 'Mixers',
            shop: m.shop,
            spare: m.spare,
            total: m.total
        },
        {
            active: t.activeOperators ?? t.active,
            allocation: t.allocationPercent,
            dotColor: 'var(--status-active)',
            label: 'Tractors',
            shop: t.shop,
            spare: t.spare,
            total: t.total
        },
        {
            active: tr.active,
            allocation: tr.allocationPercent,
            dotColor: 'var(--notice-warning-icon)',
            label: 'Trailers',
            shop: tr.shop,
            spare: tr.spare,
            total: tr.total
        },
        {
            active: e.active,
            allocation: e.allocationPercent,
            dotColor: 'var(--role-district)',
            label: 'Equipment',
            shop: e.shop,
            spare: e.spare,
            total: e.total
        },
        {
            active: p.active,
            allocation: p.total > 0 ? Math.round((p.active / p.total) * 100) : 0,
            dotColor: 'var(--series-7)',
            label: 'Pickup trucks',
            shop: p.shop,
            stationary: p.stationary,
            total: p.total
        },
        {
            active: totals.active,
            allocation: totalAllocation,
            dotColor: 'var(--accent)',
            isTotal: true,
            label: 'Total',
            shop: totals.shop,
            spare: totals.spare,
            stationary: totals.stationary || null,
            total: totals.total
        }
    ].filter(Boolean)

    if (isMobile) {
        return (
            <Panel id="fleet" title="Fleet" innerClassName="">
                <ul className="m-0 list-none p-0">
                    {rows.map((row) => (
                        <FleetPhoneRow key={row.label} {...row} />
                    ))}
                </ul>
            </Panel>
        )
    }

    return (
        <Panel
            id="fleet"
            title="Fleet"
            innerClassName="[container-type:inline-size]"
            right={<span className="text-xs text-text-secondary">Active, spare, in-shop by asset type</span>}
        >
            {/* Scrolls sideways when the panel is too narrow for every column, by keyboard too. */}
            <div
                role="region"
                aria-label="Fleet"
                tabIndex={0}
                className="overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
            >
                <table className="w-full border-separate border-spacing-0 whitespace-nowrap text-[13px] leading-5 text-text-primary">
                    <thead>
                        <tr className="bg-bg-tertiary text-xs text-text-secondary">
                            <th scope="col" className={`${FIRST_CELL} font-medium`}>
                                Asset Type
                            </th>
                            {COUNT_HEADINGS.map((heading) => (
                                <th key={heading} scope="col" className={`${COUNT_CELL} font-medium`}>
                                    {heading}
                                </th>
                            ))}
                            <th scope="col" className={`${LAST_CELL} text-left font-medium`}>
                                Allocation
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((row) => (
                            <FleetRow key={row.label} {...row} />
                        ))}
                    </tbody>
                </table>
            </div>
        </Panel>
    )
}
