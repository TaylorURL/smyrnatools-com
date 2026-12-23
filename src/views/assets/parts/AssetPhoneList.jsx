import React from 'react'

import Badge from '../../../components/badges/Badge'
import { UNVERIFIED_LINE, YardMarks } from '../../../components/yards/YardTag'
import { getStatusTone } from '../../../constants/statuses/StatusPaletteConstants'
import { YARD_FLEETS } from '../../../constants/yards/YardBoardConstants'
import YardBoardUtility from '../../../utils/yards/YardBoardUtility'

/** The list on a phone: one truck per line under the same headed groups as the table. */
export default function AssetPhoneList({ fleetKey, groups, onSelectItem, operators }) {
    const nameById = new Map(operators.map((operator) => [operator.employeeId, operator.name]))
    return (
        <div className="mx-4 mb-6 overflow-clip rounded-card border border-solid border-border-light bg-bg-primary">
            {groups.map((group) => (
                <section key={group.label} aria-label={group.label}>
                    <h2 className="sticky top-[var(--sticky-cover-height,0px)] z-10 m-0 flex justify-between border-b border-solid border-border-light bg-bg-tertiary px-3 py-2 text-xs font-medium text-text-primary">
                        {group.label} <span className="tabular-nums">{group.items.length}</span>
                    </h2>
                    {group.items.map((item) => {
                        const tag = YardBoardUtility.createTag(YARD_FLEETS[fleetKey], item, {
                            issues: Number(item.openIssuesCount || 0),
                            since: item.statusChangedAt || item.createdAt
                        })
                        return (
                            <button
                                key={item.id}
                                type="button"
                                onClick={() => onSelectItem(item.id)}
                                className="flex min-h-11 w-full cursor-pointer items-center gap-2 border-0 border-b border-solid border-border-light bg-transparent px-3 text-left text-[13px] text-text-primary active:bg-bg-tertiary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
                            >
                                <span
                                    className={`w-11 shrink-0 truncate font-mono font-semibold tabular-nums ${tag.unverified ? UNVERIFIED_LINE : ''}`}
                                >
                                    {tag.number}
                                </span>
                                <span className="w-8 shrink-0 font-mono text-xs text-text-secondary">
                                    {tag.plantCode}
                                </span>
                                <span
                                    className={`min-w-0 flex-1 truncate ${tag.driverMissing ? 'text-status-warning' : ''}`}
                                >
                                    {nameById.get(item.assignedOperator) || (tag.driverMissing ? 'No Driver' : '')}
                                </span>
                                <span className="flex shrink-0 gap-1">
                                    <YardMarks tag={tag} />
                                </span>
                                <Badge
                                    tone={getStatusTone(tag.status === 'Active' ? 'Active' : tag.statusLabel)}
                                    size="sm"
                                >
                                    {`${tag.status === 'In Shop' ? 'Shop' : tag.statusLabel}${tag.days ? ` ${tag.days}d` : ''}`}
                                </Badge>
                            </button>
                        )
                    })}
                </section>
            ))}
        </div>
    )
}
