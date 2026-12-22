import React from 'react'

import { CONTROL } from '../../../constants/sections/TopSectionConstants'

export const SearchInput = ({ value, onChange, onClear, placeholder, className = '' }) => (
    <div className={`relative ${className}`} role="search">
        <i className="fas fa-magnifying-glass pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[12px] text-text-tertiary" />
        <input
            type="search"
            className={`${CONTROL} w-full text-ellipsis pl-8 pr-9 placeholder:text-text-tertiary [&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none [&::-webkit-search-results-button]:appearance-none [&::-webkit-search-results-decoration]:appearance-none`}
            placeholder={placeholder}
            value={value || ''}
            onChange={(e) => onChange?.(e.target.value)}
            aria-label={placeholder || 'Search'}
        />
        {value && onClear && (
            <button
                type="button"
                className="absolute right-0 top-0 flex h-9 w-9 items-center justify-center rounded-[4px] border-none bg-transparent text-[12px] text-text-tertiary cursor-pointer transition-colors duration-150 hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary"
                onClick={onClear}
                aria-label="Clear search"
            >
                <i className="fas fa-times" />
            </button>
        )}
    </div>
)
