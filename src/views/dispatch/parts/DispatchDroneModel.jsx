import React, { useEffect, useState } from 'react'

import DispatchDroneControls from './DispatchDroneControls'
import DispatchDroneStage, { trucksAt } from './DispatchDroneStage'
import DispatchDroneTruck from './DispatchDroneTruck'

/** The model with its plant picker over it, and the picked truck's details. `view` comes from `useDroneRotation`. */
export default function DispatchDroneModel({ board, inPage = false, showParked, view }) {
    const { code, go, next, saved } = view
    const [truckId, setTruckId] = useState(null)
    useEffect(() => setTruckId(null), [code])
    const row = board.rows.find((one) => one.code === code)
    const picked = truckId && row && trucksAt(row, showParked).find(({ truck }) => truck.samsara_id === truckId)
    return (
        <>
            <div className="absolute inset-0 max-md:top-[37px]">
                <DispatchDroneStage
                    camera={saved.camera}
                    code={code}
                    inPage={inPage}
                    next={next}
                    now={board.now}
                    onPlant={go}
                    onTruck={setTruckId}
                    rows={board.rows}
                    showParked={showParked}
                    words={saved.words}
                />
            </div>
            <DispatchDroneControls
                plants={board.orderedPlants}
                view={view}
                className="!absolute left-3 top-3 w-72 max-md:left-0 max-md:top-0 max-md:w-full max-md:rounded-none max-md:border-x-0 max-md:border-t-0"
            />
            {picked && (
                <DispatchDroneTruck
                    item={picked}
                    mixerInfo={board.mixerInfo}
                    now={board.now}
                    onClose={() => setTruckId(null)}
                />
            )}
        </>
    )
}
