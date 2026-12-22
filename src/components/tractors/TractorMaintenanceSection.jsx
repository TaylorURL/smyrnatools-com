import React from 'react'

import { DETAIL_SELECT_CLS } from '../../constants/sections/DetailFormConstants'
import { CLEANLINESS_RATING_LABELS } from '../../constants/tractors/TractorDetailConstants'
import AssetRatingField from '../assets/AssetRatingField'
import AssetServiceInfoCard from '../assets/AssetServiceInfoCard'
import DetailViewSection from '../sections/DetailViewSection'

/** Formats a Date instance into YYYY-MM-DD for the `<input type="date">` value. */
function formatIsoDate(date) {
    if (!date) return ''
    return date instanceof Date ? date.toISOString().split('T')[0] : date
}

/**
 * "Maintenance" tab on the tractor detail view: last service date,
 * hours, blower flag, and cleanliness rating.
 */
function TractorMaintenanceSection({
    canEditTractor,
    cleanlinessRating,
    hasBlower,
    hours,
    lastServiceDate,
    setCleanlinessRating,
    setHasBlower,
    setHours,
    setLastServiceDate
}) {
    return (
        <DetailViewSection.Section id="maintenance" title="Maintenance" icon="fas fa-wrench">
            <AssetServiceInfoCard
                canEdit={canEditTractor}
                hours={hours}
                lastServiceDate={lastServiceDate}
                serviceDateValue={formatIsoDate(lastServiceDate)}
                setHours={setHours}
                setLastServiceDate={setLastServiceDate}
            >
                <div className="form-group">
                    <label htmlFor="record-blower">Has Blower</label>
                    <select
                        id="record-blower"
                        value={hasBlower ? 'Yes' : 'No'}
                        onChange={(e) => setHasBlower(e.target.value === 'Yes')}
                        disabled={!canEditTractor}
                        className={DETAIL_SELECT_CLS}
                    >
                        <option value="No">No</option>
                        <option value="Yes">Yes</option>
                    </select>
                </div>
            </AssetServiceInfoCard>
            <DetailViewSection.Card title="Cleanliness Rating">
                <AssetRatingField
                    canEdit={canEditTractor}
                    label="Cleanliness Rating"
                    labels={CLEANLINESS_RATING_LABELS}
                    onChange={setCleanlinessRating}
                    value={cleanlinessRating}
                />
            </DetailViewSection.Card>
        </DetailViewSection.Section>
    )
}

export default TractorMaintenanceSection
