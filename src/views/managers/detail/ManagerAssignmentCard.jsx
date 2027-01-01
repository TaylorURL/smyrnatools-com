import React from 'react'

import Badge from '../../../components/badges/Badge'
import DetailViewSection from '../../../components/sections/DetailViewSection'
import { DETAIL_SELECT_CLS } from '../../../constants/sections/DetailFormConstants'
import { detailFieldButtonCls } from '../../../utils/sections/DetailFormUtility'

/** A manager's main plant, other plants and role. Until roles load, the role menu shows only the
 *  current role. */
export default function ManagerAssignmentCard({
    plantDisplayText,
    onOpenPlantModal,
    additionalPlants,
    onOpenAdditionalPlantsModal,
    onRemoveAdditionalPlant,
    plants,
    roleName,
    onRoleNameChange,
    availableRoles,
    isReadOnly,
    canEditManager
}) {
    const readOnly = isReadOnly || !canEditManager
    return (
        <DetailViewSection.Card title="Assignment" icon="fas fa-building">
            <div className="form-group">
                <label>Plant</label>
                <button
                    type="button"
                    className={detailFieldButtonCls(readOnly)}
                    onClick={() => !readOnly && onOpenPlantModal()}
                    disabled={readOnly}
                >
                    <span className="block truncate">{plantDisplayText}</span>
                </button>
            </div>
            <div className="form-group">
                <label htmlFor="manager-role">Role</label>
                <select
                    id="manager-role"
                    value={roleName}
                    onChange={(e) => onRoleNameChange(e.target.value)}
                    className={DETAIL_SELECT_CLS}
                    disabled={readOnly || !availableRoles.length || !roleName}
                >
                    {!availableRoles.length || !roleName ? (
                        <option value={roleName}>{roleName || 'Loading...'}</option>
                    ) : (
                        availableRoles.map((role) => (
                            <option key={role.id} value={role.name}>
                                {role.name}
                            </option>
                        ))
                    )}
                </select>
            </div>
            <div className="form-group col-span-full">
                <label>Additional Plants</label>
                <button
                    type="button"
                    className={detailFieldButtonCls(readOnly)}
                    onClick={() => !readOnly && onOpenAdditionalPlantsModal()}
                    disabled={readOnly}
                >
                    <span className="block truncate">
                        {additionalPlants.length
                            ? additionalPlants
                                  .map((code) => {
                                      const p = plants.find((pl) => pl.plant_code === code)
                                      return `(${code}) ${p?.plant_name || ''}`
                                  })
                                  .join(', ')
                            : 'No additional plants'}
                    </span>
                </button>
                {additionalPlants.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                        {additionalPlants.map((code) => {
                            const p = plants.find((pl) => pl.plant_code === code)
                            return (
                                <Badge
                                    key={code}
                                    tone="accent"
                                    size="md"
                                    shape="pill"
                                    weight="medium"
                                    uppercase={false}
                                    removable={!readOnly}
                                    onRemove={() => onRemoveAdditionalPlant(code)}
                                >
                                    ({code}) {p?.plant_name || ''}
                                </Badge>
                            )
                        })}
                    </div>
                )}
            </div>
        </DetailViewSection.Card>
    )
}
