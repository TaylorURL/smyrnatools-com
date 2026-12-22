import React from 'react'

/** Issues, Comments and History, in the header of every fleet record. */
export function AssetDetailHeaderActions({ onOpenComments, onOpenHistory, onOpenIssues }) {
    return (
        <>
            <button type="button" className="btn-secondary" onClick={onOpenIssues}>
                <i className="fas fa-tools" aria-hidden="true"></i>
                <span>Issues</span>
            </button>
            <button type="button" className="btn-secondary" onClick={onOpenComments}>
                <i className="fas fa-comments" aria-hidden="true"></i>
                <span>Comments</span>
            </button>
            <button type="button" className="btn-secondary" onClick={onOpenHistory}>
                <i className="fas fa-history" aria-hidden="true"></i>
                <span>History</span>
            </button>
        </>
    )
}

/** Save, and Delete for those allowed. They share the width of the phone's bottom bar. */
export function AssetDetailFooterActions({ canDelete, isSaving, onDelete, onSave }) {
    return (
        <>
            <button type="button" className="btn-primary flex-1 justify-center" onClick={onSave} disabled={isSaving}>
                <i className="fas fa-save" aria-hidden="true"></i>
                <span>{isSaving ? 'Saving...' : 'Save'}</span>
            </button>
            {canDelete && (
                <button
                    type="button"
                    className="btn-danger flex-1 justify-center"
                    onClick={onDelete}
                    disabled={isSaving}
                >
                    <i className="fas fa-trash-alt" aria-hidden="true"></i>
                    <span>Delete</span>
                </button>
            )}
        </>
    )
}
