import React, { useEffect, useMemo, useState } from 'react'

import { ROAD_STAGES, trucksByPlant } from '../../../utils/dispatch/DispatchSpotUtility'
import DispatchDroneControls from './DispatchDroneControls'
import DispatchDroneRoad from './DispatchDroneRoad'
import DispatchDroneStage from './DispatchDroneStage'
import DispatchDroneTruck from './DispatchDroneTruck'
import { IdleFilm } from './DispatchPlantRow'

/** Stronger than over a white row, to read as well over a picture. */
const SCENE_TINT = { red: 'bg-status-danger/30', yellow: 'bg-warning/30' }

/** The yard with its plant picker over it, the picked truck's details, and the road in its own frame below. Both flash as the
 *  plant's row on the Live tab does. `view` comes
 *  from `useDroneRotation`. */
export default function DispatchDroneModel({ board, inPage = false, view }) {
    const { code, go, hold, next, saved } = view
    const { rows, trucks } = board
    const spots = board.feed?.truck_spots
    const [truckId, setTruckId] = useState(null)
    useEffect(() => setTruckId(null), [code])
    const plants = useMemo(() => {
        const items = trucksByPlant(rows, trucks, spots)
        return rows.map((row, i) => ({
            code: row.code,
            flash: row.flash,
            left: Math.max(0, row.ordered?.remaining || 0),
            name: row.plant.plant_name,
            road: items[i].filter(({ stage }) => ROAD_STAGES.includes(stage)),
            total: row.ordered?.total || 0,
            yard: items[i].filter(({ stage }) => !ROAD_STAGES.includes(stage))
        }))
    }, [rows, spots, trucks])
    const flash = plants.find((plant) => plant.code === code)?.flash
    const picked =
        truckId &&
        plants.flatMap(({ road, yard }) => [...yard, ...road]).find(({ truck }) => truck.samsara_id === truckId)
    return (
        <div className="absolute inset-0 flex flex-col">
            <div className="relative min-h-0 flex-1 max-md:mt-[45px]">
                <DispatchDroneStage
                    camera={saved.camera}
                    code={code}
                    inPage={inPage}
                    next={next}
                    now={board.now}
                    onHold={hold}
                    onPlant={go}
                    onTruck={setTruckId}
                    plants={plants}
                    words={saved.words}
                />
            </div>
            <div className="relative h-[28%] max-h-60 min-h-36 shrink-0 max-md:min-h-48 border-0 border-t border-solid border-border-medium">
                <DispatchDroneRoad
                    camera={saved.camera}
                    code={code}
                    now={board.now}
                    onHold={hold}
                    onTruck={setTruckId}
                    plants={plants}
                />
            </div>
            {flash && <IdleFilm flash={flash} tint={SCENE_TINT} />}
            <DispatchDroneControls
                plants={board.orderedPlants}
                view={view}
                className="!absolute left-3 top-3 w-80 touch:w-96 max-md:left-0 max-md:top-0 max-md:w-full max-md:rounded-none max-md:border-x-0 max-md:border-t-0"
            />
            {picked && (
                <DispatchDroneTruck
                    item={picked}
                    mixerInfo={board.mixerInfo}
                    now={board.now}
                    onClose={() => setTruckId(null)}
                />
            )}
        </div>
    )
}
