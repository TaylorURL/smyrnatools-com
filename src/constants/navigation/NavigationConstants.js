/** Material Logistics sidebar items and the page each opens inside the app. */
export const MATERIAL_LOGISTICS_PAGES = {
    'Logistics Map': 'map',
    'Logistics Materials': 'coverage',
    'Logistics Overview': 'overview',
    'Logistics Plants': 'plants',
    'Logistics Routes': 'lanes',
    'Logistics Settings': 'settings',
    'Logistics Suppliers': 'suppliers',
    'Supplier Ranking': 'ranking'
}
/** Menu items visible only for Office-type regions. */
export const OFFICE_VISIBLE_ITEMS = [
    'Dashboard',
    'Managers',
    'Plants',
    'Regions',
    ...Object.keys(MATERIAL_LOGISTICS_PAGES)
]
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
    'Logistics Map': 'fa-map',
    'Logistics Materials': 'fa-th',
    'Logistics Overview': 'fa-chart-pie',
    'Logistics Plants': 'fa-industry',
    'Logistics Routes': 'fa-route',
    'Logistics Settings': 'fa-sliders-h',
    'Logistics Suppliers': 'fa-mountain',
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
    'Supplier Ranking': 'fa-list-ol',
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
    { id: 'Plants', permission: 'plants.view', text: 'Plants' },
    { id: 'Regions', permission: 'regions.view', text: 'Regions' },
    { id: 'Roles', permission: 'roles.view', text: 'Roles' },
    { id: 'Logistics Overview', permission: 'material_logistics.view', text: 'Overview' },
    { id: 'Supplier Ranking', permission: 'material_logistics.view', text: 'Supplier Ranking' },
    { id: 'Logistics Materials', permission: 'material_logistics.view', text: 'Coverage' },
    { id: 'Logistics Map', permission: 'material_logistics.view', text: 'Map' },
    { id: 'Logistics Routes', permission: 'material_logistics.view', text: 'Routes' },
    { id: 'Logistics Plants', permission: 'material_logistics.view', text: 'Plants' },
    { id: 'Logistics Suppliers', permission: 'material_logistics.view', text: 'Suppliers' },
    { id: 'Logistics Settings', permission: 'material_logistics.view', text: 'Settings' }
]

/** Navigation item IDs grouped under the "Assets" dropdown. */
export const ASSET_ITEMS = ['Mixers', 'Tractors', 'Trailers', 'Heavy Equipment', 'Pickup Trucks']
/** Navigation item IDs grouped under the "People" dropdown. */
export const PEOPLE_ITEMS = ['Operators', 'Managers']
/** Navigation item IDs grouped under the "Tools" dropdown. */
export const TOOLS_ITEMS = ['Dispatch']
/** Material Logistics pages in the sidebar, each mapped to its page inside the app. */
export const MATERIAL_LOGISTICS_ITEMS = [
    'Logistics Map',
    'Logistics Overview',
    'Supplier Ranking',
    'Logistics Materials',
    'Logistics Routes',
    'Logistics Plants',
    'Logistics Suppliers',
    'Logistics Settings'
]
/** Pages the phone's bottom bar may hold, in order; it shows the first few the user can open. */
export const PHONE_BAR_ITEMS = ['Dashboard', 'Dispatch', 'Mixers', 'Tractors', 'Managers', 'Plants', 'Operators']
/** Focus ring on the navy top bar, where the accent ring would not show. */
export const BAR_FOCUS =
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/[0.8]'
/** Navigation item IDs grouped under the "Admin" category (two-level mode). */
export const ADMIN_ITEMS = ['Plants', 'Regions', 'Roles']
