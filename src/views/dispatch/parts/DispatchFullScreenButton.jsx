import React from 'react'

/** Opens the board over the whole screen, or closes it again. Phones stack the plants, so they have no button. */
export default function DispatchFullScreenButton({ isFull, onClick }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className="btn-secondary inline-flex items-center gap-2 whitespace-nowrap max-md:hidden"
        >
            <i className={`fas ${isFull ? 'fa-compress' : 'fa-expand'} text-[12px]`} aria-hidden="true" />
            {isFull ? 'Exit Full Screen' : 'Full Screen'}
        </button>
    )
}
