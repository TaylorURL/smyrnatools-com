import React from 'react'

/** A titled group of fields in an add form, two across from 640. */
export default function AssetFormGroup({ children, title }) {
    return (
        <section className="flex flex-col gap-4">
            <h3 className="m-0 border-b border-border-light pb-2 font-heading text-[15px] font-semibold text-text-primary">
                {title}
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{children}</div>
        </section>
    )
}
