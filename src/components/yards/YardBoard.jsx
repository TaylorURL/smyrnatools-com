/* eslint-disable react/forbid-dom-props */
import React, { useCallback, useMemo, useState } from 'react'
import ReactDOM from 'react-dom'

import YardBoardUtility from '../../utils/yards/YardBoardUtility'
import YardMarkSwitches from './YardMarkSwitches'
import YardPlantTile from './YardPlantTile'

const TIP_WIDTH = 240

/** Under the tag, inside the window, or above the tag when there is no room below. */
const placeTip = (rect) => ({
    left: Math.max(8, Math.min(rect.left, window.innerWidth - TIP_WIDTH - 8)),
    maxWidth: TIP_WIDTH,
    ...(rect.bottom + 72 > window.innerHeight
        ? { bottom: window.innerHeight - rect.top + 4 }
        : { top: rect.bottom + 4 })
})

/** The yard board: a tile per plant with a tag per truck, under a row of counted switches that light
 *  the trucks they count and dim the rest. With one plant the tags become cards. Pointing at a tag
 *  or focusing it names its driver and state; choosing it calls `onSelect`. `isPartial` means the
 *  page has filtered trucks out, so plants say how many are shown instead of how many run. */
export default function YardBoard({ fleet, isPartial, onOpenPlant, onSelect, operators, plants, selectedId, tags }) {
    const [markId, setMarkId] = useState(null)
    const [tip, setTip] = useState(null)
    const marks = useMemo(() => YardBoardUtility.countMarks(fleet, tags), [fleet, tags])
    const tiles = useMemo(
        () => YardBoardUtility.groupByPlant(fleet, tags, plants, operators),
        [fleet, tags, plants, operators]
    )
    const tagById = useMemo(() => new Map(tags.map((tag) => [tag.id, tag])), [tags])
    const mark = marks.find(({ id }) => id === markId) || null
    const large = tiles.length === 1

    const showTip = (e) => {
        const element = e.target.closest?.('[data-tag]')
        const tag = element && tagById.get(element.dataset.tag)
        if (!tag) return setTip(null)
        return setTip((current) =>
            current?.tag === tag ? current : { style: placeTip(element.getBoundingClientRect()), tag }
        )
    }
    const hideTip = useCallback(() => setTip(null), [])
    const select = useCallback(
        (id) => {
            setTip(null)
            onSelect(id)
        },
        [onSelect]
    )

    return (
        <div className="flex min-w-0 flex-col gap-3">
            <YardMarkSwitches activeId={markId} marks={marks} onChange={setMarkId} />
            <div
                className="overflow-hidden rounded-card border border-solid border-border-light bg-bg-primary"
                onPointerOver={(e) => e.pointerType === 'mouse' && showTip(e)}
                onPointerLeave={hideTip}
                onFocus={(e) => e.target.matches(':focus-visible') && showTip(e)}
                onBlur={hideTip}
            >
                <div
                    className={`-mb-px -mr-px grid ${large ? 'grid-cols-1' : 'grid-cols-[repeat(auto-fill,minmax(208px,1fr))] max-md:grid-cols-1'}`}
                >
                    {tiles.map((plant) => (
                        <YardPlantTile
                            key={plant.code}
                            fleet={fleet}
                            isPartial={isPartial}
                            large={large}
                            mark={mark}
                            onOpenPlant={large ? undefined : onOpenPlant}
                            onSelect={select}
                            plant={plant}
                            selectedId={selectedId}
                        />
                    ))}
                </div>
            </div>
            {tip &&
                ReactDOM.createPortal(
                    <div
                        style={tip.style}
                        className="pointer-events-none fixed z-panel rounded-[4px] border border-solid border-border-medium bg-bg-primary px-3 py-2 text-xs text-text-secondary shadow-modal"
                        aria-hidden="true"
                    >
                        <div className="text-[13px] font-medium text-text-primary">
                            {tip.tag.driver || (tip.tag.driverMissing ? 'No Driver' : tip.tag.number)}
                        </div>
                        <div>
                            {tip.tag.statusLabel}
                            {tip.tag.days && `, ${tip.tag.days} day${tip.tag.days === 1 ? '' : 's'}`}
                        </div>
                        {marks
                            .filter((entry) => !['driver', 'shop'].includes(entry.id) && entry.test(tip.tag))
                            .map((entry) => (
                                <div key={entry.id}>
                                    {entry.id === 'issues' ? `${entry.label}: ${tip.tag.issues}` : entry.label}
                                </div>
                            ))}
                    </div>,
                    document.body
                )}
        </div>
    )
}
