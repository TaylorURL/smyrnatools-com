import React from 'react'
import ReactDOM from 'react-dom'

/** Toast at the bottom of detail pages. Text that mentions "error" or "cannot" shows in red,
 *  since success and failure come through the same prop. */
export default function DetailViewMessagePortal({ message, warning }) {
    if (!message && !warning) return null
    const text = message || warning || ''
    const isError = text.toLowerCase().includes('error') || text.toLowerCase().includes('cannot')
    return ReactDOM.createPortal(
        <div
            role={isError ? 'alert' : 'status'}
            className={`fixed bottom-6 left-1/2 z-nav flex w-max max-w-[calc(100%-2rem)] -translate-x-1/2 items-center gap-2 rounded-card px-4 py-3 text-[13px] font-medium text-bg-primary shadow-modal max-md:bottom-[calc(12rem+env(safe-area-inset-bottom,0px))] ${
                isError ? 'bg-[var(--danger)]' : 'bg-[var(--success)]'
            }`}
        >
            <i className={`fas ${isError ? 'fa-times-circle' : 'fa-check-circle'}`}></i>
            {message || warning}
        </div>,
        document.body
    )
}
