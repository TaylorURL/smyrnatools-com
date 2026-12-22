/* eslint-disable react/forbid-dom-props */
import React, { createContext, useContext } from 'react'

import { Panel } from '../../../components/layout/Panel'

/** Panels side by side, each as tall as its content, one under the other where the column is too
 *  narrow for two. One alone fills the row. */
export function PanelRow({ children }) {
    return (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,400px),1fr))] items-start gap-4">
            {children}
        </div>
    )
}

/** The line under a chart that says how to read it. */
export function ChartNote({ children }) {
    return <p className="m-0 mt-2 text-[12px] text-text-secondary">{children}</p>
}

const PanelTitle = createContext(undefined)

/** A panel whose content reaches its edges, with a short count on the right of its title. */
export function ListPanel({ children, note, title }) {
    return (
        <Panel
            title={title}
            innerClassName="p-0"
            right={note && <span className="text-[12px] text-text-secondary">{note}</span>}
        >
            <PanelTitle.Provider value={title}>{children}</PanelTitle.Provider>
        </Panel>
    )
}

/** Card width from which a table is sure to fit, written out in full so Tailwind finds the classes. */
const FITS_FROM = {
    320: '[@container(min-width:320px)]:max-h-none [@container(min-width:320px)]:overflow-visible',
    340: '[@container(min-width:340px)]:max-h-none [@container(min-width:340px)]:overflow-visible',
    356: '[@container(min-width:356px)]:max-h-none [@container(min-width:356px)]:overflow-visible',
    372: '[@container(min-width:372px)]:max-h-none [@container(min-width:372px)]:overflow-visible',
    896: '[@container(min-width:896px)]:max-h-none [@container(min-width:896px)]:overflow-visible'
}

/** The table inside a `ListPanel`, named by the panel's title. It scrolls in its own box until the
 *  card is `fitsFrom` px wide; from there the headings stick to the page, which a scroll box would
 *  prevent. The focus mark is an outline because the fixed cells would cover a ring. */
export function ScrollTable({ children, fitsFrom }) {
    const title = useContext(PanelTitle)
    return (
        <div className="[container-type:inline-size]">
            <div
                role="region"
                aria-label={title}
                tabIndex={0}
                className={`isolate max-h-[80dvh] overflow-auto focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent ${FITS_FROM[fitsFrom]}`}
            >
                <table className="w-full border-separate border-spacing-0 text-[13px] [&_td]:border-t [&_td]:border-border-light">
                    {children}
                </table>
            </div>
        </div>
    )
}

/** Closer cells for a card too narrow to be sure of fitting a table. */
export const NARROW_CELL =
    '[@container(max-width:639.98px)]:pl-1 [@container(max-width:639.98px)]:pr-1 [@container(max-width:639.98px)]:last:pr-3'

/** Cell styles by column `kind`; `total` is the figure a row is ranked by. */
const CELL_KINDS = {
    code: 'font-mono tabular-nums text-text-secondary',
    number: 'whitespace-nowrap [@container(max-width:399.98px)]:whitespace-normal text-right font-mono tabular-nums text-text-primary',
    quiet: 'whitespace-nowrap text-right font-mono tabular-nums text-text-secondary',
    text: 'text-text-secondary',
    total: 'whitespace-nowrap text-right font-mono font-semibold tabular-nums text-text-primary'
}
const HEAD =
    'sticky top-0 whitespace-nowrap [@container(max-width:399.98px)]:whitespace-normal bg-bg-tertiary px-3 py-2 text-xs font-medium text-text-secondary'

/** Columns that several people tables share. */
export const NAME_COLUMN = { label: 'Name', value: (row) => row.name }
export const PLANT_CODE_COLUMN = { kind: 'code', label: 'Plant', value: (row) => row.plant }
/** Browsers do not end a line after a slash by themselves, so a position gets a place to break there. */
export const POSITION_COLUMN = {
    label: 'Position',
    value: ({ position }) =>
        position?.includes('/')
            ? position.split('/').flatMap((part, index) => (index ? ['/', <wbr key={index} />, part] : [part]))
            : position
}
export const PLANT_COLUMN = {
    firstWidth: 'min-w-16',
    label: 'Plant',
    value: (row) => (
        <>
            <span className="font-mono tabular-nums">{row.code}</span>
            {row.name !== row.code && (
                <span className="ml-2 break-normal font-normal text-text-secondary">{row.name}</span>
            )}
        </>
    )
}

/** A panel holding one table, or the line `empty` when it has no rows. A column is
 *  `{ label, value(row), kind?, title?, firstWidth? }`; the first is the row's name, at least
 *  `firstWidth` wide, and stays put sideways. */
export function TablePanel({ columns, empty, fitsFrom = columns.length > 4 ? 356 : 320, note, rows, title }) {
    return (
        <ListPanel note={note} title={title}>
            {rows.length === 0 ? (
                <div className="px-4 py-4 text-center text-[13px] text-text-secondary">{empty}</div>
            ) : (
                <ScrollTable fitsFrom={fitsFrom}>
                    <thead>
                        <tr>
                            {columns.map(({ kind = 'text', label, title: hint }, index) => (
                                <th
                                    key={label}
                                    scope="col"
                                    title={hint}
                                    className={`${HEAD} ${index === 0 ? 'left-0 z-20' : `z-10 ${NARROW_CELL}`} ${CELL_KINDS[kind].includes('text-right') ? 'text-right' : 'text-left'}`}
                                >
                                    {label}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((row) => (
                            <tr key={row.id || row.code}>
                                {columns.map(({ firstWidth = 'min-w-[100px]', kind = 'text', label, value }, index) => (
                                    <td
                                        key={label}
                                        className={`px-3 py-2 ${
                                            index === 0
                                                ? `sticky left-0 ${firstWidth} [@container(max-width:639.98px)]:pr-1 bg-bg-primary font-semibold text-text-primary [overflow-wrap:anywhere]`
                                                : `${NARROW_CELL} ${CELL_KINDS[kind]}`
                                        }`}
                                    >
                                        {value(row)}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </ScrollTable>
            )}
        </ListPanel>
    )
}

/** Ranked bars scaled to `max`, laid out like `CleanlinessPlantList`. A row is
 *  `{ code?, count, name, note, value }`; on a phone the bar and figures drop under a long name. */
export function BarList({ max, rows }) {
    return (
        <div className="flex flex-col gap-2">
            {rows.map(({ code, count, name, note, value }) => (
                <div key={code || name} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px]">
                    <div className="flex min-w-0 grow basis-auto gap-2 md:basis-40 lg:w-52 lg:flex-none lg:basis-auto">
                        {code && (
                            <span className="min-w-8 shrink-0 font-mono tabular-nums md:min-w-12 text-text-primary">
                                {code}
                            </span>
                        )}
                        <span className="min-w-0 text-text-secondary [overflow-wrap:anywhere]">{name}</span>
                    </div>
                    <div className="ml-auto flex shrink-0 items-center gap-2 lg:flex-1">
                        <div className="h-4 w-24 overflow-hidden lg:flex-1 rounded-[3px] bg-bg-tertiary">
                            <div
                                className="h-full bg-accent [html.dark_&]:bg-accent-hover"
                                style={{ width: `${max > 0 ? (count / max) * 100 : 0}%` }}
                            />
                        </div>
                        <span className="w-16 text-right font-mono font-semibold tabular-nums text-text-primary">
                            {value}
                        </span>
                        <span className="w-12 whitespace-nowrap text-right font-mono text-[12px] tabular-nums text-text-secondary md:w-16">
                            {note}
                        </span>
                    </div>
                </div>
            ))}
        </div>
    )
}
