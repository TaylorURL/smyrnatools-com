import React from 'react'

const saveButtonClasses = 'global-button-primary flex-1 justify-center'
const deleteButtonClasses = 'global-button-danger flex-1 justify-center'

/** Save and Delete buttons. Save needs edit rights; Delete needs IT Access, even without edit rights. */
export default function ManagerDetailFooterActions({
    isReadOnly,
    canEditManager,
    canDeleteManager,
    isSaving,
    onSave,
    onRequestDelete
}) {
    const showSave = !isReadOnly && canEditManager
    if (!showSave && !canDeleteManager) {
        return (
            <div className="flex items-center gap-1.5 text-text-secondary text-[12px] font-medium">
                <i className="fas fa-lock text-[11px]"></i>
                <span>View-Only Mode</span>
            </div>
        )
    }
    return (
        <>
            {showSave && (
                <button type="button" className={saveButtonClasses} onClick={onSave} disabled={isSaving}>
                    <i className="fas fa-save"></i>
                    <span>{isSaving ? 'Saving...' : 'Save'}</span>
                </button>
            )}
            {canDeleteManager && (
                <button type="button" className={deleteButtonClasses} onClick={onRequestDelete} disabled={isSaving}>
                    <i className="fas fa-trash-alt"></i>
                    <span>Delete</span>
                </button>
            )}
        </>
    )
}
