import React, { useCallback, useEffect, useState } from 'react'

import RecordFooterActions from '../../components/sections/detail-view/RecordFooterActions'
import DetailViewSection from '../../components/sections/DetailViewSection'
import { useAuth } from '../../hooks/auth/useAuth'
import { useManagerFilteredPlants } from '../../hooks/managers/useManagerFilteredPlants'
import { useManagerRegionPlantCodes } from '../../hooks/managers/useManagerRegionPlantCodes'
import { usePlants } from '../../hooks/plants/usePlants'
import { usePreferences } from '../../hooks/preferences/usePreferences'
import { useAvailableRoles } from '../../hooks/roles/useAvailableRoles'
import { useCurrentUserRoleWeight } from '../../hooks/roles/useCurrentUserRoleWeight'
import { Database } from '../../services/database/DatabaseService'
import { fetchManagerRecord } from '../../services/managers/ManagerDetailService'
import APIService from '../../services/network/APIService'
import { UserService } from '../../services/users/UserService'
import { PASSWORD_REQUIREMENT, ValidationUtility } from '../../utils/validations/ValidationUtility'
import ManagerAssignmentCard from './detail/ManagerAssignmentCard'
import ManagerBasicInfoCard from './detail/ManagerBasicInfoCard'
import ManagerDetailModals from './detail/ManagerDetailModals'
import ManagerReadOnlyBanner from './detail/ManagerReadOnlyBanner'
import ManagerSecuritySection from './detail/ManagerSecuritySection'

/** View and edit one manager, including a password reset. Only managers with a lower role weight can be
 *  edited, unless the user's weight is over 75. */
