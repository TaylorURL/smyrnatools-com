import React from 'react'

import StarRating from '../ratings/StarRating'

const RATING_LABELS = [null, 'Poor', 'Fair', 'Good', 'Very Good', 'Excellent']

/** Star picker with its word beside the stars. Clicking the current star clears it to 0. */
export default function AssetRatingField({ canEdit, label, onChange, value }) {
    return (
        <div className="form-group">
            <label>{label}</label>
            <div className="flex min-h-9 flex-wrap items-center gap-x-3 gap-y-1">
                <StarRating
                    ariaLabel={`${label}: ${value > 0 ? `${value} of 5` : 'unrated'}`}
                    value={value}
                    onChange={canEdit ? onChange : undefined}
                    size="lg"
                    tone="warning"
                />
                {value > 0 && <span className="text-[13px] font-medium text-text-primary">{RATING_LABELS[value]}</span>}
            </div>
        </div>
    )
}
