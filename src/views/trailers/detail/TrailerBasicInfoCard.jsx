import React from 'react'

import DetailViewSection from '../../../components/sections/DetailViewSection'
import { DETAIL_SELECT_CLS } from '../../../constants/sections/DetailFormConstants'

/** A trailer's number, status and type. Active can be picked only once a tractor is assigned, and
 *  the option says so. */
export default function TrailerBasicInfoCard({
    trailerNumber,
    onTrailerNumberChange,
    trailerType,
    onTrailerTypeChange,
    canEditTrailer,
    status,
    onStatusChange,
    assignedTractor
}) {
    return (
        <DetailViewSection.Card title="Trailer Details">
            <div className="form-group">
                <label htmlFor="record-number">Trailer Number</label>
                <input
                    id="record-number"
                    type="text"
                    inputMode="numeric"
                    value={trailerNumber}
                    onChange={(e) => onTrailerNumberChange(e.target.value)}
                    className="form-control"
                    readOnly={!canEditTrailer}
                />
            </div>
            <div className="form-group">
                <label htmlFor="record-status">Active Status</label>
                <select
                    id="record-status"
                    value={status}
                    onChange={(e) => onStatusChange(e.target.value)}
                    disabled={!canEditTrailer}
                    className={DETAIL_SELECT_CLS}
                >
                    <option value="">Select Status</option>
                    <option value="Active" disabled={!assignedTractor}>
                        Active{!assignedTractor ? ' (Cannot set without a tractor assigned)' : ''}
                    </option>
                    <option value="Spare">Spare</option>
                    <option value="In Shop">In Shop</option>
                    <option value="Retired">Retired</option>
                </select>
            </div>
            <div className="form-group">
                <label htmlFor="record-type">Trailer Type</label>
                <select
                    id="record-type"
                    value={trailerType}
                    onChange={(e) => onTrailerTypeChange(e.target.value)}
                    disabled={!canEditTrailer}
                    className={DETAIL_SELECT_CLS}
                >
                    <option value="">Select Trailer Type</option>
                    <option value="Cement">Cement</option>
                    <option value="End Dump">End Dump</option>
                </select>
            </div>
        </DetailViewSection.Card>
    )
}
