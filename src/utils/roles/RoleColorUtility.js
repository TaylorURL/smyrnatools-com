/** Theme colour by role weight: bold for IT and executives, the brand colour for line roles, and
 *  neutral for entry and inactive roles. In dark the brand colour is mixed with white, as the
 *  accent dot in `Badge` is, so a dark accent still shows. */
const COLOR_BY_TIER = {
    admin: 'var(--status-danger)',
    entry: 'var(--status-spare)',
    executive: 'var(--status-warning)',
    field: 'var(--status-active)',
    inactive: 'var(--text-tertiary)',
    manager: 'light-dark(var(--accent), color-mix(in srgb, var(--accent) 55%, white))',
    specialist: 'var(--status-shop)'
}

function tierForWeight(weight) {
    const numericWeight = Number(weight) || 0
    if (numericWeight >= 1000) return 'admin'
    if (numericWeight >= 70) return 'executive'
    if (numericWeight >= 40) return 'manager'
    if (numericWeight >= 25) return 'specialist'
    if (numericWeight >= 5) return 'field'
    if (numericWeight >= 1) return 'entry'
    return 'inactive'
}

/** The role colour for anything with `weight` (a role) or `roleWeight` (a manager or user). */
export function getRoleColor(roleOrEntity) {
    const weight = roleOrEntity?.weight ?? roleOrEntity?.roleWeight
    return COLOR_BY_TIER[tierForWeight(weight)]
}
