/* eslint-disable react/forbid-dom-props */
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import Badge from '../../../components/badges/Badge'
import StatusHistoryBar from '../../../components/histories/StatusHistoryBar'
import StarRating from '../../../components/ratings/StarRating'
import {
    MIXER_CHIP_OVERDUE_DAYS,
    MIXER_CLEANLINESS_MIN_FOR_ACTIVE
} from '../../../constants/mixers/MixerDetailConstants'
import { formatCentralDate } from '../../../utils/plans/PlanUtility'
import AssetStatsUtility from '../../../utils/statistics/AssetStatisticsUtility'

const EDGE = 8
const WIDTH = 320

function Fact({ children, label }) {
    return (
        <div className="flex min-h-7 items-center justify-between gap-3 text-[13px]">
            <dt className="shrink-0 text-text-secondary">{label}</dt>
            <dd className="m-0 flex min-w-0 items-center gap-2 text-right text-text-primary">{children}</dd>
        </div>
    )
}

function ServiceDate({ date, overdueDays }) {
    if (!date) return 'Unknown'
    return (
        <>
            {AssetStatsUtility.isServiceOverdue(date, overdueDays) && (
                <span className="font-medium text-status-danger">Overdue</span>
            )}
            <span className="tabular-nums">{formatCentralDate(date)}</span>
        </>
    )
}

function MenuAction({ children, count, icon, onClick }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className="flex h-9 w-full cursor-pointer items-center gap-3 rounded-[4px] border-none bg-transparent px-3 text-left text-[13px] text-text-primary transition-colors duration-150 hover:bg-bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
        >
            <i className={`fas ${icon} w-4 text-center text-[12px] text-text-secondary`} aria-hidden="true" />
            <span className="flex-1">{children}</span>{' '}
            {count > 0 && <span className="font-medium tabular-nums text-text-secondary">{count}</span>}
        </button>
    )
}

/** What a mixer's row has no room for: its VIN, service dates, rating and time in each status, its
 *  driver's notes, and the actions used less often. */
