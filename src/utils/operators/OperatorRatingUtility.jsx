import React from 'react'

import StarRating from '../../components/ratings/StarRating'

const RATING_ELIGIBLE_STATUSES = ['Active', 'Light Duty', 'Training']

/** The star rating at the asset list's size (xs), so operator and asset rows are the same height. */
export const renderStars = (val) => <StarRating value={Number(val) || 0} tone="warning" size="xs" />

/** Shows stars only for statuses where rating is meaningful; everyone else gets N/A. */
export const renderStarsOrNA = (operator) => {
    if (!RATING_ELIGIBLE_STATUSES.includes(operator.status)) {
        return <span className="text-text-tertiary text-[11.5px] italic">N/A</span>
    }
    return renderStars(operator.rating)
}
