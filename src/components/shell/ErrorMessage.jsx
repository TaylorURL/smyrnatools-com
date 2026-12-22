import React from 'react'

/**
 * @param {Object} props
 * @param {string} props.message - Error message to display. Renders nothing if falsy.
 * @param {Function} [props.onDismiss] - Optional callback to dismiss the error; shows close button when provided.
 * @param {string} [props.className] - Additional Tailwind classes for the container.
 * @param {string} [props.id] - DOM id, so a field marked invalid can name this message in aria-describedby.
 */
function ErrorMessage({ message, onDismiss, className = '', id }) {
    if (!message) return null
    return (
        <div
            role="alert"
            aria-live="polite"
            id={id}
            className={`flex items-start gap-3 rounded-card border border-status-danger/30 bg-status-danger/10 px-4 py-3 text-sm leading-normal text-status-danger animate-fade-slide-in motion-reduce:animate-none ${className}`}
        >
            <i className="fas fa-exclamation-triangle mt-1 text-status-danger shrink-0" aria-hidden="true" />
            <span className="flex-1 text-text-primary">{message}</span>
            {onDismiss && (
                <button
                    type="button"
                    onClick={onDismiss}
                    aria-label="Dismiss error"
                    className="-my-2 -mr-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] text-text-secondary transition-colors duration-150 hover:bg-status-danger/15 hover:text-status-danger active:bg-status-danger/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary motion-reduce:transition-none"
                >
                    <i className="fas fa-times text-xs" aria-hidden="true" />
                </button>
            )}
        </div>
    )
}

export default ErrorMessage
