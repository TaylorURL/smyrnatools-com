import React from 'react'

import EmptyState from '../../layout/EmptyState'

export default function DetailViewNotFound({ className, notFoundDescription, notFoundMessage, onBack, onClose }) {
    return (
        <div
            className={`${className} fixed bottom-[var(--bottombar-height,0px)] right-0 left-[var(--rail-width,0px)] top-[var(--topbar-height,0px)] z-shell flex flex-col items-center justify-center bg-bg-secondary`}
        >
            <EmptyState
                icon="fa-search"
                title={notFoundMessage}
                action={
                    <button type="button" onClick={onClose || onBack} className="btn-primary">
                        <i className="fas fa-arrow-left text-[12px]" aria-hidden="true"></i> Go Back
                    </button>
                }
            >
                {notFoundDescription}
            </EmptyState>
        </div>
    )
}
