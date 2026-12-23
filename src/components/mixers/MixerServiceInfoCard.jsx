import React from 'react'

import { MIXER_CHIP_OVERDUE_DAYS } from '../../constants/mixers/MixerDetailConstants'
import { DateUtility } from '../../utils/dates/DateUtility'
import AssetStatsUtility from '../../utils/statistics/AssetStatisticsUtility'
import AssetServiceInfoCard from '../assets/AssetServiceInfoCard'

const formatDate = (date) => (date ? DateUtility.toLocalDateString(date) : '')

/** Service date, hours and chip date, then `children`. Service is judged on the 180-day default
 *  while the chip date gets its own shorter window. */
export default function MixerServiceInfoCard({
    canEditMixer,
    children,
    hours,
    lastChipDate,
    lastServiceDate,
    setHours,
    setLastChipDate,
    setLastServiceDate
}) {
    return (
        <AssetServiceInfoCard
            canEdit={canEditMixer}
            hours={hours}
            lastServiceDate={lastServiceDate}
            serviceDateValue={formatDate(lastServiceDate)}
            setHours={setHours}
            setLastServiceDate={setLastServiceDate}
        >
            <div className="form-group">
                <label htmlFor="record-chip-date">Last Chip Date</label>
                <input
                    id="record-chip-date"
                    type="date"
                    value={formatDate(lastChipDate)}
                    onChange={(e) =>
                        setLastChipDate(e.target.value ? DateUtility.parseLocalDate(e.target.value) : null)
                    }
                    className="form-control [color-scheme:light] dark:[color-scheme:dark]"
                    readOnly={!canEditMixer}
                />
                {lastChipDate && AssetStatsUtility.isServiceOverdue(lastChipDate, MIXER_CHIP_OVERDUE_DAYS) && (
                    <div className="warning-text">Chip overdue</div>
                )}
            </div>
            {children}
        </AssetServiceInfoCard>
    )
}
