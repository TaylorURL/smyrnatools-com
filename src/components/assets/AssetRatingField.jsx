import React from 'react'

import StarRating from '../ratings/StarRating'

/** Star picker with its word beside the stars. Clicking the current star clears it to 0. */
export default function AssetRatingField({ canEdit, label, labels, onChange, value }) {
    return (
        <div className="form-group">
            <label>{label}</label>
            <div className="flex min-h-9 flex-wrap items-center gap-x-3 gap-y-1">
                <StarRating value={value} onChange={canEdit ? onChange : undefined} size="lg" tone="warning" />
                {value > 0 && <span className="text-[13px] font-medium text-text-primary">{labels[value]}</span>}
            </div>
        </div>
    )
}
