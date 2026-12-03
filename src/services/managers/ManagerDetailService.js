import { Database } from '../database/DatabaseService'

/**
 * Bulk-fetches the manager's profile, auth row, and permission/role rows.
 * Composes them into a normalized manager object the view consumes.
 */
export async function fetchManagerRecord(managerId) {
    const [
        { data: userData, error: userError },
        { data: profileData, error: profileError },
        { data: permissionData, error: permissionError }
    ] = await Promise.all([
        Database.from('users').select('id, email').eq('id', managerId).single(),
        Database.from('users_profiles').select('*').eq('id', managerId).single(),
        Database.from('users_permissions').select('role_id').eq('user_id', managerId).single()
    ])
    if (userError) throw userError
    if (profileError) throw profileError
    if (permissionError && permissionError.code !== 'PGRST116') throw permissionError
    let rName = 'User',
        roleId = null,
        roleWeight = 0
    if (permissionData?.role_id) {
        const { data: roleData, error: roleError } = await Database.from('users_roles')
            .select('name, id, weight')
            .eq('id', permissionData.role_id)
            .single()
        if (!roleError && roleData) {
            rName = roleData.name
            roleId = roleData.id
            roleWeight = roleData.weight || 0
        }
    }
    const additionalAssignedPlants = Array.isArray(profileData.additional_assigned_plants)
        ? profileData.additional_assigned_plants
        : []
    return {
        additionalAssignedPlants,
        createdAt: profileData.created_at,
        email: userData.email,
        firstName: profileData.first_name,
        id: managerId,
        lastName: profileData.last_name,
        plantCode: profileData.plant_code,
        roleId,
        roleName: rName,
        roleWeight,
        updatedAt: profileData.updated_at
    }
}
