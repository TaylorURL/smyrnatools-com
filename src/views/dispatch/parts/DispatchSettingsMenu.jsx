import React, { useEffect, useRef, useState } from 'react'

import Toggle from '../../../components/layout/Toggle'

/** One row of the Settings menu: what it shows, how many there are, and its on and off switch. */
export function BoardSwitch({ label, count, checked, onChange }) {
    return (
        <label className="flex cursor-pointer items-center gap-3 px-3 py-2 transition-colors duration-150 hover:bg-bg-hover">
            <span className="flex-1 text-[13px] font-medium text-text-primary">{label}</span>
            <span className="text-[12px] tabular-nums text-text-secondary">{count}</span>
            <Toggle
                checked={checked}
                label={count === undefined ? label : `${label} ${count}`}
                onChange={onChange}
                size="small"
            />
        </label>
    )
}

/** A heading over one group of rows in the Settings menu. */
export function SettingsHeading({ children }) {
    return <div className="px-3 pb-1 pt-2 text-xs font-medium text-text-secondary">{children}</div>
}

/** One row of the Settings menu that holds a whole number, kept between `min` and `max`. `onChange` saves
 *  it and resolves to whether that worked; a number that did not save goes back to the last one that did. */
export function BoardNumber({ label, unit, value, min, max, onChange }) {
    const [draft, setDraft] = useState(String(value))
    const [failed, setFailed] = useState(false)
    useEffect(() => setDraft(String(value)), [value])
    const commit = async (text) => {
        const number = Math.round(Number(text))
        if (number === value || !(number >= min && number <= max)) {
            setDraft(String(value))
            return
        }
        const saved = await onChange(number)
        setFailed(!saved)
        if (!saved) setDraft(String(value))
    }
    return (
        <label className="flex items-center gap-3 px-3 py-1">
            <span className="flex-1 text-[13px] font-medium text-text-primary">
                {label}
                {failed && (
                    <span role="alert" className="block text-[12px] text-status-danger">
                        Could not save. Try again.
                    </span>
                )}
            </span>
            <input
                type="number"
                inputMode="numeric"
                min={min}
                max={max}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onBlur={(event) => commit(event.target.value)}
                onKeyDown={(event) => {
                    if (event.key === 'Enter') event.currentTarget.blur()
                }}
                className="h-9 w-14 rounded-[4px] border border-border-medium bg-bg-primary px-2 text-right text-[13px] tabular-nums text-text-primary focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
            />
            <span className="text-[12px] text-text-secondary">{unit}</span>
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
                <div className="absolute right-0 top-full z-20 mt-2 max-h-[min(560px,70vh)] w-72 overflow-y-auto rounded-card border border-border-light bg-bg-secondary py-1 shadow-modal animate-fade-in-fast">
                    {children}
                </div>
            )}
        </div>
    )
}
