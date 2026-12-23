/* eslint-disable react/forbid-dom-props */
import React, { memo, useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import { getStatusColor } from '../../constants/statuses/StatusPaletteConstants'
import { Database } from '../../services/database/DatabaseService'
import Skeleton from '../layout/Skeleton'

/**
 * @param {Object} props
 * @param {string} props.itemId - Primary key of the asset record.
 * @param {'mixer'|'tractor'|'trailer'|'equipment'|'pickup-truck'|'operator'} props.itemType - Asset type used to resolve the history table.
 * @param {string} props.currentStatus - The asset's current status value.
 * @param {string} [props.createdAt] - ISO date string for when the asset was created; used as the timeline start.
 * @param {boolean} [props.isTimeline] - Draws the statuses in the order they happened at full width, with their totals named underneath.
 * @param {Function} [props.onCurrentDays] - Gets how many days the asset has had its current status, or null when no change to it is on record.
 */
const StatusHistoryBar = memo(function StatusHistoryBar({
    itemId,
    itemType,
    currentStatus,
    createdAt,
    isTimeline = false,
    onCurrentDays
}) {
    const [statusPercentages, setStatusPercentages] = useState(null)
    const [periods, setPeriods] = useState([])
    const [currentDays, setCurrentDays] = useState(null)
    const [loading, setLoading] = useState(true)
    const [isRevealed, setIsRevealed] = useState(false)
    const [animateIn, setAnimateIn] = useState(false)
    // The tooltip is portalled because a transformed table row would draw the next row over it.
    // Its position is recalculated on scroll and resize while it is open.
    const wrapperRef = useRef(null)
    const [tooltipPosition, setTooltipPosition] = useState({ left: 0, top: 0 })
    useEffect(() => {
        if (!itemId || !itemType) return
        let cancelled = false
        const fetchStatusHistory = async () => {
            try {
                const tableMap = {
                    equipment: 'heavy_equipment_history',
                    mixer: 'mixers_history',
                    operator: 'operators_history',
                    'pickup-truck': 'pickup_trucks_history',
                    tractor: 'tractors_history',
                    trailer: 'trailers_history'
                }
                const idFieldMap = {
                    equipment: 'equipment_id',
                    mixer: 'mixer_id',
                    operator: 'operator_id',
                    'pickup-truck': 'truck_id',
                    tractor: 'tractor_id',
                    trailer: 'trailer_id'
                }
                const tableName = tableMap[itemType]
                const idField = idFieldMap[itemType]
                if (!tableName || !idField) {
                    setLoading(false)
                    return
                }
                const { data: historyData } = await Database.from(tableName)
                    .select('field_name, old_value, new_value, changed_at')
                    .eq(idField, itemId)
                    .eq('field_name', 'status')
                    .order('changed_at', { ascending: true })
                if (cancelled) return
                const statusChanges = historyData || []
                const now = new Date()
                const startDate = createdAt
                    ? new Date(createdAt)
                    : statusChanges.length > 0
                      ? new Date(statusChanges[0].changed_at)
                      : now
                const totalDays = Math.max(1, Math.round((now - startDate) / (1000 * 60 * 60 * 24)))
                if (statusChanges.length === 0) {
                    const onlyPeriod = { days: totalDays, percentage: 100, status: currentStatus || 'Unknown' }
                    setPeriods([onlyPeriod])
                    setCurrentDays(null)
                    setStatusPercentages([onlyPeriod])
                    setLoading(false)
                    return
                }
                const statusPeriods = []
                let previousStatus = statusChanges[0].old_value || currentStatus
                let previousDate = startDate
                for (const change of statusChanges) {
                    const changeDate = new Date(change.changed_at)
                    const days = Math.max(0, Math.round((changeDate - previousDate) / (1000 * 60 * 60 * 24)))
                    if (days > 0 && previousStatus) {
                        statusPeriods.push({ days, status: previousStatus })
                    }
                    previousStatus = change.new_value
                    previousDate = changeDate
                }
                const finalDays = Math.max(0, Math.floor((now - previousDate) / (1000 * 60 * 60 * 24)))
                if (finalDays > 0 || statusPeriods.length === 0) {
                    statusPeriods.push({ days: Math.max(1, finalDays), status: currentStatus || previousStatus })
                }
                const statusDaysMap = {}
                statusPeriods.forEach((p) => {
                    statusDaysMap[p.status] = (statusDaysMap[p.status] || 0) + p.days
                })
                const totalTrackedDays = Object.values(statusDaysMap).reduce((sum, d) => sum + d, 0) || 1
                const statusOrder = { Active: 0, 'In Shop': 1, Spare: 2 }
                const percentages = Object.entries(statusDaysMap)
                    .map(([status, days]) => ({
                        days,
                        percentage: Math.round((days / totalTrackedDays) * 100),
                        status
                    }))
                    .filter((p) => p.percentage > 0)
                    .sort((a, b) => {
                        const orderA = statusOrder[a.status] ?? 99
                        const orderB = statusOrder[b.status] ?? 99
                        if (orderA !== orderB) return orderA - orderB
                        return b.days - a.days
                    })
                if (cancelled) return
                setPeriods(statusPeriods)
                setCurrentDays(Math.max(1, finalDays))
                setStatusPercentages(percentages)
            } catch {
                if (!cancelled) setStatusPercentages(null)
            } finally {
                if (!cancelled) setLoading(false)
            }
        }
        fetchStatusHistory()
        return () => {
            cancelled = true
        }
    }, [itemId, itemType, currentStatus, createdAt])
    useEffect(() => {
        if (!loading && statusPercentages) {
            const timer = setTimeout(() => setAnimateIn(true), 50)
            return () => clearTimeout(timer)
        }
    }, [loading, statusPercentages])
    const computeTooltipPosition = useCallback(() => {
        const rect = wrapperRef.current?.getBoundingClientRect()
        if (!rect) return null
        return { left: rect.left + rect.width / 2, top: rect.bottom + 4 }
    }, [])
    const revealBreakdown = useCallback(() => {
        const next = computeTooltipPosition()
        if (next) setTooltipPosition(next)
        setIsRevealed(true)
    }, [computeTooltipPosition])
    const hideBreakdown = useCallback(() => setIsRevealed(false), [])
    useEffect(() => {
        if (!isRevealed) return
        const reposition = () => {
            const next = computeTooltipPosition()
            if (next) setTooltipPosition(next)
        }
        window.addEventListener('scroll', reposition, { capture: true, passive: true })
        window.addEventListener('resize', reposition, { passive: true })
        return () => {
            window.removeEventListener('scroll', reposition, { capture: true })
            window.removeEventListener('resize', reposition)
        }
    }, [isRevealed, computeTooltipPosition])
    useEffect(() => {
        onCurrentDays?.(currentDays)
    }, [currentDays, onCurrentDays])
    const totalDays = statusPercentages?.reduce((sum, s) => sum + s.days, 0) || 0
    if (isTimeline) {
        if (!loading && !statusPercentages) return null
        return (
            <div className="flex flex-col gap-2">
                <div className="flex justify-between text-xs text-text-secondary">
                    <span className="font-medium">Status History</span>
                    {!loading && (
                        <span className="tabular-nums">
                            {totalDays.toLocaleString()} Day{totalDays === 1 ? '' : 's'}
                        </span>
                    )}
                </div>
                <div className="flex h-2 w-full gap-px overflow-hidden rounded-[2px] bg-bg-tertiary" aria-hidden="true">
                    {periods.map((period, index) => (
                        <div
                            key={index}
                            title={`${period.status}, ${period.days} days`}
                            className="h-full min-w-[2px]"
                            style={{ background: getStatusColor(period.status), flexBasis: 0, flexGrow: period.days }}
                        />
                    ))}
                </div>
                <ul className="m-0 flex min-h-4 list-none flex-wrap gap-x-5 gap-y-1 p-0 text-xs text-text-secondary">
                    {(statusPercentages || []).map((item) => (
                        <li key={item.status} className="flex items-center gap-2 tabular-nums">
                            <span
                                className="h-2 w-2 shrink-0 rounded-[2px]"
                                style={{ background: getStatusColor(item.status) }}
                                aria-hidden="true"
                            />
                            <span className="font-medium text-text-primary">{item.status}</span>
                            {item.days.toLocaleString()} Day{item.days === 1 ? '' : 's'}, {item.percentage}%
                        </li>
                    ))}
                </ul>
            </div>
        )
    }
    const shouldShowTooltip = isRevealed && !loading && statusPercentages && statusPercentages.length > 0
    return (
        <div
            ref={wrapperRef}
            className="relative mt-1 w-full max-w-[140px] rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary"
            tabIndex={0}
            role="img"
            aria-label="Status history breakdown"
            onMouseEnter={revealBreakdown}
            onMouseLeave={hideBreakdown}
            onFocus={revealBreakdown}
            onBlur={hideBreakdown}
        >
            <div className="flex h-1 w-full gap-px overflow-hidden rounded-full bg-bg-hover">
                {loading ? (
                    <Skeleton className="h-full w-full" rounded="rounded-full" />
                ) : statusPercentages && statusPercentages.length > 0 ? (
                    statusPercentages.map((item, index) => (
                        <div
                            key={index}
                            className="h-full origin-left transition-[transform,opacity] duration-300 ease-out motion-reduce:transition-none"
                            style={{
                                background: getStatusColor(item.status),
                                minWidth: item.percentage > 0 ? '2px' : '0',
                                opacity: animateIn ? 0.8 : 0,
                                transform: animateIn ? 'scaleX(1)' : 'scaleX(0)',
                                transitionDelay: `${index * 100}ms`,
                                width: `${item.percentage}%`
                            }}
                        />
                    ))
                ) : null}
            </div>
            {shouldShowTooltip &&
                createPortal(
                    <div
                        className="pointer-events-none fixed z-panel min-w-[140px] -translate-x-1/2 rounded-card border border-border-light bg-bg-secondary p-2 shadow-modal animate-fade-in-fast"
                        style={{ left: tooltipPosition.left, top: tooltipPosition.top }}
                    >
                        <div className="mb-1 text-[12px] font-medium text-text-secondary">{totalDays} days tracked</div>
                        {statusPercentages.map((item, index) => (
                            <div
                                key={index}
                                className={`flex items-center gap-2 ${index < statusPercentages.length - 1 ? 'mb-1' : ''}`}
                            >
                                <div
                                    className="h-2 w-2 shrink-0 rounded-full"
                                    style={{ background: getStatusColor(item.status) }}
                                />
                                <span className="flex-1 text-[12px] font-medium text-text-primary">{item.status}</span>
                                <span className="text-[12px] tabular-nums text-text-secondary">{item.percentage}%</span>
                            </div>
                        ))}
                    </div>,
                    document.body
                )}
        </div>
    )
})
export default StatusHistoryBar
