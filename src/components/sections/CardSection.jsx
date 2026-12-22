import React from 'react'

/** The card of the Operators and Managers grids: a title and the detail rows passed as children.
 *  A click anywhere opens the record; the title's button is the keyboard's way in, so a link among
 *  the rows is not held inside a button. The title keeps its right end free only when the children
 *  start with an absolute box, the corner badges. */
function CardSection({ item, itemType, itemNumber, onSelect, children }) {
    const title = `${itemType} #${itemNumber || 'Not Assigned'}`
    return (
        <div
            onClick={onSelect ? () => onSelect(item.id) : undefined}
            className={`relative h-full rounded-card border border-border-light bg-bg-primary p-4 transition-colors duration-150 ${onSelect ? 'cursor-pointer hover:border-border-medium' : ''}`}
        >
            <h3 className="m-0 mb-3 border-b border-border-light pb-3 font-heading text-[15px] font-semibold text-text-primary [&:has(+div>.absolute)]:pr-14">
                {onSelect ? (
                    <button
                        type="button"
                        className="cursor-pointer rounded-[4px] border-none bg-transparent p-0 text-left font-heading text-[15px] font-semibold text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary"
                    >
                        {title}
                    </button>
                ) : (
                    title
                )}
            </h3>
            <div className="flex flex-col gap-1">{children}</div>
        </div>
    )
}
export default CardSection
