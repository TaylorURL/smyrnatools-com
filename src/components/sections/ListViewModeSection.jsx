/* eslint-disable react/forbid-dom-props */
import React, { useLayoutEffect, useRef, useState } from 'react'

import GroupHeading from './GroupHeading'

const BASE_ROW_DELAY_MS = 80
const MIN_ROW_DELAY_MS = 6
const DECAY_FACTOR = 0.88

/** Room left under a table that scrolls in its own box, and the least height such a box gets. */
const BOX_BOTTOM_GAP = 24
const BOX_MIN_HEIGHT = 320

/**
 * Computes cumulative animation delay for a row index using exponential decay.
 * Early rows cascade slowly; later rows arrive almost simultaneously.
 */
function getRowDelay(index) {
    let total = 0
    for (let i = 0; i < index; i++) {
        total += Math.max(MIN_ROW_DELAY_MS, BASE_ROW_DELAY_MS * Math.pow(DECAY_FACTOR, i))
    }
    return Math.round(total)
}

/** The card's height limit while its table is wider than the page, else null. Sticky headings stick
 *  to whatever scrolls sideways, so a wide table scrolls both ways in a box that ends with the
 *  window, which also keeps its scrollbar in reach. A table that fits scrolls with the page. */
function useBoxHeight(cardRef) {
    const [boxHeight, setBoxHeight] = useState(null)
    useLayoutEffect(() => {
        const card = cardRef.current
        const table = card.firstElementChild
        let page = card.parentElement
        while (page !== document.documentElement && !/auto|scroll/.test(getComputedStyle(page).overflowY)) {
            page = page.parentElement
        }
        const measure = () => {
            const top = card.getBoundingClientRect().top - page.getBoundingClientRect().top + page.scrollTop
            const room = Math.max(BOX_MIN_HEIGHT, Math.floor(page.clientHeight - top - BOX_BOTTOM_GAP))
            setBoxHeight(table.offsetWidth > card.clientWidth + 1 ? room : null)
        }
        const observer = new ResizeObserver(measure)
        const toolbar = page.querySelector('[data-section="top"]')
        ;[card, table, page, toolbar].forEach((element) => element && observer.observe(element))
        return () => observer.disconnect()
    }, [cardRef])
    return boxHeight
}

function ColumnHeading({ label, width, sortDirection, onSort }) {
    const content = 'flex w-full items-center gap-2 whitespace-nowrap px-2 py-2'
    return (
        <th
            scope="col"
            style={{ width }}
            aria-sort={sortDirection && (sortDirection === 'asc' ? 'ascending' : 'descending')}
            className="sticky top-[var(--heading-top)] z-20 border-b border-border-light bg-bg-tertiary p-0 text-xs font-medium text-text-secondary"
        >
            {onSort && label !== 'More' ? (
                <button
                    type="button"
                    onClick={() => onSort(label)}
                    className={`${content} cursor-pointer select-none rounded-[4px] border-none bg-transparent text-xs font-medium transition-colors duration-150 hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent ${sortDirection ? 'text-text-primary' : 'text-text-secondary'}`}
                >
                    {label}
                    {sortDirection && (
                        <i
                            className={`fas fa-arrow-${sortDirection === 'asc' ? 'up' : 'down'} text-[10px]`}
                            aria-hidden="true"
                        />
                    )}
                </button>
            ) : (
                <span className={content}>{label}</span>
            )}
        </th>
    )
}

/** Keeps one column in view while the table scrolls sideways, by its place in the row. Written out in
 *  full so Tailwind finds the classes. */
const PINNED_COLUMN = [
    '[&_td:nth-child(1)]:sticky [&_td:nth-child(1)]:z-10 [&_th:nth-child(1)]:z-30 [&_tr>:nth-child(1)]:left-0 [&_tr>:nth-child(1)]:border-r',
    '[&_td:nth-child(2)]:sticky [&_td:nth-child(2)]:z-10 [&_th:nth-child(2)]:z-30 [&_tr>:nth-child(2)]:left-0 [&_tr>:nth-child(2)]:border-r',
    '[&_td:nth-child(3)]:sticky [&_td:nth-child(3)]:z-10 [&_th:nth-child(3)]:z-30 [&_tr>:nth-child(3)]:left-0 [&_tr>:nth-child(3)]:border-r'
]

/** The table of every list page: one card, headings that stay in view and cells of one size.
 *  `renderRow` returns a `<tr>` whose cells set only their own weight and colour. `colWidths` are
 *  hints; a column grows when its content needs it. `pinnedColumn` is the index of the column that
 *  names the record. `groups` puts the rows under headings that stay in view and fold; `isDense` is
 *  for rows that never need more than one line. */
function ListViewModeSection({
    colWidths,
    foldedKeys,
    groups,
    isDense = false,
    items,
    labels,
    onSort,
    onToggleGroup,
    pinnedColumn = 0,
    renderRow,
    sortDirection,
    sortKey
}) {
    const cardRef = useRef(null)
    const boxHeight = useBoxHeight(cardRef)
    const renderItem = (item, index) =>
        React.cloneElement(renderRow(item), {
            className: `animate-slide-in-row cursor-pointer bg-bg-primary transition-colors duration-150 motion-reduce:animate-none hover:bg-bg-hover focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent [&:not(:last-child)>td]:border-b [&>td]:bg-inherit`,
            style: { animationDelay: `${getRowDelay(index)}ms` }
        })
    return (
        <div
            ref={cardRef}
            className={`isolate mx-4 mb-6 rounded-card border border-border-light bg-bg-primary md:mx-6 ${boxHeight ? `overflow-auto overscroll-auto ${PINNED_COLUMN[pinnedColumn]}` : 'overflow-clip'}`}
            style={{ '--heading-top': boxHeight ? '0px' : 'var(--sticky-cover-height, 0px)', maxHeight: boxHeight }}
        >
            <table
                className={`w-full border-separate border-spacing-0 text-left text-text-primary [&_td]:h-10 [&_td]:border-border-light [&_td]:px-2 [&_td]:align-middle [&_td]:text-[13px] ${isDense ? '[&_td]:whitespace-nowrap [&_td]:py-0' : '[&_td:has(button)]:h-12 [&_td]:py-2'}`}
            >
                <thead>
                    <tr>
                        {labels.map((label, index) => (
                            <ColumnHeading
                                key={label}
                                label={label}
                                width={colWidths[index]}
                                sortDirection={sortKey === label ? sortDirection : undefined}
                                onSort={onSort}
                            />
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {groups
                        ? groups.map((group) => (
                              <React.Fragment key={group.key}>
                                  <tr>
                                      <th
                                          scope="rowgroup"
                                          colSpan={labels.length}
                                          className="sticky top-[calc(var(--heading-top)+33px)] z-20 border-b border-border-light bg-bg-secondary p-0"
                                      >
                                          <GroupHeading
                                              count={group.items.length}
                                              isFolded={foldedKeys.has(group.key)}
                                              label={group.label}
                                              onToggle={() => onToggleGroup(group.key)}
                                              outOf={group.outOf}
                                              status={group.status}
                                          />
                                      </th>
                                  </tr>
                                  {!foldedKeys.has(group.key) && group.items.map(renderItem)}
                              </React.Fragment>
                          ))
                        : items.map(renderItem)}
                </tbody>
            </table>
        </div>
    )
}

export default ListViewModeSection
