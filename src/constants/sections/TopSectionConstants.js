export const BADGE_PILL_TINTS = {
    Active: 'var(--status-active)',
    Aggregate: '#d97706',
    Concrete: '#2563eb',
    'Due Soon': '#d97706',
    Elevated: '#d97706',
    'In Shop': 'var(--status-shop)',
    Namespaces: '#0891b2',
    OK: '#16a34a',
    Office: '#7c3aed',
    Overdue: '#dc2626',
    Permissions: '#0d9488',
    Roles: '#475569',
    Spare: 'var(--status-spare)',
    Total: '#475569',
    'Unassigned Operators': 'var(--status-warning)'
}

/** Every toolbar field: 36px tall, 4px corners. */
export const CONTROL =
    'h-9 rounded-[4px] border border-border-medium bg-bg-primary text-[13px] text-text-primary transition-colors duration-150 focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent'

/** The one card grid, on the page's own side margins. */
export const CARD_GRID = 'grid grid-cols-[repeat(auto-fill,minmax(272px,1fr))] gap-4 px-4 pb-6 md:px-6'

/** The docked comments and issues panel. Below this width it would squeeze the table, so lists
 *  open a dialog instead. */
export const SIDE_PANEL_MIN_WIDTH = 1800
export const SIDE_PANEL =
    'sticky top-[var(--sticky-cover-height,0px)] flex h-[calc(100dvh-var(--topbar-height,0px)-var(--sticky-cover-height,0px)-12px)] w-[440px] shrink-0 flex-col self-start'
