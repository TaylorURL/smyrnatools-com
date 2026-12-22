import React from 'react'

import { DIALOG_INPUT, DialogField } from '../dialogs/Dialog'
import PlantDropdownModal from './PlantDropdownModal'

/** The plant field in every add form: a label and a button that opens `PlantDropdownModal`.
 *  Pass it the state from `usePlantPicker`. */
function PlantPickerField({
    closePicker,
    htmlFor = 'assignedPlant',
    isPlantModalOpen,
    label = 'Assigned Plant*',
    openPicker,
    plantDisplayText,
    plants,
    selectPlant
}) {
    const accessibleLabel = `Select ${label.replace('*', '').trim().toLowerCase()}`
    return (
        <>
            <DialogField label={label} htmlFor={htmlFor}>
                <button
                    type="button"
                    id={htmlFor}
                    onClick={openPicker}
                    aria-label={`${accessibleLabel}: ${plantDisplayText}`}
                    aria-haspopup="dialog"
                    aria-expanded={!!isPlantModalOpen}
                    className={`${DIALOG_INPUT} flex cursor-pointer items-center justify-between gap-2 text-left max-md:text-base motion-reduce:transition-none`}
                >
                    <span className="truncate" title={plantDisplayText}>
                        {plantDisplayText}
                    </span>
                    <i className="fas fa-chevron-down shrink-0 text-[12px] text-text-tertiary" aria-hidden="true" />
                </button>
            </DialogField>
            {isPlantModalOpen && (
                <PlantDropdownModal
                    isOpen={isPlantModalOpen}
                    onClose={closePicker}
                    onSelect={selectPlant}
                    plants={plants}
                />
            )}
        </>
    )
}

export default PlantPickerField
