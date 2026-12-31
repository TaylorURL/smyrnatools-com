/* eslint-disable react/forbid-dom-props */
import React from 'react'

import { Panel } from '../../../components/layout/Panel'

/** One label and its count. The total is shaded and sits at the bottom of its half, so the two
 *  halves end level however many rows each has. */
function CountRow({ color, isTotal, label, value }) {
    return (
        <div
            className={`flex items-center justify-between gap-3 px-4 py-2 text-[13px] leading-5 text-text-primary ${
                isTotal
                    ? 'mt-auto border-t border-border-medium bg-bg-secondary font-semibold'
                    : 'border-b border-border-light [&:nth-last-child(2)]:border-b-0'
            }`}
        >
            <dt className="flex min-w-0 items-center gap-2">
                {color && (
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: color }} aria-hidden="true" />
                )}
                {label}
            </dt>
            <dd className="m-0 tabular-nums">{value.toLocaleString()}</dd>
        </div>
    )
}

/** Half of the people panel: a heading with its count, a row per category, then the total. */
function CountGroup({ emptyText, label, meta, rows, total, totalLabel }) {
    return (
        <div className="flex min-w-0 flex-col">
            <div className="flex items-baseline justify-between gap-3 border-b border-border-light bg-bg-tertiary px-4 py-2 text-xs text-text-secondary">
                <span className="font-medium">{label}</span>
                <span className="tabular-nums">{meta}</span>
            </div>
            {rows.length > 0 ? (
                <dl className="m-0 flex flex-1 flex-col">
                    {rows.map((row) => (
                        <CountRow key={row.label} {...row} />
                    ))}
                    <CountRow isTotal label={totalLabel} value={total} />
                </dl>
            ) : (
                <p className="m-0 p-4 text-[13px] text-text-secondary">{emptyText}</p>
            )}
        </div>
    )
}

/** People panel: operators by type and managers by role, one row per category. The halves stack
 *  when the panel is narrow. */
export default function DashboardPeopleSection({ displayStats, isAggregate, managerStats }) {
    const ops = displayStats.operators || {}
    const mixerOps = ops.mixerAssigned || 0
    const tractorOps = ops.tractorAssigned || 0
    const lightDuty = ops.lightDuty || 0
    const pending = ops.pending || 0
    const training = ops.training || 0
    const unassigned = ops.unassigned || 0
    const totalOperators = ops.total || 0

    const managers = managerStats || { buckets: {}, total: 0 }
    const managerRows = [
        { color: 'var(--role-manager)', label: 'Plant managers', value: managers.buckets.plant || 0 },
        { color: 'var(--role-district)', label: 'District managers', value: managers.buckets.district || 0 },
        { color: 'var(--role-dispatcher)', label: 'Dispatchers', value: managers.buckets.dispatcher || 0 },
        { color: 'var(--role-safety)', label: 'Safety', value: managers.buckets.safety || 0 },
        { color: 'var(--role-other)', label: 'Other', value: managers.buckets.other || 0 }
    ].filter((row) => row.value > 0)

    const operatorRows = [
        !isAggregate && { color: 'var(--tint-info-ink-deep)', label: 'Mixer Operators', value: mixerOps },
        { color: 'var(--status-active)', label: 'Tractor Operators', value: tractorOps },
        training > 0 && { color: 'var(--status-warning)', label: 'Training', value: training },
        lightDuty > 0 && { color: 'var(--tint-purple-ink)', label: 'Light Duty', value: lightDuty },
        pending > 0 && { color: 'var(--tint-emerald-ink)', label: 'Pending Start', value: pending },
        unassigned > 0 && { color: 'var(--tint-warning-ink-deep)', label: 'Unassigned', value: unassigned }
    ].filter(Boolean)

    return (
        <Panel
            id="people"
            title="People"
            innerClassName="[container-type:inline-size]"
            right={
                <span className="text-xs tabular-nums text-text-secondary">
                    {totalOperators} operators · {managers.total} managers
                </span>
            }
        >
            <div className="grid grid-cols-1 divide-y divide-border-light [@container(min-width:520px)]:grid-cols-2 [@container(min-width:520px)]:divide-x [@container(min-width:520px)]:divide-y-0">
                <CountGroup
                    label="Operators"
                    meta={`${totalOperators} on roster`}
                    rows={operatorRows}
                    total={totalOperators}
                    totalLabel="Total operators"
                />
                <CountGroup
                    emptyText="No managers in scope."
                    label="Managers"
                    meta={`${managers.total} total`}
                    rows={managerRows}
                    total={managers.total}
                    totalLabel="Total managers"
                />
            </div>
        </Panel>
    )
}
