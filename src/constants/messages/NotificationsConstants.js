export const SECTION_LABEL_CLASS = 'text-[12px] font-medium'

export const ATTACHMENT_ICONS = {
    equipment: 'fas fa-snowplow',
    issue: 'fas fa-exclamation-triangle',
    mixer: 'fas fa-truck-moving',
    pickup_truck: 'fas fa-truck-pickup',
    tractor: 'fas fa-truck',
    trailer: 'fas fa-trailer'
}

/** Maps message attachment types to EmbeddedViewModal view keys. */
export const ATTACHMENT_VIEW_MAP = {
    equipment: 'equipment',
    mixer: 'mixers',
    pickup_truck: 'tractors',
    tractor: 'tractors',
    trailer: 'trailers'
}

/** Maps issue meta.itemType (capitalized) to embedded view keys. */
export const ITEM_TYPE_VIEW_MAP = {
    Equipment: 'equipment',
    Mixer: 'mixers',
    Tractor: 'tractors',
    Trailer: 'trailers'
}

/** Kept short on purpose: Pinned, Unread and All. */
export const FILTER_PILLS = [
    { icon: 'fa-inbox', id: 'all', label: 'All' },
    { icon: 'fa-bell', id: 'unread', label: 'Unread' },
    { icon: 'fa-thumbtack', id: 'pinned', label: 'Pinned' }
]
