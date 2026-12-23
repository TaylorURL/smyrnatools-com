import React from 'react'

import { daysSince } from '../../utils/dashboards/PlantBoardUtility'

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`

/** What each list under a plant is called, the note each of its assets carries, and the same number as
 *  the plant's row when that is not how many assets there are. */
const LISTS = [
    {
        key: 'shop',
        label: 'In Shop',
        note: (asset, shopMoves) => {
            const days = daysSince(asset.since || shopMoves.get(asset.id))
            return [asset.stage, days && plural(days, 'Day')].filter(Boolean).join(' · ')
        }
    },
    { key: 'noDriver', label: 'No Driver' },
    {
        count: (row) => row.issueCount,
        key: 'issues',
        label: 'Open Issues',
        note: (asset) => plural(asset.issues, 'Issue')
    },
    { key: 'overdue', label: 'Service Overdue' },
    { key: 'unverified', label: 'Not Verified' }
]

/** The assets behind a plant's numbers, a list per number. Each opens its record. */
export default function PlantBoardDetail({ onOpenRecord, row, shopMoves }) {
    const lists = LISTS.filter(({ key }) => row[key].length > 0)
    if (lists.length === 0) {
        return <p className="m-0 px-4 py-3 text-[13px] md:pl-10 text-text-secondary">Nothing needs attention.</p>
    }
    return (
        <dl className="m-0 flex flex-col divide-y divide-border-light">
            {lists.map(({ count, key, label, note }) => (
                <div key={key} className="flex gap-x-4 gap-y-1 px-4 py-2 max-md:flex-col md:pl-10">
                    <dt className="flex shrink-0 items-center gap-2 text-[13px] font-medium text-text-primary md:min-h-9 md:w-36 md:flex-wrap md:content-center md:gap-x-2 md:gap-y-0">
                        {label}
                        <span className="tabular-nums text-text-secondary">{count ? count(row) : row[key].length}</span>
                        {count && (
                            <span className="text-xs font-normal text-text-secondary">
                                On{' '}
                                {plural(row[key].length, row[key].every(({ isTruck }) => isTruck) ? 'Truck' : 'Asset')}
                            </span>
                        )}
                    </dt>
                    <dd className="m-0 flex min-w-0 flex-wrap gap-1">
                        {row[key].map((asset) => {
                            const text = note?.(asset, shopMoves)
                            return (
                                <button
                                    key={`${asset.fleet}-${asset.id}`}
                                    type="button"
                                    onClick={() => onOpenRecord(asset)}
                                    aria-label={`Open ${asset.label}${text ? `, ${text}` : ''}`}
                                    className="inline-flex h-9 max-w-full cursor-pointer items-center gap-2 rounded-[4px] border border-border-medium bg-bg-primary px-2 text-left text-xs text-text-secondary transition-colors duration-150 hover:bg-bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
                                >
                                    <span className="truncate font-mono text-[13px] font-medium text-text-primary">
                                        {asset.number}
                                    </span>{' '}
                                    {text && <span className="truncate">{text}</span>}
                                </button>
                            )
                        })}
                    </dd>
                </div>
            ))}
        </dl>
    )
}
