/* eslint-disable react/forbid-dom-props */
import React from 'react'

import { Panel } from '../layout/Panel'

/** Resolve allocation bar color via semantic status tokens. */
const allocationColorClass = (pct) =>
    pct >= 80 ? 'bg-status-active' : pct >= 50 ? 'bg-status-warning' : 'bg-status-danger'

/** Allocation bar with its percent. On phones it shrinks with the column so the table fits. */
function AllocationBar({ percent }) {
    const pct = Math.min(100, Math.max(0, percent || 0))
    return (
        <div className="flex items-center gap-1.5 sm:gap-2 sm:min-w-[120px]">
            <div
                className="flex-1 h-1.5 rounded-full overflow-hidden bg-bg-tertiary"
                role="progressbar"
                aria-valuenow={pct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`Allocation ${pct} percent`}
            >
                <div
                    className={`h-full rounded-full transition-[width] duration-500 ease-out ${allocationColorClass(pct)}`}
                    style={{ width: `${pct}%` }}
                />
            </div>
            <span className="text-[11px] sm:text-[11.5px] font-semibold font-mono tabular-nums sm:min-w-[36px] text-right text-text-primary">
                {pct}%
            </span>
        </div>
    )
}

/** One row of the fleet table. The Spare, In shop and Stationary columns hide on small screens
 *  so a phone fits the rest without scrolling sideways. */
function FleetRow({ active, allocation, dotColor, isTotal, label, shop, spare, stationary, total }) {
    const rowClass = isTotal
        ? 'font-semibold bg-bg-secondary border-t border-border-medium'
        : 'transition-colors duration-150 hover:bg-bg-hover'
    return (
        <tr className={rowClass}>
            <td className="px-3 py-2 text-[12.5px] text-text-primary">
                <div className="flex items-center gap-2">
                    <span
                        className="w-2 h-2 rounded-sm flex-shrink-0"
                        style={{ background: dotColor }}
                        aria-hidden="true"
                    />
                    <span>{label}</span>
                </div>
            </td>
            <td className="px-3 py-2 text-right font-mono tabular-nums text-[12.5px] font-semibold text-text-primary">
                {total ?? '—'}
            </td>
            <td className="px-3 py-2 text-right font-mono tabular-nums text-[12.5px] font-semibold text-text-primary">
                {active ?? '—'}
            </td>
            <td
                className={`hidden sm:table-cell px-3 py-2 text-right font-mono tabular-nums text-[12.5px] font-semibold ${
                    spare != null ? 'text-text-primary' : 'text-text-secondary'
                }`}
            >
                {spare ?? '—'}
            </td>
            <td className="hidden sm:table-cell px-3 py-2 text-right font-mono tabular-nums text-[12.5px] font-semibold text-text-primary">
                {shop ?? '—'}
            </td>
            <td
                className={`hidden md:table-cell px-3 py-2 text-right font-mono tabular-nums text-[12.5px] font-semibold ${
                    stationary != null ? 'text-text-primary' : 'text-text-secondary'
                }`}
            >
                {stationary ?? '—'}
            </td>
            <td className="px-2 sm:px-3 py-2 sm:w-[220px]">
                <AllocationBar percent={allocation} />
            </td>
        </tr>
    )
}

/** Fleet table: one row per asset type with its status counts and allocation, then a totals row. */
export default function FleetOverviewSection({ accentColor: _accentColor, displayStats, isAggregate, stats }) {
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

    return (
        <Panel
            id="fleet"
            title="Fleet"
            innerClassName=""
            right={<span className="text-[11px] text-text-tertiary">Active, spare, in-shop by asset type</span>}
        >
            {/* Scrolls sideways only if a column is ever too wide; the hidden columns already
                make the table fit a phone. */}
            <div className="overflow-x-auto -mx-px">
                <table className="w-full border-collapse">
                    <thead>
                        <tr className="bg-bg-secondary">
                            <th
                                scope="col"
                                className="px-3 py-2 text-left text-[11px] font-semibold text-text-secondary border-b border-border-light"
                            >
                                Asset Type
                            </th>
                            <th
                                scope="col"
                                className="px-3 py-2 text-right text-[11px] font-semibold text-text-secondary border-b border-border-light"
                            >
                                Total
                            </th>
                            <th
                                scope="col"
                                className="px-3 py-2 text-right text-[11px] font-semibold text-text-secondary border-b border-border-light"
                            >
                                Active
                            </th>
                            <th
                                scope="col"
                                className="hidden sm:table-cell px-3 py-2 text-right text-[11px] font-semibold text-text-secondary border-b border-border-light"
                            >
                                Spare
                            </th>
                            <th
                                scope="col"
                                className="hidden sm:table-cell px-3 py-2 text-right text-[11px] font-semibold text-text-secondary border-b border-border-light"
                            >
                                In Shop
                            </th>
                            <th
                                scope="col"
                                className="hidden md:table-cell px-3 py-2 text-right text-[11px] font-semibold text-text-secondary border-b border-border-light"
                            >
                                Stationary
                            </th>
                            <th
                                scope="col"
                                className="px-2 sm:px-3 py-2 text-left text-[11px] font-semibold text-text-secondary border-b border-border-light"
                            >
                                Allocation
                            </th>
                        </tr>
                    </thead>
                    <tbody className="border-border-light">
                        {!isAggregate && (
                            <FleetRow
                                active={m.activeOperators ?? m.active}
                                allocation={m.allocationPercent}
                                dotColor="var(--tint-info-ink-deep)"
                                label="Mixers"
                                shop={m.shop}
                                spare={m.spare}
                                total={m.total}
                            />
                        )}
                        <FleetRow
                            active={t.activeOperators ?? t.active}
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
                            label="Pickup trucks"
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
