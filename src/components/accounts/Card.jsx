import React from 'react'

/** Card shell with consistent border / radius / background tokens. */
export function Card({ children, className = '' }) {
    return <div className={`rounded-card border border-border-light bg-bg-primary ${className}`}>{children}</div>
}
