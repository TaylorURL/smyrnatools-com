import React from 'react'

import { DETAIL_SELECT_CLS } from '../../constants/sections/DetailFormConstants'
import {
    TRACTOR_FREIGHT_TYPES,
    TRACTOR_STATUSES_FORCING_UNASSIGN
} from '../../constants/tractors/TractorDetailConstants'
import { TractorService } from '../../services/tractors/TractorService'
import AssetVehicleInfoCard from '../assets/AssetVehicleInfoCard'
import DetailViewSection from '../sections/DetailViewSection'
import TractorOperatorAssignmentField from './TractorOperatorAssignmentField'

/**
 * "Basic Information" tab on the tractor detail view: identification,
 * status, freight type, plant + operator assignment, and VIN/make/model/year.
 */
function TractorBasicInfoSection({
    assignedOperator,
    canEditTractor,
    fetchOperatorsForModal,
    freight,
    getOperatorName,
    handleSave,
    lastUnassignedOperatorId,
    make,
    model,
    operators,
    originalValues,
    plantDisplayText,
    refreshOperators,
    setAssignedOperator,
    setFreight,
    setLastUnassignedOperatorId,
    setMake,
    setMessage,
    setModel,
    setShowOperatorModal,
    setShowPlantModal,
    setStatus,
    setTractor,
    setTruckNumber,
    setVin,
    setYear,
    showOperatorModal,
    status,
    tractorId,
    truckNumber,
    vin,
    year
}) {
    /** Leaving Active for a status with no operator unassigns the operator and saves both at once.
     *  Other status changes wait for the normal save. */
    async function handleStatusChange(event) {
        const newStatus = event.target.value
        const isForcedUnassignTransition =
            assignedOperator &&
            originalValues.status === 'Active' &&
            TRACTOR_STATUSES_FORCING_UNASSIGN.includes(newStatus)

        if (!isForcedUnassignTransition) {
            setStatus(newStatus)
            return
        }
        await handleSave({ assignedOperator: null, status: newStatus })
        setStatus(newStatus)
        setAssignedOperator(null)
        setLastUnassignedOperatorId(assignedOperator)
        setMessage('Status changed and operator unassigned')
        setTimeout(() => setMessage(''), 3000)
        await refreshOperators()
        await fetchOperatorsForModal()
        const updatedTractor = await TractorService.fetchTractorById(tractorId)
        setTractor(updatedTractor)
    }

    return (
        <DetailViewSection.Section id="basic" title="Basic Information" icon="fas fa-truck">
            <DetailViewSection.Card title="Truck Details">
                <div className="form-group">
                    <label htmlFor="record-number">Truck Number</label>
                    <input
                        id="record-number"
                        type="text"
                        value={truckNumber}
                        onChange={(e) => setTruckNumber(e.target.value)}
                        className="form-control"
                        readOnly={!canEditTractor}
                    />
                </div>
                <div className="form-group">
                    <label htmlFor="record-status">Status</label>
                    <select
                        id="record-status"
                        value={status}
                        onChange={handleStatusChange}
                        disabled={!canEditTractor}
                        className={DETAIL_SELECT_CLS}
                    >
                        <option value="">Select Status</option>
                        <option value="Active" disabled={!assignedOperator}>
                            Active{!assignedOperator ? ' (Cannot set without an operator assigned)' : ''}
                        </option>
                        <option value="Spare">Spare</option>
                        <option value="In Shop">In Shop</option>
                        <option value="Retired">Retired</option>
                    </select>
                </div>
                <div className="form-group">
                    <label htmlFor="record-freight">Freight</label>
                    <select
                        id="record-freight"
                        value={freight}
                        onChange={(e) => setFreight(e.target.value)}
                        disabled={!canEditTractor}
                        className={DETAIL_SELECT_CLS}
                    >
                        <option value="">Select Freight</option>
                        {TRACTOR_FREIGHT_TYPES.map((type) => (
                            <option key={type} value={type}>
                                {type}
                            </option>
                        ))}
                    </select>
                </div>
            </DetailViewSection.Card>
            <TractorOperatorAssignmentField
                assignedOperator={assignedOperator}
                canEditTractor={canEditTractor}
                fetchOperatorsForModal={fetchOperatorsForModal}
                getOperatorName={getOperatorName}
                handleSave={handleSave}
                lastUnassignedOperatorId={lastUnassignedOperatorId}
                operators={operators}
                plantDisplayText={plantDisplayText}
                refreshOperators={refreshOperators}
                setAssignedOperator={setAssignedOperator}
                setLastUnassignedOperatorId={setLastUnassignedOperatorId}
                setMessage={setMessage}
                setShowOperatorModal={setShowOperatorModal}
                setShowPlantModal={setShowPlantModal}
                setStatus={setStatus}
                setTractor={setTractor}
                showOperatorModal={showOperatorModal}
                tractorId={tractorId}
            />
            <AssetVehicleInfoCard
                canEdit={canEditTractor}
                make={make}
                model={model}
                setMake={setMake}
                setModel={setModel}
                setVin={setVin}
                setYear={setYear}
                vin={vin}
                year={year}
            />
        </DetailViewSection.Section>
    )
}

export default TractorBasicInfoSection
