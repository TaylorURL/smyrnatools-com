import React from 'react'
import ReactDOM from 'react-dom'

/**
 * Fixed bottom-right toast notifying the user that a newer version is available.
 */
function VersionUpdateBanner({ onDismiss }) {
    if (typeof document === 'undefined' || !document.body) return null
    return ReactDOM.createPortal(
        <div
            role="status"
            aria-live="polite"
            className="fixed bottom-4 right-4 z-app-state w-80 max-w-[calc(100vw-32px)] rounded-card border border-border-light bg-bg-primary p-4 shadow-modal animate-fade-slide-in motion-reduce:animate-none"
        >
            <div className="flex items-center gap-2">
                <i className="fas fa-rotate text-[14px] text-text-secondary" aria-hidden="true" />
                <span className="font-heading text-[15px] font-semibold text-text-primary">Update Available</span>
            </div>
            <p className="m-0 mt-1 text-[13px] text-text-secondary">
                A newer version of this page is available. Refresh to get the latest updates.
            </p>
            <div className="mt-4 flex items-center justify-end gap-2">
                <button type="button" className="btn-secondary" onClick={onDismiss}>
                    Ignore
                </button>
                <button type="button" className="btn-primary" onClick={() => window.location.reload()}>
                    Refresh
                </button>
            </div>
        </div>,
        document.body
    )
}
export default VersionUpdateBanner
