import React from 'react'

import { Panel } from '../../../components/layout/Panel'
import { formatCentralDate } from '../../../utils/plans/PlanUtility'

const byDate = (a, b) => (a.pendingDate || '9999').localeCompare(b.pendingDate || '9999')
const byName = (a, b) => a.operatorName.localeCompare(b.operatorName)

function PersonRow({ note, onOpen, person }) {
    return (
        <button
            type="button"
            onClick={() => onOpen(person.operatorName)}
            className="flex min-h-9 w-full cursor-pointer items-center gap-3 border-0 border-b border-solid border-border-light bg-transparent px-4 py-1 text-left text-[13px] transition-colors duration-150 last:border-b-0 hover:bg-bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent max-md:min-h-11"
        >
            <span className="w-10 shrink-0 font-mono text-text-secondary">{person.operatorPlant || '—'}</span>
            <span className="min-w-0 flex-1 truncate font-medium text-text-primary">{person.operatorName}</span>
            <span className="max-w-[45%] shrink-0 truncate text-xs text-text-secondary">{note}</span>
        </button>
    )
}

function Heading({ count, label }) {
    return (
        <h3 className="sticky top-0 m-0 flex justify-between border-b border-solid border-border-light bg-bg-tertiary px-4 py-2 text-xs font-medium text-text-secondary">
            {label} <span className="tabular-nums">{count}</span>
        </h3>
    )
}

/** Operators who have a start date ahead of them, soonest first, and those in training. */
export default function DashboardNewOperators({ onOpen, pending, training }) {
    return (
        <Panel
            title="New Operators"
            className="flex flex-col max-lg:max-h-[420px] lg:absolute lg:inset-0"
            innerClassName="min-h-0 flex-1 overflow-y-auto"
        >
            {pending.length + training.length === 0 && (
                <p className="m-0 p-4 text-[13px] text-text-secondary">No operators are starting or in training.</p>
            )}
            {pending.length > 0 && (
                <>
                    <Heading count={pending.length} label="Pending Start" />
                    {[...pending].sort(byDate).map((person) => (
                        <PersonRow
                            key={person.id}
                            note={person.pendingDate ? formatCentralDate(person.pendingDate) : 'No Start Date'}
                            onOpen={onOpen}
                            person={person}
                        />
                    ))}
                </>
            )}
            {training.length > 0 && (
                <>
                    <Heading count={training.length} label="In Training" />
                    {[...training].sort(byName).map((person) => (
                        <PersonRow
                            key={person.id}
                            note={person.trainerName ? `With ${person.trainerName}` : 'No Trainer'}
                            onOpen={onOpen}
                            person={person}
                        />
                    ))}
                </>
            )}
        </Panel>
    )
}
