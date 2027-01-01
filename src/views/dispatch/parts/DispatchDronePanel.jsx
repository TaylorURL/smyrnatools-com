import React from 'react'

import DispatchDelayedTrucks from './DispatchDelayedTrucks'
import DispatchLoadingRateCell from './DispatchLoadingRateCell'
import { PlantStanding } from './DispatchPlantRow'
import DispatchPlantStatus from './DispatchPlantStatus'
import DispatchRotationCell from './DispatchRotationCell'
import DispatchYardChips from './DispatchYardChips'

function Group({ label, children }) {
    return (
        <section className="border-0 border-b border-solid border-border-light px-4 py-3 last:border-b-0">
            <h3 className="m-0 mb-1 text-xs font-medium text-text-secondary">{label}</h3>
            {children}
        </section>
    )
}

function Standing({ board, row }) {
    const { late, ordered, rotation, shutDown } = row
    return (
        <DispatchPlantStatus
            running={!!rotation?.trucks.length}
            shutDown={shutDown}
            yardsLeft={board.aujsLive ? ordered?.remaining : null}
        >
            <PlantStanding aujsLive={board.aujsLive} late={late} ordered={ordered} yards={board.yards} />
        </DispatchPlantStatus>
    )
}

/** Every plant in one list beside the model of all of them. Picking one flies to it. */
function EveryPlant({ board, onPlant }) {
    return board.rows.map((row) => (
        <button
            key={row.code}
            type="button"
            onClick={() => onPlant(row.code)}
            className="flex w-full cursor-pointer items-start gap-2 border-0 border-b border-solid border-border-light bg-transparent px-4 py-2 text-left transition-colors duration-150 last:border-b-0 hover:bg-bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
        >
            <span className="w-8 shrink-0 font-mono text-[12px] leading-5 text-text-secondary">{row.code}</span>
            <span className="min-w-0 flex-1">
                <span className="block truncate font-heading text-[15px] font-semibold leading-5 text-text-primary">
                    {row.plant.plant_name}
                </span>
                <Standing board={board} row={row} />
            </span>
            <span className="shrink-0 text-right text-[12px] leading-5 text-text-secondary">
                <span className="font-semibold tabular-nums text-text-primary">{row.rotation?.trucks.length || 0}</span>{' '}
                Trucks
            </span>
        </button>
    ))
}

/** What the Live tab says about the plant the drone is over, beside its model. */
export default function DispatchDronePanel({ board, code, onPlant, showParked }) {
    const row = board.rows.find((one) => one.code === code)
    if (!row) return <EveryPlant board={board} onPlant={onPlant} />
    const { rate, rotation, sites, yard } = row
    const chips = [
        ...yard.clocks.map((truck) => [truck, 'clock']),
        ...(showParked ? yard.parked.map((truck) => [truck, 'parked']) : [])
    ]
    const stages = new Map(rotation?.trucks.map(({ stage, truck }) => [truck.samsara_id, stage]))
    return (
        <>
            <Group label="Status">
                <Standing board={board} row={row} />
            </Group>
            <Group label="Trucks in Rotation">
                <DispatchRotationCell rotation={rotation} />
            </Group>
            <Group label="In Yard">
                {chips.length ? (
                    <DispatchYardChips
                        chips={chips}
                        stages={stages}
                        mixerInfo={board.mixerInfo}
                        now={board.now}
                        showAll
                    />
                ) : (
                    <span className="text-[13px] text-text-secondary">Yard Clear</span>
                )}
            </Group>
            <Group label="Delayed Operators">
                <DispatchDelayedTrucks trucks={sites} mixerInfo={board.mixerInfo} now={board.now} showAll />
            </Group>
            <Group label="Loaded per Hour">
                <DispatchLoadingRateCell rate={rate} />
            </Group>
        </>
    )
}
