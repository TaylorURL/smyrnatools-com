import React from 'react'

import DetailViewSection from '../sections/DetailViewSection'

/** Make, model and year, after the VIN when `setVin` is given. VINs never contain `I`, `O` or `Q`, so
 *  those are dropped as they are typed. `children` go after the year. */
export default function AssetVehicleInfoCard({
    canEdit,
    children,
    make,
    model,
    setMake,
    setModel,
    setVin,
    setYear,
    title = 'Vehicle Information',
    vin,
    vinProps,
    year
}) {
    return (
        <DetailViewSection.Card title={title}>
            {setVin && (
                <div className="form-group">
                    <label htmlFor="record-vin">VIN</label>
                    <input
                        id="record-vin"
                        type="text"
                        value={vin}
                        onChange={(e) => setVin(e.target.value.toUpperCase().replace(/[IOQ]/g, ''))}
                        className="form-control"
                        readOnly={!canEdit}
                        {...vinProps}
                    />
                </div>
            )}
            <div className="form-group">
                <label htmlFor="record-make">Make</label>
                <input
                    id="record-make"
                    type="text"
                    value={make}
                    onChange={(e) => setMake(e.target.value)}
                    className="form-control"
                    readOnly={!canEdit}
                />
            </div>
            <div className="form-group">
                <label htmlFor="record-model">Model</label>
                <input
                    id="record-model"
                    type="text"
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    className="form-control"
                    readOnly={!canEdit}
                />
            </div>
            <div className="form-group">
                <label htmlFor="record-year">Year</label>
                <input
                    id="record-year"
                    type="text"
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    className="form-control tabular-nums"
                    readOnly={!canEdit}
                />
            </div>
            {children}
        </DetailViewSection.Card>
    )
}
