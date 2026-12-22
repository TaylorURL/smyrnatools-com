import React from 'react'

/** Save and Delete buttons. Save needs edit rights; Delete needs IT Access, even without edit rights.
 *  With neither, it draws nothing: ManagerReadOnlyBanner already says the record is view-only. */
export default function ManagerDetailFooterActions({
    isReadOnly,
    canEditManager,
    canDeleteManager,
    isSaving,
    onSave,
    onRequestDelete
}) {
    const showSave = !isReadOnly && canEditManager
    return (
        <>
            {showSave && (
                <button
                    type="button"
                    className="btn-primary flex-1 justify-center"
                    onClick={onSave}
                    disabled={isSaving}
                >
                    <i className="fas fa-save" aria-hidden="true"></i>
                    <span>{isSaving ? 'Saving...' : 'Save'}</span>
                </button>
            )}
            {canDeleteManager && (
                <button
                    type="button"
                    className="btn-danger flex-1 justify-center"
                    onClick={onRequestDelete}
                    disabled={isSaving}
                >
                    <i className="fas fa-trash-alt" aria-hidden="true"></i>
                    <span>Delete</span>
                </button>
            )}
        </>
    )
}
