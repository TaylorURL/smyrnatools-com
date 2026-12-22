import React from 'react'

import { DIALOG_INPUT } from './Dialog'

/** Search box for a picker's dialog toolbar. `autoFocus` marks it for Dialog to focus on open;
 *  a field shown after opening is focused by its owner through `inputRef`. */
export default function DialogSearchField({
    autoFocus = false,
    className = '',
    clearLabel = 'Clear search',
    disabled = false,
    inputRef,
    label,
    onChange,
    placeholder,
    type = 'text',
    value
}) {
    return (
        <div className={`relative ${className}`}>
            <i
                className="fas fa-search pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[12px] text-text-tertiary"
                aria-hidden="true"
            />
            <input
                ref={inputRef}
                type={type}
                placeholder={placeholder}
                aria-label={label}
                value={value}
                onChange={(event) => onChange(event.target.value)}
                disabled={disabled}
                data-autofocus={autoFocus ? '' : undefined}
                className={`${DIALOG_INPUT} text-ellipsis pl-8 pr-10 [&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none`}
            />
            {value && !disabled && (
                <button
                    type="button"
                    onClick={() => onChange('')}
                    aria-label={clearLabel}
                    className="absolute right-0 top-0 flex h-9 w-9 cursor-pointer items-center justify-center rounded-[4px] border-0 bg-transparent text-text-secondary transition-colors duration-150 hover:text-text-primary active:bg-bg-tertiary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary motion-reduce:transition-none"
                >
                    <i className="fas fa-times text-[12px]" aria-hidden="true" />
                </button>
            )}
        </div>
    )
}
