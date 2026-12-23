import React from 'react'

export const ResetButton = ({ onClick }) => (
    <button
        type="button"
        className="btn-secondary w-9 justify-center px-0"
        onClick={onClick}
        aria-label="Reset Filters"
        title="Reset Filters"
    >
        <i className="fas fa-rotate-left text-[12px]" />
    </button>
)
