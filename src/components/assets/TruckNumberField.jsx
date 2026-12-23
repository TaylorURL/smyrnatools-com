import React from 'react'

import { TRUCK_NUMBER_FIELD_ID } from '../../utils/assets/TruckNumberUtility'

const HINT_ID = `${TRUCK_NUMBER_FIELD_ID}-hint`

/** The truck number on a record, marked while it is blank. */
export default function TruckNumberField({ canEdit, onChange, value }) {
    const isMissing = canEdit && !String(value ?? '').trim()
    return (
        <div className="form-group">
            <label htmlFor={TRUCK_NUMBER_FIELD_ID}>Truck Number</label>
            <input
                id={TRUCK_NUMBER_FIELD_ID}
                type="text"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                aria-describedby={isMissing ? HINT_ID : undefined}
                aria-invalid={isMissing || undefined}
                aria-required="true"
                className="form-control aria-[invalid=true]:!border-status-danger"
                readOnly={!canEdit}
            />
            {isMissing && (
                <p id={HINT_ID} className="m-0 mt-1 text-xs text-status-danger">
                    Enter a truck number.
                </p>
            )}
        </div>
    )
}
