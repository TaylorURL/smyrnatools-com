import React from 'react'

import { useDropdown } from '../../hooks/navigation/useDropdown'
import { BAR_FOCUS, MENU_ITEM, MENU_PANEL } from './NavigationMenu'

const regionCodeOf = (r) => r.regionCode || r.region_code
const regionNameOf = (r) => r.regionName || r.region_name

/** The region button of the bar and the list it opens. `compact` shows the region's code only;
 *  `touch` is the phone menu, where it takes the whole line. */
export default function RegionSwitcher({ compact, onChange, permittedRegions, regionCode, touch }) {
    const { close, containerRef, open, triggerProps } = useDropdown('listbox')
    const current = permittedRegions.find((r) => regionCodeOf(r) === regionCode)

    const choose = (code) => {
        close()
        containerRef.current?.querySelector('[aria-haspopup]')?.focus()
        if (code !== regionCode) onChange({ target: { value: code } })
    }

    return (
        <div className="relative" ref={containerRef}>
            <button
                type="button"
                aria-label={`Region: ${current ? regionNameOf(current) : 'loading'}`}
                title={current ? regionNameOf(current) : undefined}
                disabled={permittedRegions.length === 0}
                {...triggerProps}
                className={`flex w-full items-center gap-2 rounded-[4px] border px-3 text-left text-[13px] font-medium text-white transition-colors duration-150 disabled:cursor-default ${BAR_FOCUS} ${
                    open ? 'border-white/40 bg-white/[0.12]' : 'border-white/25 bg-transparent hover:bg-white/[0.08]'
                } ${touch ? 'min-h-11 py-2' : 'h-9'}`}
            >
                <i className="fas fa-location-dot text-[12px] text-white/70" aria-hidden="true" />
                <span className={touch ? 'min-w-0 flex-1 break-words' : 'max-w-48 truncate'}>
                    {current ? (compact ? regionCodeOf(current) : regionNameOf(current)) : 'Loading…'}
                </span>
                <i className="fas fa-chevron-down text-[10px] text-white/70" aria-hidden="true" />
            </button>
            {open && (
                <div
                    role="listbox"
                    aria-label="Region"
                    className={`${MENU_PANEL} max-h-[60vh] overflow-y-auto ${touch ? 'left-0 right-0' : 'right-0 w-64'}`}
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
                                className={`${MENU_ITEM} py-2 ${touch ? 'min-h-11' : 'min-h-9'} ${selected ? 'bg-bg-tertiary font-medium' : ''}`}
                            >
                                <span className="min-w-0 flex-1 break-words">{regionNameOf(r)}</span>
                                <span className="font-mono text-xs font-normal text-text-secondary">{code}</span>
                            </button>
                        )
                    })}
                </div>
            )}
        </div>
    )
}
