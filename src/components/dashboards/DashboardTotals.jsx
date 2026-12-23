import React, { useState } from 'react'

import DashboardPeopleSection from './DashboardPeopleSection'
import FleetOverviewSection from './FleetOverviewSection'

const ASSET_TYPES = ['mixers', 'tractors', 'trailers', 'equipment', 'pickups']

/** The totals for the plants in scope as one line of figures. Its button opens the same counts by
 *  asset type, by kind of operator and by manager's role. */
export default function DashboardTotals({ isAggregate, managerStats, stats }) {
    const [open, setOpen] = useState(false)
    const sum = (field) => ASSET_TYPES.reduce((total, type) => total + (stats[type][field] || 0), 0)
    const figures = [
        [stats.fleetTotal, 'Assets'],
        [sum('active'), 'Active'],
        [stats.pickups.stationary, 'Stationary'],
        [sum('shop'), 'In Shop'],
        [sum('spare'), 'Spare'],
        [`${stats.overallAllocationPercent}%`, 'Allocated'],
        [`${stats.verificationAverage}%`, 'Verified This Week'],
        [stats.openIssuesTotal, 'Open Issues'],
        [stats.operators.active, 'Active Operators']
    ].filter(([value, label]) => label !== 'Stationary' || value > 0)
    return (
        <>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-text-secondary">
                {figures.map(([value, label]) => (
                    <span key={label} className="whitespace-nowrap">
                        <span className="font-semibold tabular-nums text-text-primary">{value.toLocaleString()}</span>{' '}
                        {label}
                    </span>
                ))}
                <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setOpen(!open)}
                    className="-ml-2 inline-flex h-9 items-center gap-2 rounded-[4px] border-none bg-transparent px-2 text-[13px] font-medium text-text-primary transition-colors duration-150 hover:bg-bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
                >
                    Counts by Type
                    <i className={`fas fa-chevron-down text-[10px] ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
                </button>
            </div>
            {open && (
                <div className="grid grid-cols-1 items-start gap-4 [@container(min-width:960px)]:grid-cols-2">
                    <FleetOverviewSection isAggregate={isAggregate} stats={stats} />
                    <DashboardPeopleSection isAggregate={isAggregate} managerStats={managerStats} stats={stats} />
                </div>
            )}
        </>
    )
}
