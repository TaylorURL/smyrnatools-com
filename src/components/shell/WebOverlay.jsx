import React from 'react'
import ReactDOM from 'react-dom'

/** The host name of `url`, or the whole string when it doesn't parse. */
function hostOf(url) {
    try {
        return new URL(url).hostname || url
    } catch {
        return url
    }
}

/** Shows an outside page full screen in a sandboxed iframe, with a top bar holding close, the
 *  site name and the address. */
function WebOverlay({ url, onClose }) {
    if (typeof document === 'undefined' || !document.body) return null
    return ReactDOM.createPortal(
        <div
            role="dialog"
            aria-modal="true"
            aria-label="External content"
            className="fixed inset-0 z-system flex flex-col bg-bg-primary animate-fade-in motion-reduce:animate-none"
        >
            <div className="flex shrink-0 items-center gap-3 border-b border-border-light bg-bg-primary px-4 py-2 md:px-6">
                <button
                    type="button"
                    aria-label="Close external content"
                    className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[4px] border-none bg-transparent text-text-secondary transition-colors duration-150 hover:bg-bg-hover hover:text-text-primary active:bg-bg-tertiary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary motion-reduce:transition-none"
                    onClick={onClose}
                >
                    <i className="fas fa-times text-[14px]" aria-hidden="true" />
                </button>
                <div className="min-w-0 flex-1">
                    <div className="truncate font-heading text-[15px] font-semibold text-text-primary">
                        {hostOf(url)}
                    </div>
                    <div className="truncate text-[12px] text-text-secondary">{url}</div>
                </div>
            </div>
            <iframe
                src={url}
                title="External Content"
                className="flex-1 border-none"
                sandbox="allow-scripts allow-popups allow-forms"
            />
        </div>,
        document.body
    )
}
export default WebOverlay
