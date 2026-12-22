import React from 'react'

import { formatAccountAge, formatJoinedDate, formatRelativeTime } from '../../constants/accounts/MyAccountConstants'
import { Stat, StatGroup } from '../layout/Panel'

/** `StatGroup` has no row of six, so this gives the strip three across, then six, by its own width. */
export const STAT_STRIP_COLUMNS =
    '[@container(min-width:480px)_and_(max-width:1079.98px)]:[&>div]:grid-cols-3 [@container(min-width:1080px)]:[&>div]:grid-cols-6'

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
        <StatGroup className={STAT_STRIP_COLUMNS}>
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
