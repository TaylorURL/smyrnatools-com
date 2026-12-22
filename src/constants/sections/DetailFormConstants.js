/** Canonical native-select look for detail-view forms: chevron via background-SVG + the field focus ring. */
export const DETAIL_SELECT_CLS =
    "w-full min-h-[36px] appearance-none cursor-pointer rounded-[4px] border border-border-medium bg-bg-primary text-text-primary text-[13px] px-3 py-1 pr-9 bg-no-repeat bg-[right_0.75rem_center] bg-[length:1rem_1rem] transition-colors duration-150 focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent disabled:opacity-50 disabled:cursor-not-allowed [color-scheme:light] dark:[color-scheme:dark] bg-[url(\"data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20fill='none'%20viewBox='0%200%2024%2024'%20stroke='currentColor'%3E%3Cpath%20stroke-linecap='round'%20stroke-linejoin='round'%20stroke-width='2'%20d='M19%209l-7%207-7-7'%3E%3C/path%3E%3C/svg%3E\")]"

/** Picker field that opens a modal (plant, operator, tractor). Carries `form-control` so it has the
 *  height and focus style of the fields around it. */
export const DETAIL_FIELD_BUTTON_CLS = 'operator-select-button form-control text-left'

/** Added to a picker field button when the user cannot edit the record. */
export const DETAIL_FIELD_BUTTON_DISABLED_CLS = 'bg-bg-secondary opacity-80 cursor-not-allowed'

/** Builds a picker field button's classes, greyed out when it is disabled. */
export function detailFieldButtonCls(disabled) {
    return disabled ? `${DETAIL_FIELD_BUTTON_CLS} ${DETAIL_FIELD_BUTTON_DISABLED_CLS}` : DETAIL_FIELD_BUTTON_CLS
}

/** The red Unassign button beside an assignment picker. */
export const DETAIL_UNASSIGN_BUTTON_CLS =
    'unassign-operator-button focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary'

/** The green Undo button shown where Unassign was until something new is assigned. It has its own
 *  class so Unassign's red hover doesn't apply. */
export const DETAIL_UNDO_BUTTON_CLS =
    'assign-operator-button focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary'
