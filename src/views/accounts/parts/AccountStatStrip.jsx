import React from 'react'

import { Stat, StatGroup } from '../../../components/layout/Panel'
import { formatAccountAge, formatJoinedDate, formatRelativeTime } from '../../../utils/accounts/AccountDisplayUtility'

/** Six-cell snapshot of the account under the header. A cell shows a hint line only when it
 *  adds something the value can't say, such as a date or a device. */
export default function AccountStatStrip({ additionalPlants, joinedAt, plantCode, regionName, role, sessions }) {
    const currentSession = sessions.find((s) => s.isCurrent) || sessions[0]
    const sessionDeviceCounts = sessions.reduce(
        (acc, s) => {
            const device = (s.device || '').toLowerCase()
            if (device.includes('mobile')) acc.mobile += 1
            else if (device.includes('tablet')) acc.tablet += 1
            else acc.desktop += 1
            return acc
        },
        { desktop: 0, mobile: 0, tablet: 0 }
    )
    const sessionsHint =
        sessions.length === 0
            ? null
            : [
                  sessionDeviceCounts.desktop && `${sessionDeviceCounts.desktop} desktop`,
                  sessionDeviceCounts.mobile && `${sessionDeviceCounts.mobile} mobile`,
                  sessionDeviceCounts.tablet && `${sessionDeviceCounts.tablet} tablet`
              ]
                  .filter(Boolean)
                  .join(' · ')
    const additionalCount = additionalPlants?.length || 0
    return (
        <StatGroup>
            <Stat label="Account age" value={formatAccountAge(joinedAt)} hint={formatJoinedDate(joinedAt)} />
            <Stat label="Sessions" value={sessions.length} hint={sessionsHint} />
            <Stat label="Region" value={regionName || '—'} />
            <Stat
                label="Home plant"
                value={plantCode || '—'}
                hint={additionalCount > 0 ? `+${additionalCount} more` : null}
            />
            <Stat label="Role" value={role || '—'} />
            <Stat
                label="Last sign-in"
                value={currentSession ? formatRelativeTime(currentSession.lastActive) : '—'}
                hint={
                    currentSession
                        ? [currentSession.browser, currentSession.os].filter(Boolean).join(' · ') || null
                        : null
                }
            />
        </StatGroup>
    )
}
