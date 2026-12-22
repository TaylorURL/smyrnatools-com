import React, { Children, useEffect, useId, useRef } from 'react'
import ReactDOM from 'react-dom'

/** Panel widths. A dialog is sized for what it holds — a confirmation is
 *  narrow, a list or a two-column form is wide. On a phone every dialog is a full-width sheet. */
const SIZES = {
    lg: 'md:max-w-[720px]',
    md: 'md:max-w-[560px]',
    sm: 'md:max-w-[420px]',
    xl: 'md:max-w-[960px]'
}

/** Pixels hidden at the bottom of the window before it counts as a keyboard, not a browser bar. */
const KEYBOARD_MIN_HEIGHT = 120

/** Open dialogs, oldest first. Only the last one answers Escape and Tab, so
 *  a picker or a confirmation opened over another dialog closes on its own. */
const openStack = []

const FOCUSABLE =
    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** The header's close button and icon, shared with popovers that draw their own panel. */
export const DIALOG_CLOSE_BUTTON =
    'flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[4px] border-none bg-transparent text-text-secondary transition-colors duration-150 hover:bg-bg-hover hover:text-text-primary active:bg-bg-tertiary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary motion-reduce:transition-none'
export const DIALOG_CLOSE_ICON = 'fas fa-times text-[14px]'

/** The dialog shell every popup uses: header, fixed `toolbar`, scrolling body, `footer`. Escape
 *  and the scrim close only the top dialog, and focus returns to the opener on close. */
