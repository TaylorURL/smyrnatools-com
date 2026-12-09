import React from 'react'

const saveButtonClasses = 'global-button-primary flex-1 justify-center'

const deleteButtonClasses = 'global-button-danger flex-1 justify-center'

/** Footer buttons: Save (always when editable) and Delete (permission-gated). */
export function MixerDetailFooterActions({ canDeleteMixer, isSaving, onDelete, onSave }) {
    return (
        <>
            <button type="button" className={saveButtonClasses} onClick={onSave} disabled={isSaving}>
                <i className="fas fa-save"></i>
                <span>{isSaving ? 'Saving...' : 'Save'}</span>
            </button>
            {canDeleteMixer && (
                <button type="button" className={deleteButtonClasses} onClick={onDelete} disabled={isSaving}>
                    <i className="fas fa-trash-alt"></i>
                    <span>Delete</span>
                </button>
            )}
        </>
    )
}
