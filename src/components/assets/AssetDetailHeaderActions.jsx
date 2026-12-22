import React from 'react'

/** Issues, Comments and History, in the header of every fleet record. */
export default function AssetDetailHeaderActions({ onOpenComments, onOpenHistory, onOpenIssues }) {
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
