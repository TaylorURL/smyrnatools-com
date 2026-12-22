import React from 'react'

import { StatusPill } from './StatusPill'

const HEAD = 'sticky top-0 z-10 whitespace-nowrap bg-bg-primary px-3 py-2 text-xs font-medium text-text-secondary'

/** A "top assets" table: name, plant, status, and one value column set by `headerLabel`,
 *  `valueAccessor` and `valueFormatter`. `onSelect` gets the whole row. The table scrolls sideways in
 *  its own box until the card is wide enough to always hold it; from there the headings stick to the
 *  page, which a scroll box would prevent. */
export function AssetWatchlistTable({ headerLabel, onSelect, rows, valueAccessor, valueFormatter }) {
    if (!rows.length) {
        return (
            <div className="px-4 py-4 text-center text-[13px] text-text-secondary">
                Nothing to flag here — fleet is clean.
            </div>
        )
    }
    return (
        <div className="[container-type:inline-size]">
            <div className="overflow-x-auto [@container(min-width:640px)]:overflow-visible">
                <table className="w-full border-separate border-spacing-0 text-[13px] [&_td]:border-t [&_td]:border-border-light">
                    <thead>
                        <tr>
                            <th scope="col" className={`${HEAD} left-0 z-20 text-left`}>
                                Asset
                            </th>
                            <th scope="col" className={`${HEAD} text-left`}>
                                Plant
                            </th>
                            <th scope="col" className={`${HEAD} text-left`}>
                                Status
                            </th>
                            <th scope="col" className={`${HEAD} text-right`}>
                                {headerLabel}
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((row) => {
                            const value = valueAccessor(row)
                            const formatted = valueFormatter ? valueFormatter(value, row) : value
                            return (
                                <tr key={row.id || row.identifier}>
                                    <td className="sticky left-0 min-w-[140px] [overflow-wrap:anywhere] bg-bg-primary px-3 py-2">
                                        <button
                                            type="button"
                                            onClick={() => onSelect?.(row)}
                                            className="cursor-pointer rounded-[4px] border-none bg-transparent p-0 text-left font-mono font-semibold tabular-nums text-text-primary underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary"
                                        >
                                            {row.identifier}
                                        </button>
                                        {row.operatorName && (
                                            <div className="text-[12px] text-text-secondary">{row.operatorName}</div>
                                        )}
                                    </td>
                                    <td className="min-w-16 px-3 py-2 font-mono tabular-nums text-text-secondary [overflow-wrap:anywhere]">
                                        {row.plant}
                                    </td>
                                    <td className="whitespace-nowrap px-3 py-2">
                                        <StatusPill status={row.status} />
                                    </td>
                                    <td className="min-w-[120px] px-3 py-2 text-right font-mono font-semibold tabular-nums text-text-primary">
                                        {formatted}
                                    </td>
                                </tr>
                            )
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    )
}
