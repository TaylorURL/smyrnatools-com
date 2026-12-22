import React from 'react'

import { detailFieldButtonCls } from '../../constants/sections/DetailFormConstants'
import DetailViewSection from '../sections/DetailViewSection'

/** The plant picker, then the operator or tractor picker (`noun`). Unassign shows while one is on,
 *  Undo right after it is taken off. `children` go under the second picker. */
export default function AssetAssignmentCard({
    assigneeText,
    canEdit,
    canUndo,
    children,
    isAssigned,
    isPickerDisabled = !canEdit,
    noun,
    onOpenPicker,
    onOpenPlantModal,
    onUnassign,
    onUndo,
    plantDisplayText
}) {
    return (
        <DetailViewSection.Card title="Assignment">
            <div className="form-group col-span-full">
                <label id="record-plant-label">Assigned Plant</label>
                <button
                    type="button"
                    id="record-plant"
                    aria-labelledby="record-plant-label record-plant"
                    className={detailFieldButtonCls(!canEdit)}
                    onClick={() => onOpenPlantModal()}
                    disabled={!canEdit}
                >
                    <span className="block truncate">{plantDisplayText}</span>
                </button>
            </div>
            <div className="form-group">
                <label id="record-assignee-label">Assigned {noun}</label>
                <div className="operator-select-container">
                    <button
                        type="button"
                        id="record-assignee"
                        aria-labelledby="record-assignee-label record-assignee"
                        className={`${detailFieldButtonCls(isPickerDisabled)} min-w-0`}
                        onClick={onOpenPicker}
                        disabled={isPickerDisabled}
                    >
                        <span className="block break-words">{assigneeText}</span>
                    </button>
                    {canEdit && isAssigned && (
                        <button type="button" className="btn-danger" onClick={onUnassign}>
                            Unassign {noun}
                        </button>
                    )}
                    {canEdit && !isAssigned && canUndo && (
                        <button
                            type="button"
                            className="btn-secondary border-[color:var(--notice-success-border)] text-[color:var(--notice-success)]"
                            aria-label="Undo Unassign"
                            onClick={onUndo}
                        >
                            Undo
                        </button>
                    )}
                </div>
                {children}
            </div>
        </DetailViewSection.Card>
    )
}
