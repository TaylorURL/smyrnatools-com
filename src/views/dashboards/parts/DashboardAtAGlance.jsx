import React from 'react'

import { Stat, StatGroup } from '../../../components/layout/Panel'
import Skeleton from '../../../components/layout/Skeleton'

const KPI_LABELS = ['Fleet', 'Active', 'In shop', 'Spare', 'Allocation', 'Verified', 'Operators', 'Open issues']

/** The dashboard's headline numbers in one strip across the top. While `loading` it shows the
 *  same labels with placeholders, so nothing below moves when the numbers arrive. */
export function DashboardAtAGlance({ alertCount, displayStats, loading = false, openIssues }) {
    if (loading) {
        return (
            <StatGroup aria-busy="true">
                {KPI_LABELS.map((label) => (
                    <Stat
                        key={label}
                        label={label}
                        hint={'\u00a0'}
                        value={
                            <span className="relative block">
                                {'\u00a0'}
                                <Skeleton className="absolute inset-y-1 left-0 w-14" />
                            </span>
                        }
                    />
                ))}
            </StatGroup>
        )
    }

    const stats = displayStats || {}
    const ops = stats.operators || {}
    const allocation = Math.round(stats.overallAllocationPercent || 0)
    const verified = Math.round(stats.verificationAverage || 0)
    const inShop =
        (stats.mixers?.shop || 0) +
        (stats.tractors?.shop || 0) +
        (stats.trailers?.shop || 0) +
        (stats.equipment?.shop || 0) +
        (stats.pickups?.shop || 0)
    const spare =
        (stats.mixers?.spare || 0) +
        (stats.tractors?.spare || 0) +
        (stats.trailers?.spare || 0) +
        (stats.equipment?.spare || 0)
    const active =
        (stats.mixers?.active || 0) +
        (stats.tractors?.active || 0) +
        (stats.trailers?.active || 0) +
        (stats.equipment?.active || 0) +
        (stats.pickups?.active || 0)
    const stationary = stats.pickups?.stationary || 0

    return (
        <StatGroup className="animate-fade-in-fast motion-reduce:animate-none">
            <Stat label="Fleet" value={(stats.fleetTotal || 0).toLocaleString()} hint="assets" />
            <Stat
                label="Active"
                value={active.toLocaleString()}
                hint={stationary ? `${stationary} stationary` : 'in service'}
            />
            <Stat
                label="In shop"
                value={inShop.toLocaleString()}
                valueColor={inShop > 0 ? 'var(--status-shop)' : undefined}
                hint="out of service"
            />
            <Stat label="Spare" value={spare.toLocaleString()} hint="ready, unassigned" />
            <Stat label="Allocation" value={`${allocation}%`} hint="active of fleet" />
            <Stat
                label="Verified"
                value={`${verified}%`}
                valueColor={verified < 60 ? 'var(--status-warning)' : undefined}
                hint="this week"
            />
            <Stat label="Operators" value={(ops.active || 0).toLocaleString()} hint="active" />
            <Stat
                label="Open issues"
                value={(openIssues || 0).toLocaleString()}
                valueColor={openIssues > 0 ? 'var(--status-danger)' : undefined}
                hint={`${alertCount || 0} alert${alertCount === 1 ? '' : 's'}`}
            />
        </StatGroup>
    )
}
