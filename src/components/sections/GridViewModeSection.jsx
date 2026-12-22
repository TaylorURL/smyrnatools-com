/* eslint-disable react/forbid-dom-props */
import React from 'react'

import { CARD_GRID } from '../../constants/sections/TopSectionConstants'

const BASE_DELAY_MS = 80
const MIN_DELAY_MS = BASE_DELAY_MS / 2

/** The card grid of Operators and Managers. Each card fades in a little after the last, faster for
 *  long lists. */
function GridViewModeSection({ filteredItems, handleSelectItem, cardComponent: Card, itemPropName, getCardProps }) {
    const delayDecrement = (BASE_DELAY_MS - MIN_DELAY_MS) / Math.max(filteredItems.length, 1)
    return (
        <div className={CARD_GRID}>
            {filteredItems.map((item, index) => {
                const delay = Math.max(MIN_DELAY_MS, BASE_DELAY_MS - delayDecrement * index)
                return (
                    <div
                        key={item.id ?? item.employeeId}
                        className="animate-fade-in-up"
                        style={{ animationDelay: `${index * delay}ms` }}
                    >
                        <Card
                            {...{ [itemPropName]: item }}
                            plantName={item.assignedPlant}
                            onSelect={handleSelectItem}
                            {...getCardProps(item)}
                        />
                    </div>
                )
            })}
        </div>
    )
}

export default GridViewModeSection
