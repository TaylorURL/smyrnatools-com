import React, { useEffect } from 'react'

import useDroneCanvas from '../../../hooks/dispatch/useDroneCanvas'
import { RoadScene } from '../../../utils/dispatch/drone/DroneRoadUtility'
import DispatchDroneTag from './DispatchDroneTag'

/** The trucks out of the yard in a scene of their own: To Job, Internal Transit, To Plant and On Site, for the plant in
 *  the model above it or for every plant at once. */
export default function DispatchDroneRoad({ camera, code, now, onHold, onTruck, plants }) {
    const { boxRef, canvasRef, label, sceneRef, state } = useDroneCanvas(RoadScene, {
        onHold,
        onPick: (pick) => onTruck(pick?.truck || null)
    })
    const shown = plants.filter((plant) => !code || plant.code === code)
    const items = shown.flatMap(({ road }) => road)
    const total = shown.reduce((sum, plant) => sum + plant.total, 0)
    const standing = JSON.stringify({
        code,
        done: total ? 1 - shown.reduce((sum, plant) => sum + plant.left, 0) / total : 0,
        trucks: items.map(({ stage, truck }) => ({ id: truck.samsara_id, on: truck.engine_on, stage }))
    })
    useEffect(() => {
        if (state === 'ready') sceneRef.current.setTrucks(JSON.parse(standing))
    }, [sceneRef, standing, state])
    useEffect(() => {
        if (state === 'ready') sceneRef.current.motion = camera
    }, [camera, sceneRef, state])
    // The yard above says so when 3D can't be drawn
    if (state === 'failed') return null
    return (
        <div ref={boxRef} className="absolute inset-0 overflow-hidden bg-bg-tertiary">
            <canvas ref={canvasRef} className="block h-full w-full select-none" aria-hidden="true" />
            {state === 'ready' && (
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
                    {items
                        .filter(({ truck }) => truck.engine_on)
                        .map((item) => (
                            <DispatchDroneTag
                                key={item.truck.samsara_id}
                                innerRef={label(`truck|${item.truck.samsara_id}`)}
                                item={item}
                                now={now}
                                small={!code}
                            />
                        ))}
                </div>
            )}
        </div>
    )
}
