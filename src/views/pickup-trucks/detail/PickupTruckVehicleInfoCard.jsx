import React from 'react'

import DetailViewSection from '../../../components/sections/DetailViewSection'

/** The "Vehicle Information" card (VIN, make, model, year, comments). It takes the full row, as
 *  on the mixer and tractor pages; state lives in the parent. */
export default function PickupTruckVehicleInfoCard({
    vin,
    onVinChange,
    make,
    onMakeChange,
    model,
    onModelChange,
    year,
    onYearChange,
    comments,
    onCommentsChange,
    canEditPickup
}) {
    return (
        <DetailViewSection.Card title="Vehicle Information" icon="fas fa-car">
            <div className="form-group">
                <label>VIN</label>
                <input
                    type="text"
                    value={vin}
                    onChange={(e) => onVinChange(e.target.value.toUpperCase().replace(/[IOQ]/g, ''))}
                    maxLength="17"
                    className="form-control"
                    readOnly={!canEditPickup}
                />
            </div>
            <div className="form-row-2">
                <div className="form-group">
                    <label>Make</label>
                    <input
                        type="text"
                        value={make}
                        onChange={(e) => onMakeChange(e.target.value)}
                        className="form-control"
                        readOnly={!canEditPickup}
                    />
                </div>
                <div className="form-group">
                    <label>Model</label>
                    <input
                        type="text"
                        value={model}
                        onChange={(e) => onModelChange(e.target.value)}
                        className="form-control"
                        readOnly={!canEditPickup}
                    />
                </div>
            </div>
            <div className="form-group">
                <label>Year</label>
                <input
                    type="text"
                    value={year}
                    onChange={(e) => onYearChange(e.target.value)}
                    className="form-control"
                    readOnly={!canEditPickup}
                />
            </div>
            <div className="form-group">
                <label>Comments</label>
                <textarea
                    value={comments}
                    onChange={(e) => onCommentsChange(e.target.value)}
                    className="form-control"
                    rows={3}
                    readOnly={!canEditPickup}
                />
            </div>
        </DetailViewSection.Card>
    )
}
