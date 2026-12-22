import React, { useId } from 'react'

import { DIALOG_CLOSE_BUTTON, DIALOG_CLOSE_ICON } from '../dialogs/Dialog'

/** Laid out like a `Dialog` but sits in the page as a card, like the comments panel beside a list.
 *  No portal, backdrop or focus trap. */
export default function DockedPanel({ children, eyebrow, footer, onClose, title, toolbar }) {
    const titleId = useId()
    return (
        <section
            aria-labelledby={titleId}
            className="flex h-full w-full flex-col overflow-hidden rounded-card border border-border-light bg-bg-primary"
        >
            <header className="flex shrink-0 items-start gap-4 px-6 py-4">
                <div className="min-w-0 flex-1">
                    <div className="mb-1 truncate text-[12px] text-text-secondary">{eyebrow}</div>
                    <h2 id={titleId} className="m-0 truncate font-heading text-[15px] font-semibold text-text-primary">
                        {title}
                    </h2>
                </div>
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close"
                    className={`-mr-3 -mt-1 ${DIALOG_CLOSE_BUTTON}`}
                >
                    <i className={DIALOG_CLOSE_ICON} aria-hidden="true" />
                </button>
            </header>
            <div className="shrink-0 border-b border-border-light px-6 pb-4">{toolbar}</div>
            <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
            {footer && (
                <footer className="shrink-0 border-t border-border-light bg-bg-secondary px-6 py-3">{footer}</footer>
            )}
        </section>
    )
}
