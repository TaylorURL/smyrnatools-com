import React from 'react'

import { StatusPill } from './StatusPill'

/** A "top assets" table: name, plant, status, and one value column set by `headerLabel`,
 *  `valueAccessor` and `valueFormatter`. `onSelect` gets the whole row. */
export function AssetWatchlistTable({ headerLabel, onSelect, rows, valueAccessor, valueFormatter }) {
    if (!rows.length) {
        return (
            <div className="text-[12px] py-4 text-center text-text-tertiary">
                Nothing to flag here — fleet is clean.
            </div>
        )
    }
    return (
        <div className="overflow-x-auto">
            <table className="w-full text-[12px] border-collapse">
                <thead>
                    <tr className="text-text-tertiary">
                        <th scope="col" className="text-left font-medium text-[12px] px-3 py-2">
                            Asset
                        </th>
                        <th scope="col" className="text-left font-medium text-[12px] px-2 py-2">
                            Plant
                        </th>
                        <th scope="col" className="text-left font-medium text-[12px] px-2 py-2">
                            Status
                        </th>
                        <th scope="col" className="text-right font-medium text-[12px] px-3 py-2">
                            {headerLabel}
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row) => {
                        const value = valueAccessor(row)
                        const formatted = valueFormatter ? valueFormatter(value, row) : value
                        return (
                            <tr className="border-t border-border-light" key={row.id || row.identifier}>
                                <td className="px-3 py-2">
                                    <button
                                        type="button"
                                        onClick={() => onSelect?.(row)}
                                        className="font-mono tabular-nums font-semibold bg-transparent border-none cursor-pointer p-0 text-left text-text-primary transition-transform duration-150 ease-out motion-reduce:transition-none"
                                    >
                                        {row.identifier}
                                    </button>
                                    {row.operatorName && (
                                        <div className="text-[10.5px] text-text-tertiary truncate">
                                            {row.operatorName}
                                        </div>
                                    )}
                                </td>
                                <td className="px-2 py-2 font-mono tabular-nums text-text-secondary">{row.plant}</td>
                                <td className="px-2 py-2">
                                    <StatusPill status={row.status} />
                                </td>
                                <td className="px-3 py-2 text-right font-mono tabular-nums font-semibold text-text-primary">
                                    {formatted}
                                </td>
                            </tr>
                        )
                    })}
                </tbody>
            </table>
        </div>
    )
}
