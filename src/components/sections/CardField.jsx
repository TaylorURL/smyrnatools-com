import React from 'react'

const WIDE_CLS = { phone: 'max-md:col-span-2', true: 'col-span-2' }

/** One labelled value in the `<dl>` of an asset, operator or manager card; `wide` takes the whole row,
 *  and `wide="phone"` only below 768px. */
export default function CardField({ children, label, wide }) {
    return (
        <div className={`min-w-0 ${WIDE_CLS[wide] ?? ''}`}>
            <dt className="text-xs font-medium text-text-secondary">{label}</dt>
            <dd className="m-0 break-words text-[13px] text-text-primary">{children}</dd>
        </div>
    )
}
