/* eslint-disable react/forbid-dom-props */
import React from 'react'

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

/** Fleet table: one row per asset type with its status counts and allocation, then a totals row. */
export default function FleetOverviewSection({ isAggregate, stats }) {
    const m = stats.mixers
    const t = stats.tractors
    const tr = stats.trailers
    const e = stats.equipment
    const p = stats.pickups

    const totals = {
        active: (isAggregate ? 0 : m.active) + t.active + tr.active + e.active + p.active,
        shop: (isAggregate ? 0 : m.shop) + t.shop + tr.shop + e.shop + p.shop,
        spare: (isAggregate ? 0 : m.spare) + t.spare + tr.spare + e.spare,
        stationary: p.stationary,
        total: (isAggregate ? 0 : m.total) + t.total + tr.total + e.total + p.total
    }
    const totalAllocation = totals.total > 0 ? Math.round((totals.active / totals.total) * 100) : 0

    return (
        <Panel
            id="fleet"
            title="Fleet"
            innerClassName="[container-type:inline-size]"
            right={<span className="text-xs text-text-secondary">Assets by Status</span>}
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
                        {!isAggregate && (
                            <FleetRow
                                active={m.active}
                                allocation={m.allocationPercent}
                                dotColor="var(--tint-info-ink-deep)"
                                label="Mixers"
                                shop={m.shop}
                                spare={m.spare}
                                total={m.total}
                            />
                        )}
                        <FleetRow
                            active={t.active}
                            allocation={t.allocationPercent}
                            dotColor="var(--status-active)"
                            label="Tractors"
                            shop={t.shop}
                            spare={t.spare}
                            total={t.total}
                        />
                        <FleetRow
                            active={tr.active}
                            allocation={tr.allocationPercent}
                            dotColor="var(--notice-warning-icon)"
                            label="Trailers"
                            shop={tr.shop}
                            spare={tr.spare}
                            total={tr.total}
                        />
                        <FleetRow
                            active={e.active}
                            allocation={e.allocationPercent}
                            dotColor="var(--role-district)"
                            label="Equipment"
                            shop={e.shop}
                            spare={e.spare}
                            total={e.total}
                        />
                        <FleetRow
                            active={p.active}
                            allocation={p.total > 0 ? Math.round((p.active / p.total) * 100) : 0}
                            dotColor="var(--series-7)"
                            label="Pickup Trucks"
                            shop={p.shop}
                            stationary={p.stationary}
                            total={p.total}
                        />
                        <FleetRow
                            active={totals.active}
                            allocation={totalAllocation}
                            dotColor="var(--accent)"
                            isTotal
                            label="Total"
                            shop={totals.shop}
                            spare={totals.spare}
                            stationary={totals.stationary || null}
                            total={totals.total}
                        />
                    </tbody>
                </table>
            </div>
        </Panel>
    )
}
