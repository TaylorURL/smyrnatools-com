import React, { useEffect, useLayoutEffect, useRef } from 'react'

import { getStatusTone } from '../../constants/statuses/StatusPaletteConstants'
import { formatStoredDay } from '../../utils/plans/PlanUtility'
import Badge from '../badges/Badge'
import { DIALOG_CLOSE_BUTTON, DIALOG_CLOSE_ICON } from '../dialogs/Dialog'

function Fact({ children, label }) {
    return (
        <div className="flex items-baseline justify-between gap-4 border-b border-solid border-border-light py-2 text-[13px] last:border-b-0">
            <dt className="shrink-0 text-text-secondary">{label}</dt>
            <dd className="m-0 min-w-0 break-words text-right font-medium text-text-primary">{children}</dd>
        </div>
    )
}

const PANEL_WIDTH = '360px'

const present = (value) => value !== null && value !== undefined && value !== ''

/** The chosen truck, beside the board: what it is, who drives it, what is wrong with it and every
 *  action for it. On a desktop the page narrows to sit beside it, so every tag can still be chosen. On a
 *  phone it sits at the bottom. `item` is the truck's full record, once it has loaded.
 *  `issueTexts` lists its open issues when the page has them. */
export default function YardTruckPanel({
    actions,
    item,
    issueTexts,
    onClose,
    onOpenRecord,
    onVerify,
    plantLabel,
    tag
}) {
    const panelRef = useRef(null)
    useLayoutEffect(() => {
        const { style } = document.documentElement
        style.setProperty('--truck-panel-width', PANEL_WIDTH)
        return () => style.removeProperty('--truck-panel-width')
    }, [])
    useEffect(() => {
        panelRef.current?.focus({ preventScroll: true })
        // The board may have moved the tag when it narrowed.
        document.querySelector(`[data-tag="${tag.id}"]`)?.scrollIntoView({ block: 'nearest' })
    }, [tag.id])
    useEffect(() => {
        const handleKey = (e) => {
            // A dialog opened from here takes Escape for itself.
            if (e.key !== 'Escape' || document.querySelector('[aria-modal="true"]')) return
            onClose()
            document.querySelector(`[data-tag="${tag.id}"]`)?.focus()
        }
        document.addEventListener('keydown', handleKey)
        return () => document.removeEventListener('keydown', handleKey)
    }, [onClose, tag.id])

    const model = [item?.year, item?.make || item?.equipmentMake, item?.model || item?.equipmentModel]
        .filter(Boolean)
        .join(' ')
    return (
        <aside
            ref={panelRef}
            tabIndex={-1}
            aria-label={`Truck ${tag.number}`}
            className="fixed bottom-0 right-0 top-[var(--topbar-height,0px)] z-shell flex w-[360px] animate-fade-in-fast flex-col border-l border-solid border-border-medium bg-bg-primary shadow-modal outline-none motion-reduce:animate-none max-md:bottom-[var(--bottombar-height,0px)] max-md:left-0 max-md:top-auto max-md:max-h-[72%] max-md:w-auto max-md:border-l-0 max-md:border-t"
        >
            <header className="flex shrink-0 items-start gap-3 border-b border-solid border-border-light px-4 py-3">
                <div className="min-w-0 flex-1">
                    <h2 className="m-0 truncate font-mono text-[20px] font-semibold leading-tight text-text-primary">
                        {tag.number}
                    </h2>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[13px] text-text-secondary">
                        <Badge tone={getStatusTone(tag.status === 'In Shop' ? tag.statusLabel : tag.status)}>
                            {tag.statusLabel}
                        </Badge>
                        {tag.days && (
                            <span className="tabular-nums">
                                {tag.days} Day{tag.days === 1 ? '' : 's'}
                            </span>
                        )}
                    </div>
                </div>
                <button type="button" onClick={onClose} aria-label="Close" className={DIALOG_CLOSE_BUTTON}>
                    <i className={DIALOG_CLOSE_ICON} aria-hidden="true" />
                </button>
            </header>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-2">
                <dl className="m-0">
                    <Fact label="Plant">{plantLabel}</Fact>
                    {(tag.hasDriver || tag.driverMissing) && (
                        <Fact label="Driver">{tag.driver || (tag.driverMissing ? 'No Driver' : 'Assigned')}</Fact>
                    )}
                    {onVerify && <Fact label="Verified">{tag.unverified ? 'Not Verified' : 'Yes'}</Fact>}
                    {item?.lastServiceDate && (
                        <Fact label="Last Service">
                            {formatStoredDay(item.lastServiceDate)}
                            {tag.serviceOverdue && (
                                <span className="ml-2 font-medium text-status-warning">Overdue</span>
                            )}
                        </Fact>
                    )}
                    {item?.cleanlinessRating > 0 && <Fact label="Cleanliness">{item.cleanlinessRating} of 5</Fact>}
                    {present(item?.hours) && <Fact label="Hours">{Number(item.hours).toLocaleString()}</Fact>}
                    {present(item?.mileage) && <Fact label="Mileage">{Number(item.mileage).toLocaleString()}</Fact>}
                    {model && <Fact label="Truck">{model}</Fact>}
                    {item?.vin && (
                        <Fact label="VIN">
                            <span className="font-mono text-xs">{item.vin}</span>
                        </Fact>
                    )}
                </dl>
                {issueTexts?.length > 0 && (
                    <section className="mt-3">
                        <h3 className="m-0 text-[13px] font-semibold text-text-primary">
                            Open Issues <span className="tabular-nums">{issueTexts.length}</span>
                        </h3>
                        <ul className="m-0 mt-1 list-none p-0">
                            {issueTexts.map((text, index) => (
                                <li
                                    key={index}
                                    className="border-b border-solid border-border-light py-2 text-[13px] text-text-primary last:border-b-0"
                                >
                                    {text}
                                </li>
                            ))}
                        </ul>
                    </section>
                )}
                {actions.length > 0 && (
                    <div className="flex flex-wrap gap-2 py-3">
                        {actions.map((action) => (
                            <button
                                key={action.label}
                                type="button"
                                onClick={action.onClick}
                                className="btn-secondary max-md:h-11"
                            >
                                <i className={`fas ${action.icon} text-xs`} aria-hidden="true" />
                                {action.label}
                                {action.count > 0 && <span className="font-semibold tabular-nums">{action.count}</span>}
                            </button>
                        ))}
                    </div>
                )}
            </div>
            <footer className="flex shrink-0 gap-2 border-t border-solid border-border-light px-4 py-3">
                <button type="button" onClick={onOpenRecord} className="btn-primary flex-1 justify-center max-md:h-11">
                    Open Record
                </button>
                {onVerify && tag.unverified && (
                    <button
                        type="button"
                        onClick={onVerify}
                        className="btn-secondary flex-1 justify-center max-md:h-11"
                    >
                        Verify
                    </button>
                )}
            </footer>
        </aside>
    )
}
