import React, { useLayoutEffect, useRef, useState } from 'react'

import { useIsMobile } from '../../../hooks/devices/useIsMobile'
import DispatchYardChip from './DispatchYardChip'

/** The most trucks a plant's yard shows before the rest fold behind a More button. */
const MOST_SHOWN = 3
/** The narrowest a truck's card can be with its longest stage name whole, the space between two, and the
 *  space the More button takes beside them, in pixels. */
const CARD_WIDTH = 138
const GAP = 4
const MORE_WIDTH = 44
const COLUMNS_CLS = {
    1: 'max-w-[158px] grid-cols-1',
    2: 'max-w-[318px] grid-cols-2 max-md:max-w-none',
    3: 'max-w-[480px] grid-cols-3'
}

function cardsIn(width) {
    return Math.min(MOST_SHOWN, Math.max(1, Math.floor((width + GAP) / (CARD_WIDTH + GAP))))
}

/** How many cards fit on one line of the column, given how many there are to show. The line gives up room
 *  for the More button only when it needs one, and never on a phone, where the button sits under it. */
function useCardsPerLine(count) {
    const isMobile = useIsMobile()
    const ref = useRef(null)
    const [width, setWidth] = useState(0)
    useLayoutEffect(() => {
        const update = () => setWidth(ref.current.clientWidth)
        update()
        const observer = new ResizeObserver(update)
        observer.observe(ref.current)
        return () => observer.disconnect()
    }, [])
    const whole = cardsIn(width)
    return [ref, count <= whole ? whole : cardsIn(isMobile ? width : width - MORE_WIDTH - GAP)]
}

/** Opens and closes the rest of a list kept short. Its reach is taller than its text, for a finger. */
export function MoreButton({ open, hidden, onToggle }) {
    return (
        <button
            type="button"
            aria-expanded={open}
            onClick={onToggle}
            className="relative cursor-pointer whitespace-nowrap rounded-[4px] border-0 bg-transparent p-0 text-[12px] font-medium text-text-primary before:absolute before:-inset-2 before:content-[''] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary"
        >
            {open ? 'Show Less' : `${hidden} More`}
        </button>
    )
}

/** A plant's trucks in the yard, longest first, on one line however narrow the column: as many as fit, up
 *  to three, and the rest behind More. `showAll` shows every truck instead, on more lines when it has to. */
export default function DispatchYardChips({ chips, stages, mixerInfo, now, showAll }) {
    const [open, setOpen] = useState(false)
    const [ref, perLine] = useCardsPerLine(chips.length)
    const hidden = showAll ? 0 : chips.length - perLine
    const shown = open || showAll ? chips : chips.slice(0, perLine)
    return (
        <div ref={ref} className={open && hidden > 0 ? '' : 'flex items-center gap-x-1 max-md:block'}>
            <div
                className={`grid min-w-0 flex-1 items-center gap-1 ${showAll ? 'grid-cols-[repeat(auto-fill,150px)]' : COLUMNS_CLS[perLine]}`}
            >
                {shown.map(([truck, kind]) => (
                    <DispatchYardChip
                        key={truck.samsara_id}
                        truck={truck}
                        kind={kind}
                        stage={stages.get(truck.samsara_id)}
                        operatorName={mixerInfo.get(truck.mixer_id)?.operatorName}
                        now={now}
                    />
                ))}
            </div>
            {hidden > 0 && (
                <div className={open ? 'mt-1' : 'w-11 shrink-0 max-md:mt-1'}>
                    <MoreButton open={open} hidden={hidden} onToggle={() => setOpen(!open)} />
                </div>
            )}
        </div>
    )
}
