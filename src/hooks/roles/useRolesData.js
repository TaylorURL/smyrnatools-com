import { useCallback, useRef, useState } from 'react'

import { UserService } from '../../services/users/UserService'

async function assertITAccess() {
    const user = await UserService.getCurrentUser()
    if (!user?.id) throw new Error('Not authenticated')
    const roles = await UserService.getUserRoles(user.id)
    if (!roles.some((r) => r.name === 'IT Access')) throw new Error('Unauthorized: IT Access required')
}
const PERMISSION_SEPARATOR = '\n'
const SUCCESS_MESSAGE_DURATION_MS = 3000
const EXTENDED_MESSAGE_DURATION_MS = 5000
const parsePermissionsText = (text) =>
    [
        ...new Set(
            text
                .split(PERMISSION_SEPARATOR)
                .map((p) => p.trim())
                .filter(Boolean)
        )
    ].sort((a, b) => a.localeCompare(b))
const sortPermissions = (permissions) => [...permissions].sort((a, b) => a.localeCompare(b))
const getPluralized = (count, singular, plural) => (count === 1 ? singular : plural)
/** The roles list and its changes (new role, weight, permissions). `hasITAccess` only shapes the
 *  page; each change checks the user's roles again first. */
export function useRolesData() {
    const [roles, setRoles] = useState([])
    const [isLoading, setIsLoading] = useState(true)
    const [hasITAccess, setHasITAccess] = useState(false)
    const [message, setMessage] = useState('')
    const [error, setError] = useState('')
    const messageTimerRef = useRef(null)
    const permissionSaveRef = useRef(Promise.resolve())
    const showMessage = useCallback((text, duration = SUCCESS_MESSAGE_DURATION_MS) => {
        setMessage(text)
        if (messageTimerRef.current) clearTimeout(messageTimerRef.current)
        messageTimerRef.current = setTimeout(() => setMessage(''), duration)
    }, [])
    const loadData = useCallback(async () => {
        setIsLoading(true)
        setError('')
        try {
            const user = await UserService.getCurrentUser()
            if (!user?.id) {
                setError('Unable to authenticate user')
                return
            }
            const userRoles = await UserService.getUserRoles(user.id)
            setHasITAccess(userRoles.some((role) => role.name === 'IT Access'))
            const allRoles = await UserService.getAllRoles()
            setRoles(allRoles.sort((a, b) => (b.weight || 0) - (a.weight || 0)))
        } catch (err) {
            setError('Failed to load roles. Please try again.')
        } finally {
            setIsLoading(false)
        }
    }, [])
    /** Adds and removes permissions on the role as it is saved now, one save at a time, since the list on the page
     *  may be older than another save. Resolves to whether anything changed. */
    const changePermissions = useCallback(
        (roleId, { add = [], remove = [] }) => {
            const save = permissionSaveRef.current.then(async () => {
                const savedRoles = await UserService.getAllRoles()
                const role = [...savedRoles, ...roles].find((r) => r.id === roleId)
                if (!role) return false
                const saved = Array.isArray(role.permissions) ? role.permissions : []
                const next = sortPermissions(
                    new Set([...saved.filter((permission) => !remove.includes(permission)), ...add])
                )
                if (JSON.stringify(sortPermissions(saved)) === JSON.stringify(next)) return false
                await UserService.updateRole(roleId, { permissions: next }, { add: [...add], remove: [...remove] })
                return true
            })
            permissionSaveRef.current = save.catch(() => {})
            return save
        },
        [roles]
    )

    /** `change` is `{ add, remove }`, lists of permissions. */
    const updateRolePermissions = useCallback(
        async (roleId, change) => {
            await assertITAccess()
            await changePermissions(roleId, change)
            UserService.clearCache()
            await loadData()
            showMessage('Permissions updated.')
        },
        [changePermissions, loadData, showMessage]
    )

    const updateRoleWeight = useCallback(
        async (roleId, weight) => {
            await assertITAccess()
            await UserService.updateRole(roleId, { weight })
            UserService.clearCache()
            await loadData()
            showMessage('Weight updated successfully')
        },
        [loadData, showMessage]
    )
    const createRole = useCallback(
        async (name, weight) => {
            await assertITAccess()
            await UserService.createRole(name.trim(), [], weight)
            UserService.clearCache()
            await loadData()
            showMessage(`Role "${name}" created successfully`)
        },
        [loadData, showMessage]
    )
    const bulkAddPermissions = useCallback(
        async (roleIds, permissionsText) => {
            await assertITAccess()
            const permissionsToAdd = parsePermissionsText(permissionsText)
            if (!permissionsToAdd.length) throw new Error('Please enter at least one permission node')
            let rolesModified = 0
            for (const roleId of roleIds) {
                if (await changePermissions(roleId, { add: permissionsToAdd })) rolesModified++
            }
            UserService.clearCache()
            await loadData()
            showMessage(
                `Successfully added ${permissionsToAdd.length} ${getPluralized(permissionsToAdd.length, 'permission', 'permissions')} to ${rolesModified} ${getPluralized(rolesModified, 'role', 'roles')}`,
                EXTENDED_MESSAGE_DURATION_MS
            )
        },
        [changePermissions, loadData, showMessage]
    )
    const removePermissionFromRole = useCallback(
        async (permission, roleId) => {
            await assertITAccess()
            const role = roles.find((r) => r.id === roleId)
            if (!role) return
            await changePermissions(roleId, { remove: [permission] })
            UserService.clearCache()
            await loadData()
            showMessage(`Successfully removed "${permission}" from "${role.name}"`)
        },
        [changePermissions, roles, loadData, showMessage]
    )
    const removePermissionFromAllRoles = useCallback(
        async (permission, affectedRoles) => {
            await assertITAccess()
            let rolesModified = 0
            for (const { role } of affectedRoles) {
                if (await changePermissions(role.id, { remove: [permission] })) rolesModified++
            }
            UserService.clearCache()
            await loadData()
            showMessage(
                `Successfully removed "${permission}" from ${rolesModified} ${getPluralized(rolesModified, 'role', 'roles')}`,
                EXTENDED_MESSAGE_DURATION_MS
            )
        },
        [changePermissions, loadData, showMessage]
    )
    return {
        bulkAddPermissions,
        createRole,
        error,
        hasITAccess,
        isLoading,
        loadData,
        message,
        removePermissionFromAllRoles,
        removePermissionFromRole,
        roles,
        setError,
        updateRolePermissions,
        updateRoleWeight
    }
}
