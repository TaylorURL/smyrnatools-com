import React from 'react'

const buttonClasses = 'global-button-secondary'

/** Header buttons: Issues / Comments / History. Always visible to anyone with access. */
export function MixerDetailHeaderActions({ onOpenComments, onOpenHistory, onOpenIssues }) {
    return (
        <>
            <button type="button" className={buttonClasses} onClick={onOpenIssues}>
                <i className="fas fa-tools"></i>
                <span>Issues</span>
            </button>
            <button type="button" className={buttonClasses} onClick={onOpenComments}>
                <i className="fas fa-comments"></i>
                <span>Comments</span>
            </button>
            <button type="button" className={buttonClasses} onClick={onOpenHistory}>
                <i className="fas fa-history"></i>
                <span>History</span>
            </button>
        </>
    )
}
