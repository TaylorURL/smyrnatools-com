import React from 'react'

import DispatchDelayedTrucks from './DispatchDelayedTrucks'
import DispatchLoadingRateCell from './DispatchLoadingRateCell'
import DispatchPlantName from './DispatchPlantName'
import DispatchPlantStatus from './DispatchPlantStatus'
import DispatchRotationCell from './DispatchRotationCell'
import DispatchYardChips from './DispatchYardChips'

/** How many of a plant's jobs AUJS has behind, and how far behind the worst one is. */
export function LateJobs({ late }) {
    const jobs = new Set(late.map((l) => l.order)).size
    return (
        <div
            className="text-[12px] font-semibold text-status-danger"
            title={late.map((l) => `#${l.order} ${l.customer}`).join('\n')}
        >
            {jobs} {jobs === 1 ? 'job' : 'jobs'} behind · {late[0].minutesLate} min
        </div>
    )
}

/** A gray film over the whole row of a plant that is done for the day. It lets clicks and hovers through. It
 *  sits in a cell but fills the row, the nearest positioned box: drawn on the row itself it adds a column. */
function ShutDownFilm({ shown }) {
    return (
        <span
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 bg-text-tertiary/20 transition-opacity duration-300 ease-out motion-reduce:transition-none ${shown ? 'opacity-100' : 'opacity-0'}`}
        />
    )
}

/** Puts every flashing row on the same beat, whenever each one started. */
function flashTogether(film) {
    for (const animation of film?.getAnimations?.() || []) animation.startTime = 0
}

const ROW_TINT = { red: 'bg-status-danger/15', yellow: 'bg-warning/[0.18]' }

/** A slight red or yellow flash over the whole row of a plant with trucks idle in its yard, as `idleFlash` says.
 *  It fills the row the way ShutDownFilm does, and holds a steady tint for anyone who has motion turned down. */
export function IdleFilm({ flash, tint = ROW_TINT }) {
    return (
        <span
            ref={flashTogether}
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 animate-row-flash motion-reduce:animate-none motion-reduce:opacity-60 ${tint[flash]}`}
        />
    )
}

/** Where a plant stands against the schedule, in one line. */
export function PlantStanding({ aujsLive, late, ordered, yards }) {
    if (!aujsLive) return <span className="text-[12px] text-text-secondary">No Schedule</span>
    if (yards && !ordered) return <span className="text-[12px] text-text-secondary">No Orders</span>
    if (ordered && ordered.remaining <= 0)
        return <span className="text-[12px] font-medium text-text-secondary">Complete for the Day</span>
    if (late.length) return <LateJobs late={late} />
    return <span className="text-[12px] font-medium text-status-active">On Schedule</span>
}

/** One plant on the Live board. `row` is the plant as `useDispatchBoard` gives it. */
export default function DispatchPlantRow({ row, aujsLive, mixerInfo, now, showAll, showParked, yards }) {
    const { flash, late, ordered, plant, rate, rotation, shutDown, sites, yard } = row
    const stages = new Map(rotation?.trucks.map(({ truck, stage }) => [truck.samsara_id, stage]))
    const chips = [
        ...yard.clocks.map((t) => [t, 'clock']),
        ...(showParked ? yard.parked.map((t) => [t, 'parked']) : [])
    ]
    return (
        <tr className="relative border-b border-border-light text-[13px] animate-fade-in motion-reduce:animate-none last:border-b-0">
            <td
                className={`py-1 pl-4 pr-3 align-top [@container_(min-width:860px)]:pr-0 ${late.length ? "relative before:absolute before:inset-y-0 before:left-0 before:w-1 before:bg-status-danger before:content-['']" : ''}`}
            >
                <DispatchPlantName plant={plant} />
            </td>
            <td data-label="Trucks in Rotation" className="px-3 py-1 align-top">
                <DispatchRotationCell rotation={rotation} />
            </td>
            <td data-label="In Yard" className="px-3 py-1 align-top">
                {chips.length ? (
                    <DispatchYardChips
                        chips={chips}
                        stages={stages}
                        mixerInfo={mixerInfo}
                        now={now}
                        showAll={showAll}
                    />
                ) : (
                    <span className="text-[13px] text-text-secondary">Yard Clear</span>
                )}
            </td>
            <td data-label="Delayed Operators" className="px-3 py-1 align-top">
                <DispatchDelayedTrucks trucks={sites} mixerInfo={mixerInfo} now={now} showAll={showAll} />
            </td>
            <td data-label="Status" className="px-3 py-1 align-top">
                <DispatchPlantStatus
                    running={!!rotation?.trucks.length}
                    shutDown={shutDown}
                    yardsLeft={ordered?.remaining}
                >
                    <PlantStanding aujsLive={aujsLive} late={late} ordered={ordered} yards={yards} />
                </DispatchPlantStatus>
            </td>
            <td data-label="Loaded per Hour" className="px-3 py-1 align-top">
                <DispatchLoadingRateCell rate={rate} />
                <ShutDownFilm shown={shutDown} />
                {flash && <IdleFilm flash={flash} />}
            </td>
        </tr>
    )
}
