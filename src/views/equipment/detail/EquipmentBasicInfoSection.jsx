import React from 'react'

import AssetVehicleInfoCard from '../../../components/assets/AssetVehicleInfoCard'
import DetailViewSection from '../../../components/sections/DetailViewSection'
import { EQUIPMENT_TYPE_OPTIONS, STATUS_OPTIONS } from '../../../constants/equipment/EquipmentTypeConstants'
import { DETAIL_SELECT_CLS } from '../../../constants/sections/DetailFormConstants'
import { detailFieldButtonCls } from '../../../utils/sections/DetailFormUtility'

/** The top two cards of equipment details: location and condition, then make, model and year.
 *  `canEditEquipment` turns editing on or off. */
export default function EquipmentBasicInfoSection({
    canEditEquipment,
    equipmentType,
    identifyingNumber,
    make,
    model,
    plantDisplayText,
    setEquipmentType,
    setIdentifyingNumber,
    setMake,
    setModel,
    setShowPlantModal,
    setStatus,
    setYear,
    status,
    year
}) {
    return (
        <DetailViewSection.Section id="basic" title="Basic Information" icon="fas fa-cog">
            <DetailViewSection.Card title="Equipment Details">
                <div className="form-group">
                    <label htmlFor="record-number">Identifying Number</label>
                    <input
                        id="record-number"
                        type="text"
                        inputMode="numeric"
                        value={identifyingNumber}
                        onChange={(e) => setIdentifyingNumber(e.target.value)}
                        className="form-control"
                        readOnly={!canEditEquipment}
                    />
                </div>
                <div className="form-group">
                    <label htmlFor="record-status">Status</label>
                    <select
                        id="record-status"
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
                        disabled={!canEditEquipment}
                        className={DETAIL_SELECT_CLS}
                    >
                        <option value="">Select Status</option>
                        {STATUS_OPTIONS.map((option) => (
                            <option key={option} value={option}>
                                {option}
                            </option>
                        ))}
                    </select>
                </div>
                <div className="form-group">
                    <label id="record-plant-label">Assigned Plant</label>
                    <button
                        type="button"
                        id="record-plant"
                        aria-labelledby="record-plant-label record-plant"
                        className={detailFieldButtonCls(!canEditEquipment)}
                        onClick={() => canEditEquipment && setShowPlantModal(true)}
                        disabled={!canEditEquipment}
                    >
                        <span className="block truncate">{plantDisplayText}</span>
                    </button>
                </div>
                <div className="form-group">
                    <label htmlFor="record-type">Equipment Type</label>
                    <select
                        id="record-type"
                        value={equipmentType}
                        onChange={(e) => setEquipmentType(e.target.value)}
                        disabled={!canEditEquipment}
                        className={DETAIL_SELECT_CLS}
                    >
                        <option value="">Select Type</option>
                        {EQUIPMENT_TYPE_OPTIONS.map((option) => (
                            <option key={option} value={option}>
                                {option}
                            </option>
                        ))}
                    </select>
                </div>
            </DetailViewSection.Card>
            <AssetVehicleInfoCard
                canEdit={canEditEquipment}
                make={make}
                model={model}
                setMake={setMake}
                setModel={setModel}
                setYear={setYear}
                title="Equipment Specifications"
                year={year}
            />
        </DetailViewSection.Section>
    )
}
