export const TRUCK_NUMBER_FIELD_ID = 'record-number'

/** True when the number is blank, which is never saved. It then moves to the field on the record. */
export function isTruckNumberMissing(truckNumber) {
    if (String(truckNumber ?? '').trim()) return false
    const field = document.getElementById(TRUCK_NUMBER_FIELD_ID)
    field?.focus({ preventScroll: true })
    field?.scrollIntoView?.({ block: 'center' })
    return true
}
