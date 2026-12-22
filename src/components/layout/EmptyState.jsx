import React from 'react'

/** Stands in for a list or page with nothing to show: a plain icon, a title, one line and an
 *  optional button. `icon` is a Font Awesome name such as "fa-truck". */
export default function EmptyState({ action, children, icon, title }) {
    return (
        <div className="flex animate-fade-in flex-col items-center justify-center px-4 py-16 text-center motion-reduce:animate-none">
            {icon && <i className={`fas ${icon} mb-4 text-[28px] text-text-tertiary`} aria-hidden="true" />}
            <h3 className="m-0 font-heading text-[20px] font-semibold text-text-primary">{title}</h3>
            {children && <p className="m-0 mt-2 max-w-md text-sm text-text-secondary">{children}</p>}
            {action && <div className="mt-6">{action}</div>}
        </div>
    )
}
