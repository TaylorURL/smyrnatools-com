import React, { useCallback, useMemo, useRef, useState } from 'react'

import Switcher from '../../../components/layout/Switcher'
import YardFleet from '../../../components/yards/YardFleet'
import { YARD_FLEETS } from '../../../constants/yards/YardBoardConstants'
import useAssetVerification from '../../../hooks/assets/useAssetVerification'
import YardBoardUtility from '../../../utils/yards/YardBoardUtility'
import EquipmentConfig from '../../assets/configs/EquipmentConfig'
import MixerConfig from '../../assets/configs/MixerConfig'
import PickupTruckConfig from '../../assets/configs/PickupTruckConfig'
import TractorConfig from '../../assets/configs/TractorConfig'
import TrailerConfig from '../../assets/configs/TrailerConfig'
import AssetModals from '../../assets/parts/AssetModals'

/** Each fleet type's asset config and the column its history rows name it by. */
const SOURCES = {
    equipment: { config: EquipmentConfig, idField: 'equipment_id' },
    mixers: { config: MixerConfig, idField: 'mixer_id' },
    pickups: { config: PickupTruckConfig, idField: 'truck_id' },
    tractors: { config: TractorConfig, idField: 'tractor_id' },
    trailers: { config: TrailerConfig, idField: 'trailer_id' }
}
const FLEET_ORDER = ['mixers', 'tractors', 'trailers', 'equipment', 'pickups']
const NO_ITEMS = []
const NO_RESULT = { filtered: NO_ITEMS }

function Total({ label, note, value }) {
    return (
        <span className="inline-flex items-baseline gap-2 whitespace-nowrap">
            <span className="font-heading text-[20px] font-semibold leading-none tabular-nums text-text-primary">
                {value}
            </span>
            <span className="text-[13px] text-text-secondary">
                {label}
                {note && <span className="font-medium text-[color:var(--tint-warning-ink-deep)]">, {note}</span>}
            </span>
        </span>
    )
}

/** The dashboard's yard board for one fleet type at a time: the type switch, one line of totals, the
 *  board, and the panel for the chosen truck. `onOpenRecord` gets the record page to show. */
export default function DashboardYard({
    assetIssueDetails,
    countsRef,
    fullAssetsRef,
    historyLoaded,
    historyRecordsRef,
    inScope,
    isAggregate,
    onAssetVerified,
    onOpenPlant,
    onOpenRecord,
    operators,
    plants,
    slimRefs,
    stats
}) {
    const [fleetKey, setFleetKey] = useState('mixers')
    const modalsRef = useRef(null)
    const activeKey = isAggregate && fleetKey === 'mixers' ? 'tractors' : fleetKey
    const fleet = YARD_FLEETS[activeKey]
    const { config, idField } = SOURCES[activeKey]
    const fullItems = fullAssetsRef.current[activeKey] || NO_ITEMS

    const tags = useMemo(() => {
        const items = slimRefs[activeKey].current.filter((item) => item.status !== 'Retired' && inScope(item.plantCode))
        const since = YardBoardUtility.statusSinceById(items, historyRecordsRef.current[activeKey] || [], idField)
        const driverById = new Map(operators.map((operator) => [operator.employeeId, operator]))
        const counts = countsRef.current[activeKey] || {}
        return items.map((item) =>
            YardBoardUtility.createTag(fleet, item, {
                comments: counts[item.id]?.comments,
                driver: driverById.get(item.assignedOperator),
                issues: counts[item.id]?.issues,
                since: since.get(item.id)
            })
        )
        // The refs are filled outside React; `stats`, `historyLoaded` and `assetIssueDetails` change
        // whenever they are.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeKey, assetIssueDetails, fleet, historyLoaded, idField, inScope, operators, stats])

    const setFullItems = useCallback(
        (update) => onAssetVerified(activeKey, update(fullAssetsRef.current[activeKey])),
        [activeKey, fullAssetsRef, onAssetVerified]
    )
    const verification = useAssetVerification({
        allItems: fullItems,
        config,
        items: fullItems,
        setAllItems: setFullItems,
        setItems: setFullItems
    })

    const countOf = (status) => tags.filter((tag) => tag.status === status).length
    const drivers = fleet.driverPosition
        ? operators.filter(
              (operator) =>
                  operator.status === 'Active' &&
                  operator.position === fleet.driverPosition &&
                  inScope(operator.plantCode)
          ).length
        : null
    const running = countOf('Active')
    const inUse = tags.filter((tag) => tag.status !== 'Sold').length

    return (
        <section aria-label="Yard Board" className="flex min-w-0 flex-col gap-3">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                <div className="max-w-full max-md:-mx-4 max-md:max-w-[100vw] max-md:overflow-x-auto max-md:px-4 max-md:[scrollbar-width:none] max-md:[&>div]:max-w-none">
                    <Switcher
                        ariaLabel="Fleet Type"
                        onChange={setFleetKey}
                        options={FLEET_ORDER.filter((key) => !(isAggregate && key === 'mixers')).map((key) => ({
                            label: `${YARD_FLEETS[key].label} ${stats[key]?.total ?? 0}`,
                            value: key
                        }))}
                        value={activeKey}
                    />
                </div>
                <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
                    <Total
                        label={`${fleet.running} (${inUse ? Math.round((running / inUse) * 100) : 0}%)`}
                        value={running}
                    />
                    {activeKey === 'pickups' && <Total label="Stationary" value={countOf('Stationary')} />}
                    <Total label="Spare" value={countOf('Spare')} />
                    <Total label="In Shop" value={countOf('In Shop')} />
                    {drivers !== null && (
                        <Total
                            label="Drivers"
                            note={drivers < running ? `${running - drivers} Short` : ''}
                            value={drivers}
                        />
                    )}
                    {fleet.verified && <Total label="Verified" value={`${stats[activeKey]?.verifiedPercent ?? 0}%`} />}
                </div>
            </div>
            <YardFleet
                fleet={fleet}
                issueTextsOf={(id) =>
                    assetIssueDetails
                        .filter((issue) => issue.assetId === id && !issue.resolved)
                        .map((issue) => issue.description)
                }
                items={fullItems}
                modalsRef={modalsRef}
                onOpenPlant={onOpenPlant}
                onOpenRecord={(id) => onOpenRecord({ config, id })}
                onVerify={verification.handleVerify}
                operators={operators}
                plants={plants}
                tags={tags}
            />
            <AssetModals
                ref={modalsRef}
                config={config}
                filteredOperatorsForRecap={NO_ITEMS}
                filteredResult={NO_RESULT}
                operators={operators}
                plants={plants}
                service={config.service}
                verification={verification}
            />
        </section>
    )
}
