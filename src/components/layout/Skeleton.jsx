import React from 'react'

/** Pulsing loading block, still for reduced motion. Screen readers skip it, so the container
 *  must announce the loading state, as `SkeletonStack` does. */
export default function Skeleton({ className = '', rounded = 'rounded-[4px]' }) {
    return (
        <div
            aria-hidden="true"
            className={`animate-pulse-slow motion-reduce:animate-none bg-bg-tertiary ${rounded} ${className}`}
        />
    )
}

/** Convenience wrapper for repeated skeleton rows with consistent vertical spacing. */
export function SkeletonStack({ children, count = 3, gapClassName = 'gap-2' }) {
    return (
        <div role="status" aria-live="polite" aria-busy="true" className={`flex flex-col ${gapClassName}`}>
            <span className="sr-only">Loading…</span>
            {Array.from({ length: count }, (_, index) => (
                <React.Fragment key={index}>
                    {typeof children === 'function' ? children(index) : children}
                </React.Fragment>
            ))}
        </div>
    )
}
