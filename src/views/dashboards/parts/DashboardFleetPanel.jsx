import React from 'react'

import { Panel } from '../../../components/layout/Panel'
import { YARD_FLEETS } from '../../../constants/yards/YardBoardConstants'

const COUNTS = [
    { key: 'total', label: 'Total' },
    { key: 'active', label: 'Active' },
    { key: 'spare', label: 'Spare' },
    { key: 'shop', label: 'In Shop' },
    { key: 'stationary', label: 'Stationary' },
    { key: 'issues', label: 'Issues' }
]

const CELL = 'px-1 py-2 text-right last:pr-4 max-sm:px-0.5 sm:px-1.5'
const NAME = 'py-2 pl-4 pr-1 text-left max-sm:whitespace-normal'

/** Every fleet type's counts side by side, with a line that adds them up. A count the type
 *  doesn't have shows as a dash. */
export default function DashboardFleetPanel({ fleetKeys, stats }) {
    const sum = (key) => fleetKeys.reduce((total, fleetKey) => total + (stats[fleetKey]?.[key] || 0), 0)
    const verifiedFleets = fleetKeys
        .filter((fleetKey) => YARD_FLEETS[fleetKey].verified)
        .map((fleetKey) => YARD_FLEETS[fleetKey].label)
        .join(' and ')
    return (
        <Panel
            title="Fleet"
            innerClassName="p-0"
            right={
                <span className="text-xs tabular-nums text-text-secondary">
                    {stats.overallAllocationPercent}% In Use · {stats.verifiedPercent}% of {verifiedFleets} Verified
                </span>
            }
        >
            <table className="w-full border-collapse whitespace-nowrap text-[13px] tabular-nums text-text-primary max-sm:text-xs">
                <thead className="bg-bg-tertiary text-xs text-text-secondary">
                    <tr>
                        <th scope="col" className={`${NAME} font-medium`}>
                            Type
                        </th>
                        {COUNTS.map(({ key, label }) => (
                            <th key={key} scope="col" className={`${CELL} font-medium`}>
                                {label}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {fleetKeys.map((fleetKey) => (
                        <tr key={fleetKey} className="border-0 border-t border-solid border-border-light">
                            <th scope="row" className={`${NAME} font-medium`}>
                                {YARD_FLEETS[fleetKey].label}
                            </th>
                            {COUNTS.map(({ key }) => (
                                <td key={key} className={CELL}>
                                    {stats[fleetKey]?.[key] ?? '—'}
                                </td>
                            ))}
                        </tr>
                    ))}
                    <tr className="border-0 border-t border-solid border-border-medium font-semibold">
                        <th scope="row" className={`${NAME} font-semibold`}>
                            Total
                        </th>
                        {COUNTS.map(({ key }) => (
                            <td key={key} className={CELL}>
                                {sum(key)}
                            </td>
                        ))}
                    </tr>
                </tbody>
            </table>
        </Panel>
    )
}
