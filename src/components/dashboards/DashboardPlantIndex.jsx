/* eslint-disable react/forbid-dom-props */
import React from 'react'

import { Panel } from '../layout/Panel'

const ROW =
    'grid w-full grid-cols-[3rem_minmax(0,1fr)_4rem_4rem] items-center gap-2 border-0 border-t border-solid border-border-light px-4 py-2 text-left text-[13px] text-text-primary transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent'

/** One plant, or all of them, with its running trucks as a figure and a bar. */
function PlantRow({ code, isOn, name, onClick, running = 0, total = 0 }) {
    return (
        <li>
            <button
                type="button"
                aria-pressed={isOn}
                onClick={onClick}
                className={`${ROW} min-h-9 ${isOn ? 'bg-bg-tertiary font-medium' : 'bg-transparent hover:bg-bg-hover'}`}
            >
                <span className="font-mono text-text-secondary">{code}</span>
                <span className="truncate">{name}</span>
                <span className="h-1.5 overflow-hidden rounded-full bg-border-light" aria-hidden="true">
                    <span
                        className="block h-full rounded-full bg-[color:var(--accent-mark)]"
                        style={{ width: total ? `${(running / total) * 100}%` : 0 }}
                    />
                </span>
                <span className="whitespace-nowrap text-right tabular-nums">
                    {running} / {total}
                </span>
            </button>
        </li>
    )
}

/** Every plant with its running trucks out of all it has. Choosing one narrows the queue to it, and
 *  choosing it again goes back to all. */
export default function DashboardPlantIndex({ isAggregate, onSelect, plants, runningByPlant, selectedPlant }) {
    const totals = plants.reduce(
        (sum, { code }) => ({
            running: sum.running + (runningByPlant[code]?.running || 0),
            total: sum.total + (runningByPlant[code]?.total || 0)
        }),
        { running: 0, total: 0 }
    )
    return (
        <Panel
            title="Plants"
            innerClassName=""
            right={
                <span className="text-xs text-text-secondary">
                    Active {isAggregate ? 'Tractors' : 'Mixers'} / All {isAggregate ? 'Tractors' : 'Mixers'}
                </span>
            }
        >
            <ul className="-mt-px m-0 list-none p-0">
                <PlantRow
                    code="All"
                    isOn={!selectedPlant}
                    name={`${plants.length} Plants`}
                    onClick={() => onSelect('')}
                    {...totals}
                />
                {plants.map(({ code, name }) => (
                    <PlantRow
                        key={code}
                        code={code}
                        isOn={selectedPlant === code}
                        name={name}
                        onClick={() => onSelect(selectedPlant === code ? '' : code)}
                        {...runningByPlant[code]}
                    />
                ))}
            </ul>
        </Panel>
    )
}
