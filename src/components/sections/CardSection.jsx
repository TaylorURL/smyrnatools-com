import React from 'react'

/** The card of the Operators and Managers grids: a title and the detail rows passed as children. */
function CardSection({ item, itemType, itemNumber, onSelect, children }) {
    const handleKeyDown = (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            onSelect(item.id)
        }
    }
    const cardProps = onSelect
        ? { onClick: () => onSelect(item.id), onKeyDown: handleKeyDown, role: 'button', tabIndex: 0 }
        : {}
    return (
        <div
            className={`relative h-full rounded-card border border-border-light bg-bg-primary p-4 transition-colors duration-150 ${onSelect ? 'cursor-pointer hover:border-border-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary' : ''}`}
            {...cardProps}
        >
            <h3 className="m-0 mb-3 border-b border-border-light pb-3 pr-14 font-heading text-[15px] font-semibold text-text-primary">
                {itemType} #{itemNumber || 'Not Assigned'}
            </h3>
            <div className="flex flex-col gap-1">{children}</div>
        </div>
    )
}
export default CardSection
