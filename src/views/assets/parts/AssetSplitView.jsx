/* eslint-disable react/forbid-dom-props */
import React, { useCallback, useEffect, useRef, useState } from 'react'

import CountedFilters from '../../../components/sections/CountedFilters'
import useIsWideViewport from '../../../hooks/devices/useIsWideViewport'
import { useRoomBelow } from '../../../hooks/layout/useRoomBelow'
import AssetEmptyState from './AssetEmptyState'
import AssetQueueList from './AssetQueueList'

/** How long the arrows must rest on a truck before its record loads, so holding one down does not
 *  load every truck it passes. */
const RECORD_DELAY_MS = 150

/** The list beside the chosen truck's record, which is live. `leaveRecordRef` holds the record's own
 *  way out: it saves what was changed and answers false when it could not, and then the record stays.
 *  Without room for both it is the list alone, and a truck opens its own page. */
export default function AssetSplitView({
    config,
    filteredResult,
    filters,
    leaveRecordRef,
    onAdd,
    onItemChange,
    onOpenRecord,
    onRecordClosed,
    onSendMessage,
    operators
}) {
    const boxRef = useRef(null)
    const fleetRef = useRef(null)
    const room = useRoomBelow(boxRef)
    const isWide = useIsWideViewport()
    const [quickFilter, setQuickFilter] = useState('all')
    const [chosenId, setChosenId] = useState(null)
    const [recordId, setRecordId] = useState(null)
    const [isExpanded, setIsExpanded] = useState(false)
    const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
    // A window made narrower keeps the record while it has changes to save.
    const isSplit = isWide || isExpanded || hasUnsavedChanges

    const { filtered, potentialMatches } = filteredResult
    const { searchText, selectedPlant, statusFilter } = filters
    const inQuickFilter = (id) => {
        const { matches } = config.quickFilters.find((option) => option.id === id)
        return filtered.filter((item) => matches(item, statusFilter))
    }
    const options = config.quickFilters.map(({ id, label }) => ({ count: inQuickFilter(id).length, id, label }))
    const items = inQuickFilter(quickFilter)
    const summary = config.quickFilters.find(({ id }) => id === quickFilter).describe?.(items)
    // Search looks past the quick filter as it does past the filters above.
    const outside = searchText ? [...filtered.filter((item) => !items.includes(item)), ...potentialMatches] : []
    const inList = [...items, ...outside]
    const activeId = chosenId || inList[0]?.id || null
    const activeItem = [...filtered, ...potentialMatches].find((item) => item.id === activeId)

    // A new search or filter moves to its first truck, unless the open one is still in the list or
    // has changes to save.
    useEffect(() => {
        if (!hasUnsavedChanges) setChosenId((id) => (inList.some((item) => item.id === id) ? id : null))
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchText, selectedPlant, statusFilter])

    useEffect(() => {
        if (!activeId || !recordId || !isSplit) {
            setRecordId(activeId)
            return undefined
        }
        const timer = setTimeout(() => setRecordId(activeId), RECORD_DELAY_MS)
        return () => clearTimeout(timer)
    }, [activeId, isSplit, recordId])

    const canLeaveRecord = async () => (await leaveRecordRef.current?.()) !== false

    const choose = async (id) => {
        if (!isSplit) onOpenRecord(id)
        else if (id !== activeId && (await canLeaveRecord())) setChosenId(id)
    }

    const chooseQuickFilter = async (id) => {
        const next = inQuickFilter(id)
        if (isSplit && !next.some((item) => item.id === activeId)) {
            if (!(await canLeaveRecord())) return
            setChosenId(next[0]?.id ?? null)
        }
        setQuickFilter(id)
    }

    // A truck being changed stays open even when the change moves it in the list or out of it.
    const handleUnsavedChange = useCallback(
        (isUnsaved) => {
            setHasUnsavedChanges(isUnsaved)
            if (isUnsaved) setChosenId((id) => id ?? recordId)
        },
        [recordId]
    )
    const handleChange = useCallback(
        (values) => {
            fleetRef.current = null
            setChosenId((id) => id ?? recordId)
            onItemChange(values)
        },
        [onItemChange, recordId]
    )

    const RecordView = config.DetailView
    const showRecord = isSplit && recordId
    return (
        <div
            ref={boxRef}
            className={`mx-4 mb-6 overflow-clip rounded-card border border-border-light bg-bg-primary md:mx-6 ${isSplit ? 'grid grid-cols-[minmax(400px,2fr)_minmax(0,3fr)]' : ''}`}
            style={isSplit ? { height: room } : { '--heading-top': 'var(--sticky-cover-height, 0px)' }}
        >
            <div className={`flex min-w-0 flex-col [container-type:inline-size] ${isSplit ? 'min-h-0' : ''}`}>
                <div className="border-b border-border-light">
                    <CountedFilters
                        label="Quick Filters"
                        onChange={chooseQuickFilter}
                        options={options}
                        value={quickFilter}
                    />
                    {summary && <p className="m-0 px-4 pb-2 text-xs text-text-secondary">{summary}</p>}
                </div>
                {/* `relative` keeps the rows' hidden labels inside, or they make the page itself scroll. */}
                <div className={isSplit ? 'relative min-h-0 flex-1 overflow-y-auto' : ''}>
                    {inList.length > 0 ? (
                        <AssetQueueList
                            activeId={isSplit ? activeId : null}
                            config={config}
                            filters={filters}
                            items={items}
                            onChoose={choose}
                            operators={operators}
                            outside={outside}
                        />
                    ) : (
                        <AssetEmptyState config={config} filters={filters} onAdd={onAdd} />
                    )}
                </div>
            </div>
            {isSplit && (
                <div
                    className={`min-h-0 min-w-0 border-l border-border-light ${isExpanded ? 'relative z-dropdown' : ''}`}
                >
                    {showRecord && (
                        <RecordView
                            key={recordId}
                            {...{ [config.detailIdProp]: recordId }}
                            docked={!isExpanded}
                            fleetRef={fleetRef}
                            leaveRef={leaveRecordRef}
                            onChange={handleChange}
                            onClose={(isDeleted) => {
                                setIsExpanded(false)
                                if (!isDeleted) return
                                setChosenId(null)
                                onRecordClosed()
                            }}
                            onExpand={() => setIsExpanded(true)}
                            onSendMessage={
                                activeItem && (() => onSendMessage(activeItem, config.getModalIdentifier(activeItem)))
                            }
                            onUnsavedChange={handleUnsavedChange}
                            statusChangedAt={activeItem?.statusChangedAt}
                        />
                    )}
                </div>
            )}
        </div>
    )
}
