import React, { useMemo, useState } from 'react'

import { StatisticsTimeRange } from '../../../components/statistics/StatisticsTimeRange'

const OPTION_CLASS =
    'flex min-h-9 w-full items-center rounded-[4px] border-none px-3 py-2 text-left text-[13px] cursor-pointer text-text-primary transition-colors duration-150 ease-out motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent'
const OPTION_ON = 'bg-bg-tertiary font-medium'
const OPTION_OFF = 'bg-transparent hover:bg-bg-hover'

/** Plant filter for this page only, apart from the list's saved filter. Empty means all plants. */
function PlantFilterMenu({ availablePlants, noPlantsMessage, selectedPlant, setSelectedPlant }) {
    const [open, setOpen] = useState(false)
    const selectedLabel = selectedPlant ? `Plant · ${selectedPlant}` : 'All plants'
    const options = [{ code: '', label: 'All plants' }, ...availablePlants]
    return (
        <div className="relative">
            <button
                type="button"
                onClick={() => setOpen((s) => !s)}
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-label={`${selectedLabel}, filter every chart and table to a single plant`}
                className="btn-secondary"
            >
                <span>{selectedLabel}</span>
                <i className="fas fa-chevron-down text-[12px] text-text-tertiary" aria-hidden="true" />
            </button>
            {open && (
                <div
                    role="listbox"
                    className="absolute left-0 top-full z-raised mt-1 max-h-[320px] min-w-[240px] overflow-y-auto rounded-card border border-border-light bg-bg-primary p-1 shadow-modal"
                >
                    {options.map(({ code, label }) => (
                        <button
                            type="button"
                            key={code}
                            role="option"
                            aria-selected={selectedPlant === code}
                            onClick={() => {
                                setSelectedPlant(code)
                                setOpen(false)
                            }}
                            className={`${OPTION_CLASS} ${selectedPlant === code ? OPTION_ON : OPTION_OFF}`}
                        >
                            {label}
                        </button>
                    ))}
                    {availablePlants.length === 0 && (
                        <div className="px-3 py-2 text-[12px] text-text-secondary">{noPlantsMessage}</div>
                    )}
                </div>
            )}
        </div>
    )
}

/** The plant menu with the rule before it and a way to clear it, for the end of a row of controls. */
export function StatisticsPlantFilter({
    availablePlantCodes,
    noPlantsMessage,
    plantNames,
    selectedPlant,
    setSelectedPlant
}) {
    const availablePlants = useMemo(
        () =>
            availablePlantCodes.map((code) => ({
                code,
                label: plantNames?.get(code) ? `${code} · ${plantNames.get(code)}` : code
            })),
        [availablePlantCodes, plantNames]
    )

    return (
        <>
            <span className="mx-1 hidden h-5 w-px bg-border-light md:inline-block" aria-hidden="true" />
            <PlantFilterMenu
                availablePlants={availablePlants}
                noPlantsMessage={noPlantsMessage}
                selectedPlant={selectedPlant}
                setSelectedPlant={setSelectedPlant}
            />
            {selectedPlant && (
                <button
                    type="button"
                    onClick={() => setSelectedPlant('')}
                    className="h-9 cursor-pointer rounded-[4px] border-none bg-transparent px-2 text-[13px] text-text-secondary underline-offset-2 transition-colors duration-150 ease-out hover:text-text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary motion-reduce:transition-none"
                >
                    Clear plant
                </button>
            )}
        </>
    )
}

/** Plant and date controls for the whole page, on asset and people statistics alike. For assets the
 *  date range keeps those whose last activity (`updatedAt`, `updatedLast` or `createdAt`) falls
 *  inside it. */
export function StatisticsControls({
    availablePlantCodes,
    noPlantsMessage,
    plantNames,
    selectedPlant,
    setSelectedPlant,
    ...periodProps
}) {
    return (
        <div className="flex flex-wrap items-center gap-2">
            <StatisticsTimeRange {...periodProps} />
            <StatisticsPlantFilter
                availablePlantCodes={availablePlantCodes}
                noPlantsMessage={noPlantsMessage}
                plantNames={plantNames}
                selectedPlant={selectedPlant}
                setSelectedPlant={setSelectedPlant}
            />
        </div>
    )
}
