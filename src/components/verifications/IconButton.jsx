/* eslint-disable react/forbid-dom-props */
import React from 'react'

export function IconButton({ bg, fg, icon, onClick, title }) {
    return (
        <button
            type="button"
            onClick={onClick}
            title={title}
            aria-label={title}
            className="flex h-7 w-7 items-center justify-center rounded-md border-none cursor-pointer transition-[colors,transform] duration-150 ease-out motion-reduce:transition-none hover:brightness-95"
            style={{ background: bg, color: fg }}
        >
            <i className={`fas ${icon} text-[11px]`} />
        </button>
    )
}
