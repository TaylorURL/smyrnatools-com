/** Fired when a record page saves itself as it closes. `detail` is the record's name. */
export const RECORD_SAVED_EVENT = 'record-saved-on-leaving'

let saveOpenRecord = null
let isLeaving = false

/** Sets what the open record page does before it is left, or null when it closes. */
export function setLeavingRecord(save) {
    saveOpenRecord = save
}

/** Runs `proceed` once the open record, if any, has saved its changes. A record that can't be saved
 *  stays open and `proceed` never runs. */
export async function leaveRecord(proceed) {
    if (!saveOpenRecord) return proceed()
    if (isLeaving) return undefined
    isLeaving = true
    try {
        if (!(await saveOpenRecord())) return undefined
    } finally {
        isLeaving = false
    }
    return proceed()
}

/** Tells the app a record saved itself as it closed, since the page can no longer say so. */
export function announceRecordSaved(name) {
    window.dispatchEvent(new CustomEvent(RECORD_SAVED_EVENT, { detail: name }))
}

const isEmptyNumber = (number) => !String(number ?? '').trim()

/** The record number to save: the one typed, or the stored one when the field is empty. */
export const numberToSave = (typed, stored) => (isEmptyNumber(typed) ? stored : typed)

/** What to tell the user when a record's number is empty, or '' when it isn't. Also puts the cursor
 *  in the field, which every record page gives the id `record-number`. */
export function refuseEmptyNumber(number, fieldName) {
    if (!isEmptyNumber(number)) return ''
    document.getElementById('record-number')?.focus()
    return `Cannot save: ${fieldName} is empty.`
}
