/** Menu items visible only for Office-type regions. */
export const OFFICE_VISIBLE_ITEMS = ['Dashboard', 'Managers', 'Material Logistics', 'Plants', 'Regions']
/** Menu items hidden for Aggregate-type regions. */
export const AGGREGATE_HIDDEN_ITEMS = ['Dispatch', 'Mixers', 'Plants', 'Regions']
/** Menu items hidden for every region type without its own list. */
export const DEFAULT_HIDDEN_ITEMS = ['Plants', 'Regions']
/** Items exclusively available to Office regions. */
export const OFFICE_ONLY_ITEMS = ['Roles']
/** Items visible only to users holding the IT Access role, regardless of permission. */
export const IT_ACCESS_ONLY_ITEMS = []
/** Role name that grants access to IT-restricted navigation items. */
export const IT_ACCESS_ROLE_NAME = 'IT Access'

/** FontAwesome icon class mapping for each navigation item ID. */
export const ICONS = {
    Assets: 'fa-truck',
    Dashboard: 'fa-tachometer-alt',
    Dispatch: 'fa-satellite-dish',
    'Heavy Equipment': 'fa-snowplow',
    Logout: 'fa-sign-out-alt',
    Managers: 'fa-user-tie',
    'Material Logistics': 'fa-route',
    Mixers: 'fa-truck',
    MyAccount: 'fa-user',
    Notifications: 'fa-envelope',
    Operators: 'fa-users',
    People: 'fa-users',
    'Pickup Trucks': 'fa-truck-pickup',
    Plants: 'fa-industry',
    Regions: 'fa-map-marker-alt',
    Roles: 'fa-lock',
    Tools: 'fa-toolbox',
    Tractors: 'fa-tractor',
    Trailers: 'fa-trailer'
}

/** Permission-gated menu item definitions for the primary navigation. */
export const MENU_ITEMS = [
    { id: 'Dashboard', permission: 'dashboard.view', text: 'Dashboard' },
    { id: 'Dispatch', permission: 'mixers.view', text: 'Dispatch' },
    { id: 'Mixers', permission: 'mixers.view', text: 'Mixers' },
    { id: 'Tractors', permission: 'tractors.view', text: 'Tractors' },
    { id: 'Trailers', permission: 'trailers.view', text: 'Trailers' },
    { id: 'Heavy Equipment', permission: 'equipment.view', text: 'Heavy Equipment' },
    { id: 'Pickup Trucks', permission: 'pickup_trucks.view', text: 'Pickup Trucks' },
    { id: 'Operators', permission: 'operators.view', text: 'Operators' },
    { id: 'Managers', permission: 'managers.view', text: 'Managers' },
    { id: 'Material Logistics', permission: 'dashboard.view', text: 'Material Logistics' },
    { id: 'Plants', permission: 'plants.view', text: 'Plants' },
    { id: 'Regions', permission: 'regions.view', text: 'Regions' },
    { id: 'Roles', permission: 'roles.view', text: 'Roles' }
]

/** Navigation item IDs grouped under the "Assets" dropdown. */
export const ASSET_ITEMS = ['Dispatch', 'Mixers', 'Tractors', 'Trailers', 'Heavy Equipment', 'Pickup Trucks']
/** Navigation item IDs grouped under the "People" dropdown. */
export const PEOPLE_ITEMS = ['Operators', 'Managers']
/** Navigation item IDs grouped under the "Tools" dropdown. */
export const TOOLS_ITEMS = ['Material Logistics']
/** Navigation item IDs grouped under the "Admin" category (two-level mode). */
export const ADMIN_ITEMS = ['Plants', 'Regions', 'Roles']
