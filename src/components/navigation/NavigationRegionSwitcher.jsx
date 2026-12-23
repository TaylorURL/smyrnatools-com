import React, { useCallback, useEffect, useRef, useState } from 'react'

import { BAR_FOCUS } from '../../constants/navigation/NavigationConstants'
import { useMenuKeyboard } from '../../hooks/navigation/useMenuKeyboard'

const regionCodeOf = (r) => r.regionCode || r.region_code
const regionNameOf = (r) => r.regionName || r.region_name

/** Region picker in the top bar: the current region's name, and a list of the regions the user may
 *  open. */
export default function NavigationRegionSwitcher({ regionCode, permittedRegions, onChange }) {
    const [open, setOpen] = useState(false)
    const containerRef = useRef(null)
    const close = useCallback(() => setOpen(false), [])
    const focusFirst = useMenuKeyboard(containerRef, open, close)
    const current = permittedRegions.find((r) => regionCodeOf(r) === regionCode)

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
        <div className="relative min-w-0" ref={containerRef}>
            <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-label={`Region: ${current ? `${regionNameOf(current)} ${regionCodeOf(current)}` : 'loading'}`}
                title={current ? regionNameOf(current) : undefined}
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
                className={`flex h-9 min-w-0 max-w-full cursor-pointer items-center gap-2 rounded-[4px] border-none px-3 text-left text-white transition-colors duration-150 disabled:cursor-default max-md:h-11 max-md:px-2 ${BAR_FOCUS} ${
                    open ? 'bg-white/[0.14]' : 'bg-transparent hover:bg-white/[0.08]'
                }`}
            >
                <span className="min-w-0 truncate text-sm font-medium">
                    {current ? regionNameOf(current) : 'Loading…'}
                </span>{' '}
                {current && (
                    <span className="shrink-0 font-mono text-xs text-white/[0.72] max-md:hidden">
                        {regionCodeOf(current)}
                    </span>
                )}
                <i className="fas fa-chevron-down shrink-0 text-xs text-white/[0.72]" aria-hidden="true" />
            </button>
            {open && (
                <div
                    role="listbox"
                    aria-label="Region"
                    className="absolute left-0 top-full z-panel mt-1 max-h-[70vh] w-72 max-w-[calc(100vw-16px)] animate-fade-in-fast overflow-y-auto rounded-card border border-border-light bg-bg-primary p-1 shadow-modal motion-reduce:animate-none max-md:fixed max-md:left-2 max-md:top-12"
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
                                className={`flex min-h-9 w-full cursor-pointer items-center gap-2 rounded-[4px] border-none px-3 py-1 text-left text-[13px] text-text-primary transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent max-md:min-h-11 ${
                                    selected ? 'bg-bg-tertiary font-medium' : 'bg-transparent hover:bg-bg-hover'
                                }`}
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
