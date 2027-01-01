import React from 'react'

import DispatchDroneModel from './DispatchDroneModel'
import DispatchDronePanel from './DispatchDronePanel'

/** The Dispatch board from above: one plant's real yard at a time with its trucks at their stages, and beside it
 *  everything the Live tab says about that plant. */
export default function DispatchDroneView({ board, showParked, view }) {
    if (!view.ready) return <div className="min-h-80 flex-1 bg-bg-tertiary" />
    return (
        <div className="flex min-h-0 flex-1 border-0 border-t border-solid border-border-light max-md:flex-col">
            <aside className="w-[340px] shrink-0 overflow-y-auto border-0 border-r border-solid border-border-light bg-bg-primary max-md:order-2 max-md:w-full max-md:border-r-0">
                <DispatchDronePanel board={board} code={view.code} onPlant={view.go} showParked={showParked} />
            </aside>
            <div className="relative min-w-0 flex-1 max-md:h-[62svh] max-md:flex-none">
                <DispatchDroneModel board={board} showParked={showParked} view={view} />
            </div>
        </div>
    )
}
