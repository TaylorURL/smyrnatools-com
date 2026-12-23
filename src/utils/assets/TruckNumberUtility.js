export const TRUCK_NUMBER_FIELD_ID = 'record-number'

/** Scrolls the pane a field is in, and nothing outside it. */
function centerInPane(field) {
    const pane = field.closest('main')
    if (!pane) return
    const fieldBox = field.getBoundingClientRect()
    const paneBox = pane.getBoundingClientRect()
    pane.scrollTop += fieldBox.top + fieldBox.height / 2 - (paneBox.top + pane.clientHeight / 2)
}

/** True when the number is blank, which is never saved. It then moves to the field on the record. */
export function isTruckNumberMissing(truckNumber) {
    if (String(truckNumber ?? '').trim()) return false
    const field = document.getElementById(TRUCK_NUMBER_FIELD_ID)
    field?.focus({ preventScroll: true })
    if (field) centerInPane(field)
    return true
}
