import React from 'react'

/** Save and Delete on every record. They share the width of the phone's bottom bar, and a person
 *  allowed neither sees that the record is view-only. Neither right is assumed: the record passes
 *  both, and `disabled` when more than saving holds the buttons back. */
export default function RecordFooterActions({ canDelete, canSave, isSaving, disabled = isSaving, onDelete, onSave }) {
    if (!canSave && !canDelete) {
        return (
            <div className="flex items-center gap-2 text-[12px] font-medium text-text-secondary">
                <i className="fas fa-lock" aria-hidden="true"></i>
                <span>View-Only Mode</span>
            </div>
        )
    }
    return (
        <>
            {canSave && (
                <button
                    type="button"
                    className="btn-primary flex-1 justify-center"
                    onClick={onSave}
                    disabled={disabled}
                >
                    <i className="fas fa-save" aria-hidden="true"></i>
                    <span>{isSaving ? 'Saving...' : 'Save'}</span>
                </button>
            )}
            {canDelete && (
                <button
                    type="button"
                    className="btn-danger flex-1 justify-center"
                    onClick={onDelete}
                    disabled={disabled}
                >
                    <i className="fas fa-trash-alt" aria-hidden="true"></i>
                    <span>Delete</span>
                </button>
            )}
        </>
    )
}