export default function MixerRowMenu({
    item,
    onHistory,
    onOperatorComment,
    onOperatorHistory,
    onSendMessage,
    operator,
    trainees
}) {
    const [place, setPlace] = useState(null)
    const [copied, setCopied] = useState('')
    const buttonRef = useRef(null)
    const panelRef = useRef(null)
    const isOpen = place !== null
    const vin = item.vinNumber || item.vin
    const rating = item.cleanlinessRating || 0

    const close = useCallback(() => {
        setPlace(null)
        setCopied('')
    }, [])

    const toggle = (event) => {
        event.stopPropagation()
        if (isOpen) {
            close()
            return
        }
        const { bottom, right, top } = buttonRef.current.getBoundingClientRect()
        setPlace({ bottom, left: Math.max(EDGE, right - WIDTH), top })
    }

    // Under the button, or above it when there is more room there.
    useLayoutEffect(() => {
        if (!place || place.y !== undefined) return
        const height = panelRef.current.offsetHeight
        const below = place.bottom + 4
        const fits = below + height + EDGE <= window.innerHeight
        setPlace({ ...place, y: fits ? below : Math.max(EDGE, place.top - height - 4) })
        panelRef.current.focus({ preventScroll: true })
    }, [place])

    useEffect(() => {
        if (!isOpen) return undefined
        const onPointerDown = (event) => {
            if (!panelRef.current?.contains(event.target) && !buttonRef.current?.contains(event.target)) close()
        }
        const onKeyDown = (event) => {
            if (event.key !== 'Escape') return
            event.stopPropagation()
            close()
            buttonRef.current?.focus()
        }
        const onScroll = (event) => {
            if (!panelRef.current?.contains(event.target)) close()
        }
        document.addEventListener('pointerdown', onPointerDown, true)
        document.addEventListener('keydown', onKeyDown, true)
        document.addEventListener('scroll', onScroll, true)
        window.addEventListener('resize', close)
        return () => {
            document.removeEventListener('pointerdown', onPointerDown, true)
            document.removeEventListener('keydown', onKeyDown, true)
            document.removeEventListener('scroll', onScroll, true)
            window.removeEventListener('resize', close)
        }
    }, [close, isOpen])

    const run = (action) => () => {
        close()
        action()
    }
    const copy = (name, text) => () => {
        navigator.clipboard.writeText(text)
        setCopied(name)
    }
    const copyLabel = (name) => (copied === name ? `${name} Copied` : `Copy ${name}`)
    const copyIcon = (name) => (copied === name ? 'fa-check' : 'fa-copy')

    return (
        <>
            <button
                ref={buttonRef}
                type="button"
                onClick={toggle}
                aria-expanded={isOpen}
                aria-label={`More for ${item.truckNumber || 'Unknown'}`}
                title="More"
                className="relative inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[4px] border-none bg-transparent text-[13px] text-text-secondary transition-colors duration-150 hover:bg-bg-tertiary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
            >
                <i className="fas fa-ellipsis" aria-hidden="true" />
            </button>
            {isOpen &&
                createPortal(
                    // Clicks inside would otherwise reach the row, which opens the record.
                    <div
                        ref={panelRef}
                        role="dialog"
                        aria-label={`Mixer ${item.truckNumber || 'Unknown'}`}
                        tabIndex={-1}
                        onClick={(event) => event.stopPropagation()}
                        style={{ left: place.left, top: place.y ?? 0, width: WIDTH }}
                        className="fixed z-modal max-h-[calc(100dvh-16px)] max-w-[calc(100vw-16px)] overflow-y-auto rounded-card border border-border-light bg-bg-primary shadow-modal outline-none"
                    >
                        <dl className="m-0 border-b border-border-light px-4 py-2">
                            <Fact label="VIN">
                                <span className="truncate font-mono">{vin || 'Not Recorded'}</span>
                            </Fact>
                            <Fact label="Cleanliness">
                                {rating > 0 &&
                                    rating < MIXER_CLEANLINESS_MIN_FOR_ACTIVE &&
                                    item.status !== 'Retired' && (
                                        <span className="font-medium text-status-danger">Dirty</span>
                                    )}
                                <StarRating value={rating} tone="warning" size="sm" />
                            </Fact>
                            <Fact label="Last Service">
                                <ServiceDate date={item.lastServiceDate} />
                            </Fact>
                            <Fact label="Last Chip">
                                <ServiceDate date={item.lastChipDate} overdueDays={MIXER_CHIP_OVERDUE_DAYS} />
                            </Fact>
                            {trainees.length > 0 && (
                                <Fact label="Trainees">
                                    <span className="flex flex-wrap justify-end gap-1 py-1">
                                        {trainees.map((trainee) => (
                                            <Badge key={trainee.employeeId} tone="warning" icon="user-graduate">
                                                {trainee.name}
                                            </Badge>
                                        ))}
                                    </span>
                                </Fact>
                            )}
                            <Fact label="Status History">
                                <span className="block w-36">
                                    <StatusHistoryBar
                                        itemId={item.id}
                                        itemType="mixer"
                                        currentStatus={item.status}
                                        createdAt={item.createdAt}
                                    />
                                </span>
                            </Fact>
                        </dl>
                        <div className="p-1">
                            <MenuAction icon="fa-clock-rotate-left" onClick={run(() => onHistory(item))}>
                                Mixer History
                            </MenuAction>
                            <MenuAction
                                icon="fa-paper-plane"
                                onClick={run(() => onSendMessage(item, item.truckNumber || 'Unknown'))}
                            >
                                Send as Message
                            </MenuAction>
                            {operator && (
                                <>
                                    <MenuAction
                                        count={operator.commentsCount}
                                        icon="fa-comment"
                                        onClick={run(() => onOperatorComment(operator))}
                                    >
                                        Driver Comments
                                    </MenuAction>
                                    <MenuAction icon="fa-user-clock" onClick={run(() => onOperatorHistory(operator))}>
                                        Driver History
                                    </MenuAction>
                                </>
                            )}
                        </div>
                        <div className="border-t border-border-light p-1" aria-live="polite">
                            {item.truckNumber && (
                                <MenuAction
                                    icon={copyIcon('Truck Number')}
                                    onClick={copy('Truck Number', item.truckNumber)}
                                >
                                    {copyLabel('Truck Number')}
                                </MenuAction>
                            )}
                            {operator?.name && (
                                <MenuAction icon={copyIcon('Driver Name')} onClick={copy('Driver Name', operator.name)}>
                                    {copyLabel('Driver Name')}
                                </MenuAction>
                            )}
                            {vin && (
                                <MenuAction icon={copyIcon('VIN')} onClick={copy('VIN', vin)}>
                                    {copyLabel('VIN')}
                                </MenuAction>
                            )}
                        </div>
                    </div>,
                    document.body
                )}
        </>
    )
}