function ManagerDetailView({ managerId, onClose }) {
    const { preferences } = usePreferences()
    const { user } = useAuth()
    const [manager, setManager] = useState(null)
    const { plants, fetchPlants } = usePlants()
    const { availableRoles, fetchRoles } = useAvailableRoles()
    const [isLoading, setIsLoading] = useState(true)
    const [isSaving, setIsSaving] = useState(false)
    const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false)
    const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
    const [message, setMessage] = useState('')
    const [originalValues, setOriginalValues] = useState({})
    const [isReadOnly, setIsReadOnly] = useState(false)
    const { currentUserRoleWeight, fetchCurrentUserRole } = useCurrentUserRoleWeight(user?.id)
    const [firstName, setFirstName] = useState('')
    const [lastName, setLastName] = useState('')
    const [email, setEmail] = useState('')
    const [plantCode, setPlantCode] = useState('')
    const [additionalPlants, setAdditionalPlants] = useState([])
    const [roleName, setRoleName] = useState('')
    const [password, setPassword] = useState('')
    const [passwordError, setPasswordError] = useState('')
    const [showPasswordField, setShowPasswordField] = useState(false)
    const [showPlantModal, setShowPlantModal] = useState(false)
    const [showAdditionalPlantsModal, setShowAdditionalPlantsModal] = useState(false)
    const [canEditManager, setCanEditManager] = useState(false)
    const [canDeleteManager, setCanDeleteManager] = useState(false)

    useEffect(() => {
        document.body.classList.add('in-detail-view')
        return () => document.body.classList.remove('in-detail-view')
    }, [])

    useEffect(() => {
        if (!user?.id) {
            setCanDeleteManager(false)
            return
        }
        let cancelled = false
        UserService.getUserRoles(user.id)
            .then((roles) => {
                if (!cancelled) setCanDeleteManager(roles.some((role) => role?.name === 'IT Access'))
            })
            .catch(() => {
                if (!cancelled) setCanDeleteManager(false)
            })
        return () => {
            cancelled = true
        }
    }, [user?.id])

    const fetchManagerDetails = useCallback(
        async function fetchManagerDetails() {
            setIsLoading(true)
            try {
                const managerData = await fetchManagerRecord(managerId)
                setManager(managerData)
                setFirstName(managerData.firstName)
                setLastName(managerData.lastName)
                setEmail(managerData.email)
                setPlantCode(managerData.plantCode)
                setAdditionalPlants(managerData.additionalAssignedPlants)
                setRoleName(managerData.roleName)
                setOriginalValues({
                    additionalPlants: managerData.additionalAssignedPlants,
                    email: managerData.email,
                    firstName: managerData.firstName,
                    lastName: managerData.lastName,
                    plantCode: managerData.plantCode,
                    roleName: managerData.roleName
                })
                setHasUnsavedChanges(false)
            } catch (error) {
                console.error('Error fetching manager details:', error)
                setMessage('Error fetching manager details')
                setTimeout(() => setMessage(''), 3000)
            } finally {
                setIsLoading(false)
            }
        },
        [managerId]
    )

    useEffect(() => {
        if (managerId) {
            Promise.all([fetchManagerDetails(), fetchPlants(), fetchRoles(), fetchCurrentUserRole()]).catch(() => {})
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [managerId, fetchCurrentUserRole, fetchManagerDetails])

    useEffect(() => {
        if (!manager || isLoading) return
        const additionalPlantsChanged =
            JSON.stringify([...(additionalPlants || [])].sort()) !==
            JSON.stringify([...(originalValues.additionalPlants || [])].sort())
        const hasChanges =
            firstName !== originalValues.firstName ||
            lastName !== originalValues.lastName ||
            email !== originalValues.email ||
            plantCode !== originalValues.plantCode ||
            roleName !== originalValues.roleName ||
            additionalPlantsChanged ||
            (showPasswordField && password)
        setHasUnsavedChanges(hasChanges)
    }, [
        firstName,
        lastName,
        email,
        plantCode,
        roleName,
        additionalPlants,
        password,
        showPasswordField,
        originalValues,
        isLoading,
        manager
    ])

    // Enforce read-only mode unless the current user outranks this manager (or has weight > 75).
    useEffect(() => {
        if (!manager) return
        const canEditAny = currentUserRoleWeight > 75
        const canEditByWeight = currentUserRoleWeight > (manager.roleWeight || 0)
        setIsReadOnly(!(canEditAny || canEditByWeight))
    }, [manager, currentUserRoleWeight])

    // Re-assert the manager's role once both roles and manager data are available.
    useEffect(() => {
        if (!manager?.roleName || !availableRoles.length) return
        const matchingRole = availableRoles.find((r) => r.name === manager.roleName)
        if (matchingRole && roleName !== manager.roleName && roleName === originalValues.roleName) {
            setRoleName(manager.roleName)
        }
    }, [availableRoles, manager, roleName, originalValues.roleName])

    const regionPlantCodes = useManagerRegionPlantCodes(preferences.selectedRegion?.code, plantCode, setPlantCode)
    const filteredPlants = useManagerFilteredPlants(plants, regionPlantCodes, preferences.selectedRegion?.type)

    /** Saves the manager. Returns true only if everything was saved. */
    async function handleSave() {
        if (isReadOnly) return false
        if (!manager?.id) {
            setMessage('Error: Cannot save manager with undefined ID')
            setTimeout(() => setMessage(''), 5000)
            return false
        }
        if (!plantCode || !plantCode.trim()) {
            setMessage('Plant must be assigned before saving.')
            return false
        }
        const changingPassword = Boolean(showPasswordField && password)
        /* Check the password before saving anything. The profile saves first, so a weak password
         * caught later would leave a half-saved record. */
        if (changingPassword && (await ValidationUtility.passwordStrength(password)) === 'weak') {
            setPasswordError(`That password is too weak. ${PASSWORD_REQUIREMENT}`)
            return false
        }
        setPasswordError('')
        setIsSaving(true)
        /* Tracks whether the profile write has committed, so a later failure is
         * reported as the partial save it is rather than as a total one. */
        let detailsSaved = false
        try {
            const { data: checkManager, error: checkError } = await Database.from('users_profiles')
                .select('id')
                .eq('id', manager.id)
                .single()
            // Only "no row" (PGRST116) means the manager is gone; show any other error as itself.
            if (checkError && checkError.code !== 'PGRST116') throw checkError
            if (!checkManager) throw new Error(`Manager with ID ${manager.id} not found`)
            const selectedRole = availableRoles.find((role) => role.name === roleName)
            if (!selectedRole) throw new Error(`Role '${roleName}' not found in available roles.`)
            // Only what was edited here is sent, so a page opened earlier can't put back someone else's change.
            const edited = (value, field) => (value === originalValues[field] ? undefined : value)
            const isSamePlants =
                JSON.stringify([...additionalPlants].sort()) ===
                JSON.stringify([...(originalValues.additionalPlants || [])].sort())
            const profile = {
                additional_assigned_plants: isSamePlants
                    ? undefined
                    : additionalPlants.length
                      ? additionalPlants
                      : null,
                first_name: edited(firstName, 'firstName'),
                last_name: edited(lastName, 'lastName'),
                plant_code: edited(plantCode, 'plantCode')
            }
            await UserService.updateManager(managerId, {
                email: edited(email, 'email'),
                profile: Object.values(profile).some((value) => value !== undefined) ? profile : undefined,
                roleId: roleName === originalValues.roleName ? undefined : selectedRole.id
            })
            detailsSaved = true
            if (changingPassword) {
                const { res: pwRes, json: pwJson } = await APIService.post('/auth-service/admin-update-password', {
                    password,
                    userId: managerId
                })
                if (!pwRes.ok) throw new Error(pwJson?.error || 'Failed to update password')
            }
            setMessage('Changes saved successfully!')
            setTimeout(() => setMessage(''), 3000)
            setOriginalValues({ additionalPlants, email, firstName, lastName, plantCode, roleName })
            setHasUnsavedChanges(false)
            setShowPasswordField(false)
            setPassword('')
            await fetchManagerDetails()
            return true
        } catch (error) {
            console.error('Error saving manager:', error)
            const reason = error.message || 'Unknown error'
            if (detailsSaved) {
                /* The details saved but the password didn't: reload the record and say only the
                 * password failed. */
                setPasswordError(reason)
                setMessage(`Details saved. The password was not changed: ${reason}`)
                await fetchManagerDetails()
            } else {
                setMessage(`Error saving changes: ${reason}`)
            }
            setTimeout(() => setMessage(''), 5000)
            return false
        } finally {
            setIsSaving(false)
        }
    }

    async function handleDelete() {
        if (!manager) return
        if (!showDeleteConfirmation) {
            setShowDeleteConfirmation(true)
            return
        }
        try {
            await UserService.deleteManager(managerId)
            setMessage('Manager deleted successfully')
            setTimeout(() => onClose(), 1500)
        } catch {
            setMessage('Error deleting manager')
            setTimeout(() => setMessage(''), 5000)
        } finally {
            setShowDeleteConfirmation(false)
        }
    }

    /* Back saves first and stays on the page if the save fails, so the error stays visible. The
     * header's close button always leaves. */
    const handleBackClick = async () => {
        if (!isReadOnly && hasUnsavedChanges) {
            const saved = await handleSave()
            if (!saved) return
        }
        onClose()
    }

    const selectedPlantObj = plants.find((p) => p.plant_code === plantCode)
    const plantDisplayText = plantCode
        ? `(${selectedPlantObj?.plant_code || plantCode}) ${selectedPlantObj?.plant_name || ''}`
        : 'Select Plant'

    return (
        <DetailViewSection
            title={manager ? `${manager.firstName} ${manager.lastName || 'Manager Details'}` : 'Manager Details'}
            onClose={onClose}
            onBack={handleBackClick}
            isSaving={isSaving}
            message={message}
            itemAssignedPlant={manager?.plantCode}
            onCanEditChange={setCanEditManager}
            isLoading={isLoading}
            loadingMessage="Loading manager details..."
            notFound={!manager && !isLoading}
            notFoundMessage="Manager Not Found"
            notFoundDescription="Could not find the requested manager. They may have been deleted."
            footerActions={
                <RecordFooterActions
                    canDelete={canDeleteManager}
                    canSave={!isReadOnly && canEditManager}
                    isSaving={isSaving}
                    onDelete={() => setShowDeleteConfirmation(true)}
                    onSave={handleSave}
                />
            }
            showDeleteConfirmation={showDeleteConfirmation}
            onDeleteConfirm={handleDelete}
            onDeleteCancel={() => setShowDeleteConfirmation(false)}
            deleteTitle="Confirm Delete"
            deleteMessage={
                manager
                    ? `Are you sure you want to delete ${manager.firstName} ${manager.lastName}? This action cannot be undone.`
                    : 'Are you sure you want to delete this manager? This action cannot be undone.'
            }
            modals={
                <ManagerDetailModals
                    showPlantModal={showPlantModal}
                    onClosePlantModal={() => setShowPlantModal(false)}
                    filteredPlants={filteredPlants}
                    onSelectPlant={(code) => {
                        setPlantCode(code)
                        setShowPlantModal(false)
                    }}
                    showAdditionalPlantsModal={showAdditionalPlantsModal}
                    onCloseAdditionalPlantsModal={() => setShowAdditionalPlantsModal(false)}
                    additionalPlantOptions={filteredPlants.filter((p) => p.plant_code !== plantCode)}
                    onToggleAdditionalPlant={(code) =>
                        setAdditionalPlants((prev) =>
                            prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
                        )
                    }
                    additionalPlants={additionalPlants}
                />
            }
        >
            <DetailViewSection.Section id="basic" title="Manager Information" icon="fas fa-user">
                {(isReadOnly || !canEditManager) && <ManagerReadOnlyBanner />}
                <ManagerBasicInfoCard
                    firstName={firstName}
                    onFirstNameChange={setFirstName}
                    lastName={lastName}
                    onLastNameChange={setLastName}
                    email={email}
                    onEmailChange={setEmail}
                    isReadOnly={isReadOnly}
                    canEditManager={canEditManager}
                />
                <ManagerAssignmentCard
                    plantDisplayText={plantDisplayText}
                    onOpenPlantModal={() => setShowPlantModal(true)}
                    additionalPlants={additionalPlants}
                    onOpenAdditionalPlantsModal={() => setShowAdditionalPlantsModal(true)}
                    onRemoveAdditionalPlant={(code) => setAdditionalPlants((prev) => prev.filter((c) => c !== code))}
                    plants={plants}
                    roleName={roleName}
                    onRoleNameChange={setRoleName}
                    availableRoles={availableRoles}
                    isReadOnly={isReadOnly}
                    canEditManager={canEditManager}
                />
            </DetailViewSection.Section>
            {!isReadOnly && canEditManager && (
                <ManagerSecuritySection
                    showPasswordField={showPasswordField}
                    onShowPasswordField={() => {
                        setPasswordError('')
                        setShowPasswordField(true)
                    }}
                    password={password}
                    passwordError={passwordError}
                    onPasswordChange={(value) => {
                        setPassword(value)
                        setPasswordError('')
                    }}
                    onCancelPasswordChange={() => {
                        setShowPasswordField(false)
                        setPassword('')
                        setPasswordError('')
                    }}
                />
            )}
        </DetailViewSection>
    )
}

export default ManagerDetailView
