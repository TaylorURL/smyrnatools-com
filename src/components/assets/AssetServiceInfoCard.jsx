import React from 'react'

import DateUtility from '../../utils/dates/DateUtility'
import AssetStatsUtility from '../../utils/statistics/AssetStatisticsUtility'
import DetailViewSection from '../sections/DetailViewSection'

/** Last service date and hours, then the asset's own field (`children`). `serviceDateValue` is the
 *  date as YYYY-MM-DD, formatted by the caller. */
export default function AssetServiceInfoCard({
    canEdit,
    children,
    hours,
    lastServiceDate,
    serviceDateValue,
    setHours,
    setLastServiceDate
}) {
    return (
        <DetailViewSection.Card title="Service Information">
            <div className="form-group">
                <label htmlFor="record-service-date">Last Service Date</label>
                <input
                    id="record-service-date"
                    type="date"
                    value={serviceDateValue}
                    onChange={(e) =>
                        setLastServiceDate(e.target.value ? DateUtility.parseLocalDate(e.target.value) : null)
                    }
                    className="form-control [color-scheme:light] dark:[color-scheme:dark]"
                    readOnly={!canEdit}
                />
                {lastServiceDate && AssetStatsUtility.isServiceOverdue(lastServiceDate) && (
                    <div className="warning-text">Service overdue</div>
                )}
            </div>
            <div className="form-group">
                <label htmlFor="record-hours">Hours</label>
                <input
                    id="record-hours"
                    type="number"
                    value={hours}
                    onChange={(e) => setHours(e.target.value)}
                    className="form-control tabular-nums"
                    readOnly={!canEdit}
                    min="0"
                    step="any"
                    placeholder="Enter hours"
                />
            </div>
            {children}
            <p className="m-0 text-xs text-text-secondary">
                Service will show as overdue if it has been more than 6 months since last serviced. Service is
                determined by hours on the asset - check hours of service.
            </p>
        </DetailViewSection.Card>
    )
}
