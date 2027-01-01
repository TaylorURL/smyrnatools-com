export const AUTH_FUNCTION = '/auth-service'

/** The brightest an accent color may be and still show on white. Brighter custom colors are
 *  darkened before saving. */
export const MAX_BRIGHTNESS_HEX = '#D6D6D6'
export const MAX_BRIGHTNESS_VALUE = 214

export const START_PAGE_OPTIONS = [
    { icon: 'fa-chart-pie', id: 'Dashboard' },
    { icon: 'fa-truck-moving', id: 'Mixers' },
    { icon: 'fa-truck', id: 'Tractors' },
    { icon: 'fa-trailer', id: 'Trailers' },
    { icon: 'fa-hard-hat', id: 'Operators' },
    { icon: 'fa-cogs', id: 'Heavy Equipment' },
    { icon: 'fa-truck-pickup', id: 'Pickup Trucks' }
]

/** Membership check for a user's stored start page; anything not in here falls
 *  back to Dashboard rather than landing on a view that no longer exists. */
export const VALID_START_PAGE_IDS = new Set(START_PAGE_OPTIONS.map((opt) => opt.id))

export const ACCENT_PRESETS = [
    { color: '#2A3163', name: 'Navy' },
    { color: '#709FFC', name: 'Sky' },
    { color: '#7f1d1d', name: 'Red' },
    { color: '#C34845', name: 'Brick' },
    { color: '#374151', name: 'Gray' },
    { color: '#0a0a0a', name: 'Black' }
]

export const ACCOUNT_TABS = [
    { icon: 'fa-user', id: 'profile', label: 'Profile' },
    { icon: 'fa-shield-halved', id: 'security', label: 'Security' },
    { icon: 'fa-sliders', id: 'preferences', label: 'Preferences' },
    { icon: 'fa-bell', id: 'notifications', label: 'Notifications' }
]

/** Side-nav anchors per tab. Each entry must match a `<section id>` rendered
 *  in the corresponding tab body. */
export const TAB_SECTIONS = {
    notifications: [
        { icon: 'fa-comments', id: 'messages', label: 'Messages' },
        { icon: 'fa-bell', id: 'notifications', label: 'Email Notifications' }
    ],
    preferences: [
        { icon: 'fa-rocket', id: 'startpage', label: 'Start Page' },
        { icon: 'fa-palette', id: 'appearance', label: 'Appearance' },
        { icon: 'fa-bars', id: 'navigation', label: 'Navigation' },
        { icon: 'fa-graduation-cap', id: 'tutorials', label: 'Tutorials' },
        { icon: 'fa-database', id: 'cache', label: 'Cache' }
    ],
    profile: [
        { icon: 'fa-id-card', id: 'identity', label: 'Identity' },
        { icon: 'fa-building', id: 'scope', label: 'Scope' }
    ],
    security: [
        { icon: 'fa-key', id: 'password', label: 'Password' },
        { icon: 'fa-laptop', id: 'sessions', label: 'Sessions' }
    ]
}
