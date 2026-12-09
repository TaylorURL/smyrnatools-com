/* eslint-disable react/forbid-dom-props */
import React from 'react'

export function OperatorRow({ label, last, mono, required, value }) {
    return (
        <div
            className="flex items-start gap-3 py-2.5"
            style={{ borderBottom: last ? 'none' : '1px solid var(--border-light)' }}
        >
            <div className="w-[38%] shrink-0 pt-0.5">
                <span className="text-[12px] font-medium text-text-secondary">
                    {label}
                    {required && (
                        <span className="ml-1 text-text-primary" aria-label="required">
                            *
                        </span>
                    )}
                </span>
            </div>
            <div className={`flex-1 min-w-0 text-[13px] ${mono ? 'font-mono tabular-nums' : ''} text-text-primary`}>
                {value}
            </div>
        </div>
    )
}
