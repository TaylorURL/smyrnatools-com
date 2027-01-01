import React, { Suspense, useEffect, useState } from 'react'

import useDispatchBoard from '../../../hooks/dispatch/useDispatchBoard'
import useDroneRotation from '../../../hooks/dispatch/useDroneRotation'
import { getSessionUserId } from '../../../services/auth/SessionService'
import { UserService } from '../../../services/users/UserService'
import { lazyWithRecovery } from '../../../utils/network/ChunkRecoveryUtility'
import { PlantStanding } from '../../dispatch/parts/DispatchPlantRow'
import DispatchPlantStatus from '../../dispatch/parts/DispatchPlantStatus'
import DispatchRotationCell from '../../dispatch/parts/DispatchRotationCell'

/** Its own file, since it brings the 3D library with it. */
const DispatchDroneModel = lazyWithRecovery(() => import('../../dispatch/parts/DispatchDroneModel'))

/** The plant, its model and how it stands. It is left out where the region has no plants on the Dispatch board. */
function DronePlants({ regionCode }) {
    const board = useDispatchBoard(regionCode)
    const view = useDroneRotation(board.rows.map(({ code }) => code))
    if (!board.isLoading && !board.rows.length) return null
    const row = board.rows.find(({ code }) => code === view.code)
    return (
        <section
            aria-label="Plants from above"
            className="overflow-hidden rounded-card border border-border-light bg-bg-primary"
        >
            <div className="relative h-[clamp(320px,52svh,560px)] bg-bg-tertiary">
                {view.ready && (
                    <Suspense fallback={null}>
                        <DispatchDroneModel board={board} inPage showParked={false} view={view} />
                    </Suspense>
                )}
            </div>
            {row && (
                <div className="flex flex-wrap items-start gap-x-8 gap-y-2 border-0 border-t border-solid border-border-light px-4 py-3">
                    <DispatchPlantStatus
                        running={!!row.rotation?.trucks.length}
                        shutDown={row.shutDown}
                        yardsLeft={board.aujsLive ? row.ordered?.remaining : null}
                    >
                        <PlantStanding
                            aujsLive={board.aujsLive}
                            late={row.late}
                            ordered={row.ordered}
                            yards={board.yards}
                        />
                    </DispatchPlantStatus>
                    <div className="min-w-56 max-w-md flex-1">
                        <DispatchRotationCell rotation={row.rotation} />
                    </div>
                </div>
            )}
        </section>
    )
}

/** The Drone View on the Dashboard: a plant manager's own plant, or every plant in turn for everyone else, with a
 *  picker for any other. Only people who can open Dispatch see it. */
export default function DashboardDroneSection({ regionCode }) {
    const [allowed, setAllowed] = useState(false)
    useEffect(() => {
        let cancelled = false
        UserService.hasPermission(getSessionUserId(), 'mixers.view')
            .then((can) => !cancelled && setAllowed(!!can))
            .catch(() => {})
        return () => {
            cancelled = true
        }
    }, [])
    return allowed ? <DronePlants regionCode={regionCode} /> : null
}
