import React from 'react'

import DetailViewSection from '../../../components/sections/DetailViewSection'
import {
    DETAIL_UNASSIGN_BUTTON_CLS,
    DETAIL_UNDO_BUTTON_CLS,
    detailFieldButtonCls
} from '../../../constants/sections/DetailFormConstants'

/** The trailer's plant and tractor. Unassign shows when a tractor is on; Undo shows right after
 *  one is taken off. */
export default function TrailerAssignmentCard({
    canEditTrailer,
    plantDisplayText,
    onOpenPlantModal,
    assignedTractor,
    tractorDisplayText,
    onOpenTractorModal,
    onUnassignTractor,
    lastUnassignedTractorId,
    onUndoUnassign
}) {
    return (
        <DetailViewSection.Card title="Assignment" icon="fas fa-link">
            <div className="form-group">
                <label>Assigned Plant</label>
                <button
                    type="button"
                    className={detailFieldButtonCls(!canEditTrailer)}
                    onClick={() => canEditTrailer && onOpenPlantModal()}
                    disabled={!canEditTrailer}
                >
                    <span className="block truncate">{plantDisplayText}</span>
                </button>
            </div>
            <div className="form-group">
                <label>Assigned Tractor</label>
                <div className="operator-select-container">
                    <button
                        type="button"
                        className={detailFieldButtonCls(!canEditTrailer)}
                        onClick={onOpenTractorModal}
                        disabled={!canEditTrailer}
                    >
                        <span className="block truncate">{tractorDisplayText}</span>
                    </button>
                    {canEditTrailer &&
                        (assignedTractor ? (
                            <button
                                type="button"
                                className={DETAIL_UNASSIGN_BUTTON_CLS}
                                aria-label="Unassign Tractor"
                                onClick={onUnassignTractor}
                            >
                                Unassign Tractor
                            </button>
                        ) : (
                            lastUnassignedTractorId && (
                                <button
                                    type="button"
                                    className={DETAIL_UNDO_BUTTON_CLS}
                                    aria-label="Undo Unassign"
                                    onClick={onUndoUnassign}
                                >
                                    Undo
                                </button>
                            )
                        ))}
                </div>
            </div>
        </DetailViewSection.Card>
    )
}
