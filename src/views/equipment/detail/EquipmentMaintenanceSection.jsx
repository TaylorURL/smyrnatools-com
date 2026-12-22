import React from 'react'

import AssetRatingField from '../../../components/assets/AssetRatingField'
import AssetServiceInfoCard from '../../../components/assets/AssetServiceInfoCard'
import DetailViewSection from '../../../components/sections/DetailViewSection'
import { RATING_LABELS } from '../../../constants/equipment/EquipmentTypeConstants'

const formatDate = (date) => {
    if (!date) return ''
    return date instanceof Date ? date.toISOString().split('T')[0] : date
}

/**
 * Service-information card + cleanliness/condition rating card for the
 * equipment detail view.
 */
export default function EquipmentMaintenanceSection({
    canEditEquipment,
    cleanlinessRating,
    conditionRating,
    hours,
    hoursMileage,
    lastServiceDate,
    setCleanlinessRating,
    setConditionRating,
    setHours,
    setHoursMileage,
    setLastServiceDate
}) {
    return (
        <DetailViewSection.Section id="maintenance" title="Maintenance" icon="fas fa-wrench">
            <AssetServiceInfoCard
                canEdit={canEditEquipment}
                hours={hours}
                lastServiceDate={lastServiceDate}
                serviceDateValue={formatDate(lastServiceDate)}
                setHours={setHours}
                setLastServiceDate={setLastServiceDate}
            >
                <div className="form-group">
                    <label htmlFor="record-mileage">Mileage</label>
                    <input
                        id="record-mileage"
                        type="number"
                        value={hoursMileage}
                        onChange={(e) => setHoursMileage(e.target.value)}
                        className="form-control tabular-nums"
                        readOnly={!canEditEquipment}
                        min="0"
                    />
                </div>
            </AssetServiceInfoCard>
            <DetailViewSection.Card title="Ratings">
                <AssetRatingField
                    canEdit={canEditEquipment}
                    label="Cleanliness Rating"
                    labels={RATING_LABELS}
                    onChange={setCleanlinessRating}
                    value={cleanlinessRating}
                />
                <AssetRatingField
                    canEdit={canEditEquipment}
                    label="Condition Rating"
                    labels={RATING_LABELS}
                    onChange={setConditionRating}
                    value={conditionRating}
                />
            </DetailViewSection.Card>
        </DetailViewSection.Section>
    )
}
