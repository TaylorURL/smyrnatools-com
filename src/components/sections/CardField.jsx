import React from 'react'

/** One labelled value in the `<dl>` of an asset, operator or manager card; `wide` takes the whole row. */
export default function CardField({ children, label, wide }) {
    return (
        <div className={`min-w-0 ${wide ? 'col-span-2' : ''}`}>
            <dt className="text-xs font-medium text-text-secondary">{label}</dt>
            <dd className="m-0 break-words text-[13px] text-text-primary">{children}</dd>
        </div>
    )
}
