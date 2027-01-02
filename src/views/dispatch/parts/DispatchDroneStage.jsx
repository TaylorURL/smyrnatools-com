import React, { useEffect, useState } from 'react'

import useDroneCanvas from '../../../hooks/dispatch/useDroneCanvas'
import { DroneScene } from '../../../utils/dispatch/drone/DroneSceneUtility'
import DispatchDroneTag, { TAG_CLS } from './DispatchDroneTag'

const FADE_MS = 200

/** The 3D model of one plant's yard, or of every yard when `code` is null, with its trucks where they really stand.
 *  `plants` comes from `DispatchDroneModel`. */
export default function DispatchDroneStage({
    camera,
    code,
    inPage,
    next,
    now,
    onHold,
    onPlant,
    onTruck,
    plants,
    words
}) {
    const { boxRef, canvasRef, label, sceneRef, state } = useDroneCanvas(DroneScene, {
        inPage,
        onHold,
        onPick: (pick) => (pick?.plant ? onPlant(pick.plant) : onTruck(pick?.truck || null))
    })
    const [shown, setShown] = useState(code)
    const standing = JSON.stringify(
        plants.map(({ code: at, flash, yard }) => ({
            code: at,
            flash,
            trucks: yard.map(({ spot, stage, truck }) => ({ id: truck.samsara_id, on: truck.engine_on, spot, stage }))
        }))
    )

    useEffect(() => {
        if (state === 'ready') sceneRef.current.setPlants(JSON.parse(standing))
    }, [sceneRef, standing, state])
    useEffect(() => {
        if (state !== 'ready') return
        sceneRef.current.motion = camera
        sceneRef.current.setWords(words)
    }, [camera, sceneRef, words, state])

    // The picture fades out, the scene moves, and it fades back in over the next plant.
    useEffect(() => {
        if (code === shown) return undefined
        const id = setTimeout(() => setShown(code), FADE_MS)
        return () => clearTimeout(id)
    }, [code, shown])
    useEffect(() => {
        if (state === 'ready') sceneRef.current.look(shown)
    }, [sceneRef, shown, state])
    useEffect(() => {
        if (state !== 'ready' || !next) return undefined
        const id = setTimeout(() => sceneRef.current?.prepare(next), 2500)
        return () => clearTimeout(id)
    }, [next, sceneRef, state])

    const visible = state === 'ready' && shown === code
    return (
        <div ref={boxRef} className="absolute inset-0 overflow-hidden bg-bg-tertiary">
            <div
                className={`absolute inset-0 transition-opacity duration-200 ease-out motion-reduce:transition-none ${visible ? 'opacity-100' : 'opacity-0'}`}
            >
                <canvas ref={canvasRef} className="block h-full w-full select-none" aria-hidden="true" />
                {state === 'ready' && (
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
                        {plants
                            .filter((plant) => !shown || plant.code === shown)
                            .flatMap(({ yard }) => yard)
                            .filter(({ truck }) => truck.engine_on)
                            .map((item) => (
                                <DispatchDroneTag
                                    key={item.truck.samsara_id}
                                    innerRef={label(`truck|${item.truck.samsara_id}`)}
                                    item={item}
                                    now={now}
                                    small={!shown}
                                />
                            ))}
                        {!shown &&
                            plants.map((plant) => (
                                <div key={plant.code} ref={label(`plant|${plant.code}`)} className={TAG_CLS}>
                                    <div className="flex items-baseline gap-1 whitespace-nowrap rounded-[3px] bg-bg-primary px-1 text-[12px] leading-4 text-text-primary max-md:text-[9px]">
                                        <span className="font-mono">{plant.code}</span>
                                        <span className="font-semibold max-md:hidden">{plant.name}</span>
                                    </div>
                                </div>
                            ))}
                    </div>
                )}
            </div>
            {state === 'failed' && (
                <p className="absolute inset-0 m-0 flex items-center justify-center p-6 text-center text-sm text-text-secondary">
                    This browser can’t draw the 3D plants. Everything here is also on the Live tab.
                </p>
            )}
            {state === 'loading' && (
                <p
                    role="status"
                    className="absolute inset-0 m-0 flex items-center justify-center text-sm text-text-secondary"
                >
                    Flying to the plant
                </p>
            )}
        </div>
    )
}
