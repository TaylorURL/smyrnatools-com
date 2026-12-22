import React from 'react'

/** Underline tab: the selected one has darker text and a 2px line under it. Put a row of them
 *  on a container with a bottom border for the line to sit on. Pass `role="tab"` inside a
 *  `tablist`; without it the button reads as pressed or not. */
export default function TabButton({
    className = '',
    'data-tutorial-target': tutorialTarget,
    isActive,
    label,
    onClick,
    role
}) {
    const state = role === 'tab' ? { 'aria-selected': isActive, role } : { 'aria-pressed': isActive }
    return (
        <button
            type="button"
            onClick={onClick}
            data-tutorial-target={tutorialTarget}
            {...state}
            className={`-mb-px shrink-0 cursor-pointer whitespace-nowrap border-x-0 border-b-2 border-t-0 bg-transparent px-0 py-2 text-[13px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent motion-reduce:transition-none ${
                isActive
                    ? 'border-text-primary text-text-primary'
                    : 'border-transparent text-text-secondary hover:text-text-primary'
            } ${className}`}
        >
            {label}
        </button>
    )
}
