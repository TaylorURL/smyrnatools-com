import React from 'react'

import { TractorService } from '../../services/tractors/TractorService'
import AssetAssignmentCard from '../assets/AssetAssignmentCard'

/** The tractor's plant and operator card. Unassigning also sets the tractor to Spare; Undo
 *  restores both while `lastUnassignedOperatorId` is set and no new operator is picked. */
function TractorOperatorAssignmentField({
    assignedOperator,
    canEditTractor,
    fetchOperatorsForModal,
    getOperatorName,
    handleSave,
    lastUnassignedOperatorId,
    operators,
    plantDisplayText,
    refreshOperators,
    setAssignedOperator,
    setLastUnassignedOperatorId,
    setMessage,
    setShowOperatorModal,
    setShowPlantModal,
    setStatus,
    setTractor,
    showOperatorModal,
    tractorId
}) {
    const flashMessage = (text, ms = 3000) => {
        setMessage(text)
        setTimeout(() => setMessage(''), ms)
    }

    async function handleUnassign() {
        try {
            const prevOperator = assignedOperator
            const isSaved = await handleSave({
                assignedOperator: null,
                prevAssignedOperator: prevOperator,
                status: 'Spare'
            })
            if (!isSaved) return
            setAssignedOperator(null)
            setStatus('Spare')
            setLastUnassignedOperatorId(prevOperator)
            await refreshOperators()
            await fetchOperatorsForModal()
            const updatedTractor = await TractorService.fetchTractorById(tractorId)
            setTractor(updatedTractor)
            flashMessage('Operator unassigned and status set to Spare')
            // Reopen the picker on the next tick so it shows the refreshed list.
            if (showOperatorModal) {
                setShowOperatorModal(false)
                setTimeout(() => setShowOperatorModal(true), 0)
            }
        } catch {
            flashMessage('Error unassigning operator. Please try again.')
        }
    }

    async function handleUndoUnassign() {
        try {
            const isSaved = await handleSave({
                assignedOperator: lastUnassignedOperatorId,
                status: 'Active'
            })
            if (!isSaved) return
            setAssignedOperator(lastUnassignedOperatorId)
            setStatus('Active')
            setLastUnassignedOperatorId(null)
            await refreshOperators()
            await fetchOperatorsForModal()
            const updatedTractor = await TractorService.fetchTractorById(tractorId)
            setTractor(updatedTractor)
            flashMessage('Operator re-assigned and status set to Active')
        } catch {
            flashMessage('Error undoing unassign. Please try again.')
        }
    }

    return (
        <AssetAssignmentCard
            assigneeText={assignedOperator ? getOperatorName(assignedOperator, operators) : 'None (Click to Select)'}
            canEdit={canEditTractor}
            canUndo={Boolean(lastUnassignedOperatorId)}
            isAssigned={Boolean(assignedOperator)}
            noun="Operator"
            onOpenPicker={async () => {
                await fetchOperatorsForModal()
                setShowOperatorModal(true)
            }}
            onOpenPlantModal={() => setShowPlantModal(true)}
            onUnassign={handleUnassign}
            onUndo={handleUndoUnassign}
            plantDisplayText={plantDisplayText}
        />
    )
}

export default TractorOperatorAssignmentField
