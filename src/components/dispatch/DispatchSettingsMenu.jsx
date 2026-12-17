import React, { useEffect, useRef, useState } from 'react'

/** One row of the Settings menu: what it shows, how many there are, and its on and off switch. */
export function BoardSwitch({ label, count, checked, onChange }) {
    return (
        <label className="flex cursor-pointer items-center gap-3 px-3 py-2 transition-colors duration-150 hover:bg-bg-hover">
            <span className="flex-1 text-[13px] font-medium text-text-primary">{label}</span>
            <span className="text-[12px] tabular-nums text-text-tertiary">{count}</span>
            <button
                type="button"
                role="switch"
                aria-checked={checked}
                onClick={() => onChange(!checked)}
                className={`relative inline-flex h-[18px] w-8 shrink-0 cursor-pointer items-center rounded-full border-none p-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-secondary motion-reduce:transition-none ${
                    checked ? 'bg-accent' : 'bg-border-medium'
                }`}
            >
                <span
                    aria-hidden="true"
                    className={`absolute top-0.5 h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-[left] duration-150 motion-reduce:transition-none ${
                        checked ? 'left-4' : 'left-0.5'
                    }`}
                />
            </button>
        </label>
    )
}

/** A Settings button that opens what the board shows, closed by a click outside or Escape. */
export function SettingsMenu({ children }) {
    const [open, setOpen] = useState(false)
    const ref = useRef(null)
    useEffect(() => {
        if (!open) return undefined
        const onPointer = (event) => {
            if (!ref.current?.contains(event.target)) setOpen(false)
        }
        const onKey = (event) => {
            if (event.key === 'Escape') setOpen(false)
        }
        document.addEventListener('mousedown', onPointer)
        document.addEventListener('keydown', onKey)
        return () => {
            document.removeEventListener('mousedown', onPointer)
            document.removeEventListener('keydown', onKey)
        }
    }, [open])
    return (
        <div ref={ref} className="relative">
            <button
                type="button"
                aria-haspopup="true"
                aria-expanded={open}
                onClick={() => setOpen(!open)}
                className="btn-secondary inline-flex items-center gap-2"
            >
                <i className="fas fa-sliders text-[12px]" aria-hidden="true" />
                Settings
            </button>
            {open && (
                <div className="absolute right-0 top-full z-20 mt-2 w-64 overflow-hidden rounded-card border border-border-light bg-bg-secondary py-1 shadow-modal animate-fade-in-fast">
                    <div className="px-3 pb-1 pt-2 text-xs font-medium text-text-secondary">Show on the Board</div>
                    {children}
                </div>
            )}
        </div>
    )
}
