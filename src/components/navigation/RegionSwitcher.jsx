import React, { useCallback, useEffect, useRef, useState } from 'react'

import { useMenuKeyboard } from '../../hooks/navigation/useMenuKeyboard'

const regionCodeOf = (r) => r.regionCode || r.region_code
const regionNameOf = (r) => r.regionName || r.region_name

const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent'

/** Picks the region the whole app shows. `touch` is the phone menu, where it takes the full width
 *  and rows are tall enough for a thumb. */
export default function RegionSwitcher({ regionCode, permittedRegions, onChange, touch = false }) {
    const [open, setOpen] = useState(false)
    const containerRef = useRef(null)
    const close = useCallback(() => setOpen(false), [])
    const focusFirst = useMenuKeyboard(containerRef, open, close)
    const current = permittedRegions.find((r) => regionCodeOf(r) === regionCode)
    const name = current ? regionNameOf(current) : 'Loading…'

    useEffect(() => {
        if (!open) return undefined
        const handlePointer = (e) => {
            if (containerRef.current && !containerRef.current.contains(e.target)) setOpen(false)
        }
        document.addEventListener('mousedown', handlePointer)
        return () => document.removeEventListener('mousedown', handlePointer)
    }, [open])

    const choose = (code) => {
        setOpen(false)
        containerRef.current?.querySelector('[aria-haspopup]')?.focus()
        if (code !== regionCode) onChange({ target: { value: code } })
    }

    return (
        <div className={`relative min-w-0 ${touch ? 'w-full' : 'shrink'}`} ref={containerRef}>
            <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-label={`Region: ${name}`}
                title={name}
                disabled={permittedRegions.length === 0}
                onClick={(e) => {
                    setOpen((v) => !v)
                    if (!open && e.detail === 0) focusFirst()
                }}
                onKeyDown={(e) => {
                    if (e.key === 'ArrowDown') {
                        e.preventDefault()
                        setOpen(true)
                        focusFirst()
                    }
                }}
                className={`flex w-full cursor-pointer items-center gap-2 rounded-[4px] border border-border-medium bg-bg-primary px-3 text-left text-[13px] font-medium text-text-primary transition-colors duration-150 hover:bg-bg-hover disabled:cursor-default ${FOCUS} ${touch ? 'h-11' : 'h-9 max-w-56'}`}
            >
                <i className="fas fa-map-marker-alt text-[12px] text-text-secondary" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate">{name}</span>
                <i className="fas fa-chevron-down text-[10px] text-text-secondary" aria-hidden="true" />
            </button>
            {open && (
                <div
                    role="listbox"
                    aria-label="Region"
                    className={`absolute right-0 top-full z-panel mt-1 max-h-[60vh] animate-fade-in-fast overflow-y-auto rounded-card border border-border-light bg-bg-primary p-1 shadow-modal motion-reduce:animate-none ${touch ? 'left-0' : 'w-64'}`}
                >
                    {permittedRegions.map((r) => {
                        const code = regionCodeOf(r)
                        const selected = code === regionCode
                        return (
                            <button
                                type="button"
                                role="option"
                                aria-selected={selected}
                                key={code}
                                onClick={() => choose(code)}
                                title={regionNameOf(r)}
                                className={`flex w-full cursor-pointer items-center gap-2 rounded-[4px] px-2 py-2 text-left text-[13px] text-text-primary transition-colors duration-150 ${FOCUS} ${touch ? 'min-h-11' : 'min-h-9'} ${selected ? 'bg-bg-tertiary font-medium' : 'hover:bg-bg-hover'}`}
                            >
                                <span className="min-w-0 flex-1 break-words">{regionNameOf(r)}</span>
                                <span className="font-mono text-xs text-text-secondary">{code}</span>
                            </button>
                        )
                    })}
                </div>
            )}
        </div>
    )
}