export default function Dialog({
    bodyClassName = 'px-6 py-5',
    bodyRef,
    children,
    description,
    eyebrow,
    footer,
    headerActions,
    onClose,
    open = true,
    size = 'md',
    tall = false,
    title,
    toolbar,
    zClassName = 'z-modal'
}) {
    const panelRef = useRef(null)
    const onCloseRef = useRef(onClose)
    const openerRef = useRef(null)
    const wasOpenRef = useRef(false)
    const titleId = useId()
    const descriptionId = useId()

    // The opener is read during render, before any field inside the dialog
    // can focus itself with `autoFocus` and hide what had focus before.
    if (open && !wasOpenRef.current && typeof document !== 'undefined') {
        openerRef.current = document.activeElement
    }
    wasOpenRef.current = open

    useEffect(() => {
        onCloseRef.current = onClose
    })

    useEffect(() => {
        if (!open) return undefined
        const entry = {}
        openStack.push(entry)
        const opener = openerRef.current
        const panel = panelRef.current
        if (!panel?.contains(document.activeElement)) {
            const first = panel?.querySelector('[data-autofocus], [autofocus]')
            ;(first || panel)?.focus({ preventScroll: true })
        }
        const { overflow } = document.body.style
        document.body.style.overflow = 'hidden'

        const handleKey = (event) => {
            if (openStack[openStack.length - 1] !== entry) return
            if (event.key === 'Escape') {
                event.stopPropagation()
                onCloseRef.current?.()
                return
            }
            if (event.key !== 'Tab' || !panelRef.current) return
            const items = [...panelRef.current.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null)
            if (items.length === 0) return
            const firstItem = items[0]
            const lastItem = items[items.length - 1]
            if (event.shiftKey && document.activeElement === firstItem) {
                event.preventDefault()
                lastItem.focus()
            } else if (!event.shiftKey && document.activeElement === lastItem) {
                event.preventDefault()
                firstItem.focus()
            }
        }
        document.addEventListener('keydown', handleKey)
        return () => {
            document.removeEventListener('keydown', handleKey)
            const index = openStack.indexOf(entry)
            if (index !== -1) openStack.splice(index, 1)
            if (openStack.length === 0) document.body.style.overflow = overflow
            if (opener && opener.isConnected && typeof opener.focus === 'function') {
                opener.focus({ preventScroll: true })
            }
        }
    }, [open])

    // A phone's keyboard covers the page without resizing it, so the sheet is lifted by the part it hides.
    useEffect(() => {
        const viewport = window.visualViewport
        if (!open || !viewport) return undefined
        const clearKeyboard = () => {
            const panel = panelRef.current
            if (!panel) return
            const scrim = panel.parentElement
            const hidden = Math.round(scrim.clientHeight - viewport.height * viewport.scale)
            const keyboardOpen = hidden > KEYBOARD_MIN_HEIGHT
            scrim.style.paddingBottom = keyboardOpen ? `${hidden}px` : ''
            const field = document.activeElement
            if (keyboardOpen && field !== panel && panel.contains(field)) field.scrollIntoView({ block: 'center' })
        }
        clearKeyboard()
        viewport.addEventListener('resize', clearKeyboard)
        return () => viewport.removeEventListener('resize', clearKeyboard)
    }, [open])

    if (!open || typeof document === 'undefined' || !document.body) return null
    const hasBody = Children.toArray(children).length > 0

    return ReactDOM.createPortal(
        <div
            className={`fixed inset-0 ${zClassName} flex items-end justify-center bg-[color:var(--scrim)] md:items-center md:p-6`}
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onCloseRef.current?.()
            }}
        >
            {/* Focusable only so Tab starts inside. `focus-visible:outline-none` beats the base
                `div:focus-visible` ring, so the whole dialog never gets outlined. */}
            <div
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby={title ? titleId : undefined}
                aria-describedby={description ? descriptionId : undefined}
                tabIndex={-1}
                className={`flex w-full ${SIZES[size] || SIZES.md} ${
                    tall ? 'h-[92%] md:h-[min(100%,88vh,880px)]' : 'max-h-[92%] md:max-h-[min(100%,88vh,880px)]'
                } flex-col overflow-hidden rounded-t-modal border-t border-border-light bg-bg-primary pb-[env(safe-area-inset-bottom,0px)] shadow-modal outline-none focus-visible:outline-none animate-dialog-in motion-reduce:animate-none md:rounded-modal md:border md:pb-0`}
            >
                <header className="flex shrink-0 items-start gap-4 px-6 pb-4 pt-5">
                    <div className="min-w-0 flex-1">
                        {eyebrow && <div className="mb-1 truncate text-[12px] text-text-secondary">{eyebrow}</div>}
                        {title && (
                            <h2
                                id={titleId}
                                className="m-0 truncate font-heading text-[20px] font-semibold leading-tight tracking-tight text-text-primary"
                            >
                                {title}
                            </h2>
                        )}
                        {description && (
                            <p id={descriptionId} className="m-0 mt-1 text-[13px] text-text-secondary">
                                {description}
                            </p>
                        )}
                    </div>
                    {headerActions && <div className="flex shrink-0 items-center gap-2">{headerActions}</div>}
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close"
                        className={`-mr-3 -mt-1 ${DIALOG_CLOSE_BUTTON}`}
                    >
                        <i className={DIALOG_CLOSE_ICON} aria-hidden="true" />
                    </button>
                </header>
                {toolbar && <div className="shrink-0 border-b border-border-light px-6 pb-4">{toolbar}</div>}
                {!toolbar && hasBody && <div className="shrink-0 border-b border-border-light" />}
                {hasBody && (
                    <div ref={bodyRef} className={`min-h-0 flex-1 overflow-y-auto overscroll-contain ${bodyClassName}`}>
                        {children}
                    </div>
                )}
                {footer && (
                    <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-border-light bg-bg-secondary px-6 py-3">
                        {footer}
                    </footer>
                )}
            </div>
        </div>,
        document.body
    )
}

/** A label above a control, the way every dialog form lays out a field. */
export function DialogField({ children, hint, htmlFor, label }) {
    return (
        <div className="flex flex-col gap-1.5">
            {label && (
                <label htmlFor={htmlFor} className="text-[12px] font-medium text-text-secondary">
                    {label}
                </label>
            )}
            {children}
            {hint && <p className="m-0 text-[12px] text-text-tertiary">{hint}</p>}
        </div>
    )
}

/** Field classes for inputs in a dialog; the accent border and ring are the focus mark. Keep
 *  them in step with `.add-view-form` in index.css, which draws the add forms' fields. */
export const DIALOG_INPUT =
    'w-full h-9 rounded-[4px] border border-border-medium bg-bg-primary px-3 text-[13px] text-text-primary placeholder:text-text-tertiary outline-none transition-colors duration-150 focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30 disabled:cursor-not-allowed disabled:bg-bg-tertiary disabled:text-text-tertiary'
export const DIALOG_TEXTAREA =
    'w-full min-h-[96px] rounded-[4px] border border-border-medium bg-bg-primary px-3 py-2 text-[13px] leading-relaxed text-text-primary placeholder:text-text-tertiary outline-none transition-colors duration-150 focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30 resize-y disabled:cursor-not-allowed disabled:bg-bg-tertiary disabled:text-text-tertiary'
