import React, { Fragment } from 'react'

import { NARROW_CELL, ScrollTable } from './StatisticsPanels'
import { StatusPill } from './StatusPill'

const HEAD = 'sticky top-0 z-10 bg-bg-tertiary px-3 py-2 text-xs font-medium text-text-secondary'

/** A "top assets" table: name, plant, status, and one value column set by `headerLabel`,
 *  `valueAccessor` and `valueFormatter`. A value given as a list of parts is written with dots between
 *  them and breaks only there; `stackParts` gives each part its own line, without dots, in a narrow
 *  card. `onSelect` gets the whole row. */
export function AssetWatchlistTable({
    fitsFrom = 340,
    headerLabel,
    onSelect,
    rows,
    stackParts = false,
    valueAccessor,
    valueFormatter
}) {
    if (!rows.length) {
        return (
            <div className="px-4 py-4 text-center text-[13px] text-text-secondary">
                Nothing to flag here — fleet is clean.
            </div>
        )
    }
    return (
        <ScrollTable fitsFrom={fitsFrom}>
            <thead>
                <tr>
                    <th scope="col" className={`${HEAD} left-0 z-20 whitespace-nowrap text-left`}>
                        Asset
                    </th>
                    <th scope="col" className={`${HEAD} ${NARROW_CELL} whitespace-nowrap text-left`}>
                        Plant
                    </th>
                    <th scope="col" className={`${HEAD} ${NARROW_CELL} whitespace-nowrap text-left`}>
                        Status
                    </th>
                    <th scope="col" className={`${HEAD} ${NARROW_CELL} text-right`}>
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
                            <td className="sticky left-0 min-w-20 bg-bg-primary px-3 py-2 [overflow-wrap:anywhere] [@container(max-width:639.98px)]:pr-1">
                                <button
                                    type="button"
                                    onClick={() => onSelect?.(row)}
                                    className="relative cursor-pointer rounded-[4px] border-none bg-transparent p-0 text-left font-mono font-semibold tabular-nums text-text-primary underline-offset-2 max-md:before:absolute max-md:before:-inset-2 max-md:before:content-[''] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary"
                                >
                                    {row.identifier}
                                </button>
                                {row.operatorName && (
                                    <div className="min-w-[76px] text-[12px] text-text-secondary">
                                        {row.operatorName}
                                    </div>
                                )}
                            </td>
                            <td className={`px-3 py-2 font-mono tabular-nums text-text-secondary ${NARROW_CELL}`}>
                                {row.plant}
                            </td>
                            <td className={`min-w-24 px-3 py-2 ${NARROW_CELL}`}>
                                <StatusPill status={row.status} />
                            </td>
                            <td
                                className={`px-3 py-2 text-right font-mono font-semibold tabular-nums text-text-primary ${NARROW_CELL}`}
                            >
                                {Array.isArray(formatted)
                                    ? formatted.map((part, index) => (
                                          <Fragment key={part}>
                                              {index > 0 && ' '}
                                              <span
                                                  className={`whitespace-nowrap [@container(max-width:399.98px)]:text-[12px] ${stackParts ? '[@container(max-width:399.98px)]:block' : ''}`}
                                              >
                                                  {index > 0 && (
                                                      <span
                                                          className={
                                                              stackParts
                                                                  ? '[@container(max-width:399.98px)]:hidden'
                                                                  : undefined
                                                          }
                                                      >
                                                          {'· '}
                                                      </span>
                                                  )}
                                                  {part}
                                              </span>
                                          </Fragment>
                                      ))
                                    : formatted}
                            </td>
                        </tr>
                    )
                })}
            </tbody>
        </ScrollTable>
    )
}
