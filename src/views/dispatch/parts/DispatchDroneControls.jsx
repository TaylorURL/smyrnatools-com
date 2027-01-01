import React from 'react'

import { useReducedMotion } from '../../../hooks/motion/useReducedMotion'

const STEP_CLS =
    'flex h-9 w-9 max-md:h-11 max-md:w-11 touch:h-11 touch:w-11 shrink-0 cursor-pointer items-center justify-center border-0 bg-transparent text-text-primary transition-colors duration-150 hover:bg-bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent'
const SELECT_CLS =
    'h-9 max-md:h-11 touch:h-11 min-w-0 flex-1 cursor-pointer rounded-none border-0 border-x border-solid border-border-medium bg-transparent py-0 pl-3 pr-9 text-[13px] max-md:text-base touch:text-base font-medium text-text-primary hover:bg-bg-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent'

/** Which plant the drone is over: a picker for any of them, the ones either side, the rotation's pause and play, and a
 *  switch for the camera's own movement. */
export default function DispatchDroneControls({ plants, view, className = '' }) {
    const { code, go, held, move, moving, play, playing, saved, turn } = view
    const reduced = useReducedMotion()
    return (
        <div
            className={`relative flex items-center overflow-hidden rounded-[4px] border border-border-medium bg-bg-primary ${className}`}
        >
            <button type="button" aria-label="Previous plant" onClick={() => turn(-1)} className={STEP_CLS}>
                <i className="fas fa-chevron-left text-[12px]" aria-hidden="true" />
            </button>
            <select
                aria-label="Plant"
                value={code ?? 'all'}
                onChange={(event) => go(event.target.value === 'all' ? null : event.target.value)}
                className={SELECT_CLS}
            >
                <option value="all">All Plants</option>
                {plants.map(({ plant_code: value, plant_name: name }) => (
                    <option key={value} value={value}>
                        {value} {name}
                    </option>
                ))}
            </select>
            <button type="button" aria-label="Next plant" onClick={() => turn(1)} className={STEP_CLS}>
                <i className="fas fa-chevron-right text-[12px]" aria-hidden="true" />
            </button>
            <button
                type="button"
                aria-label={playing ? 'Pause the rotation' : 'Rotate through plants'}
                title={playing ? 'Pause the Rotation' : 'Rotate Through Plants'}
                onClick={play}
                className={`${STEP_CLS} border-l border-solid border-border-medium`}
            >
                <i className={`fas ${playing ? 'fa-pause' : 'fa-play'} text-[12px]`} aria-hidden="true" />
            </button>
            {!reduced && code && (
                <button
                    type="button"
                    aria-label={moving ? 'Stop the camera moving' : 'Start the camera moving'}
                    title={moving ? 'Stop the Camera' : 'Start the Camera'}
                    onClick={move}
                    className={`${STEP_CLS} border-l border-solid border-border-medium`}
                >
                    <i className={`fas ${moving ? 'fa-video' : 'fa-video-slash'} text-[12px]`} aria-hidden="true" />
                </button>
            )}
            {playing && !held && (
                <span
                    key={code}
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 h-0.5 w-full origin-left animate-fill-across bg-accent motion-reduce:hidden"
                    // eslint-disable-next-line react/forbid-dom-props
                    style={{ animationDuration: `${saved.seconds}s` }}
                />
            )}
        </div>
    )
}
