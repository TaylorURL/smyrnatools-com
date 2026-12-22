/** Returns the namespace prefix of a permission node (e.g. "reports.qc" → "reports"). */
export const getNamespace = (perm) => {
    const dot = perm.indexOf('.')
    return dot > 0 ? perm.substring(0, dot) : perm
}

export const NAMESPACE_ICONS = {
    dashboard: 'fa-tachometer-alt',
    equipment: 'fa-truck',
    managers: 'fa-user-tie',
    mixers: 'fa-blender',
    operators: 'fa-hard-hat',
    plants: 'fa-industry',
    regions: 'fa-map-marked-alt',
    reports: 'fa-chart-bar',
    roles: 'fa-shield-alt',
    system: 'fa-cog',
    tractors: 'fa-truck-monster',
    trailers: 'fa-trailer',
    users: 'fa-users'
}
