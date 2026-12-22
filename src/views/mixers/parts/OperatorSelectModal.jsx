import React from 'react'

import AssetAssigneeModal from '../../../components/assets/AssetAssigneeModal'
import AssetNotice from '../../../components/assets/AssetNotice'

/** Picks an operator from the asset's plant. Those on another active asset count as assigned. */
function OperatorSelectModal({
    isOpen,
    onClose,
    onSelect,
    currentValue,
    assets = [],
    assetLabel = 'asset',
    assignedPlant = '',
    readOnly = false,
    operators,
    onRefresh
}) {
    /** Returns true if the operator is already assigned to an active asset (prevents double-assignment). */
    function isOperatorAssigned(operatorId) {
        if (!operatorId || operatorId === '0' || !Array.isArray(assets)) return false
        return assets.some((asset) => asset.assignedOperator === operatorId && asset.status === 'Active')
    }
    const items = (operators || [])
        .filter((operator) => operator.employeeId === currentValue || operator.plantCode === assignedPlant)
        .map((operator) => {
            const assigned = isOperatorAssigned(operator.employeeId)
            const isInactive = operator.status !== 'Active'
            return {
                aside: operator.smyrnaId && (
                    <span className="font-mono text-xs tabular-nums text-text-secondary">{operator.smyrnaId}</span>
                ),
                assigned,
                busy: assigned || isInactive,
                detail: [
                    operator.position || 'No position',
                    operator.plantCode && `Plant ${operator.plantCode}`,
                    isInactive && operator.status,
                    assigned && !isInactive && 'Already assigned'
                ]
                    .filter(Boolean)
                    .join(' · '),
                id: operator.employeeId,
                searchKeys: [operator.name, operator.smyrnaId, operator.employeeId],
                sortKey: operator.name,
                title: operator.name
            }
        })
    return (
        <AssetAssigneeModal
            assignedPlant={assignedPlant}
            currentValue={currentValue}
            emptyAction={
                <a href="/operators/add" className="btn-primary no-underline" target="_blank" rel="noopener noreferrer">
                    <i className="fas fa-plus text-[12px]" aria-hidden="true" />
                    Add operator
                </a>
            }
            emptyIcon="fa-user"
            emptyText={
                assignedPlant ? 'Add operators with this plant code in the Operators section.' : 'Select a plant first.'
            }
            emptyTitle={assignedPlant ? `No operators found at plant ${assignedPlant}` : 'No plant selected'}
            isOpen={isOpen}
            items={items}
            notice={
                !assignedPlant && (
                    <AssetNotice>No plant selected. Give this {assetLabel} a plant to see its operators.</AssetNotice>
                )
            }
            noun="operator"
            onClose={onClose}
            onRefresh={onRefresh}
            onSelect={onSelect}
            readOnly={readOnly}
        />
    )
}
export default OperatorSelectModal
