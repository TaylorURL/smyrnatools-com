/** Fields that depend on each other. An assignment, a plant and a status saved from different moments can turn an
 *  asset back to Active or leave an operator on one that is in the shop, so they are saved together. */
const LINKED_FIELDS = ['assignedOperator', 'assignedPlant', 'assignedTractor', 'shopStatus', 'status']

const TIMESTAMP = /^\d{4}-\d{2}-\d{2}([T ]|$)/

/** Milliseconds of a Date, an ISO time or the `YYYY-MM-DD HH:MM:SS+00` form the forms save. */
function toTime(value) {
    if (value instanceof Date) return value.getTime()
    if (typeof value !== 'string' || !TIMESTAMP.test(value)) return NaN
    return Date.parse(value.replace(' ', 'T').replace(/([+-]\d{2})$/, '$1:00'))
}

/** True when two values mean the same: an empty text and null, a number and its text, or one moment written in two
 *  ways. */
export function isSameValue(a, b) {
    const left = a === '' || a === undefined ? null : a
    const right = b === '' || b === undefined ? null : b
    if (left === null || right === null) return left === right
    if (typeof left === 'number' || typeof right === 'number') return Number(left) === Number(right)
    const leftTime = toTime(left)
    if (!Number.isNaN(leftTime) && leftTime === toTime(right)) return true
    return JSON.stringify(left) === JSON.stringify(right)
}

/** The fields of `entity` that differ from the record it was edited from, so a save can't undo a newer change to a
 *  field nobody touched here. A change to one linked field sends them all. */
export function changedFields(entity, prevState) {
    if (!prevState) return entity
    const isChanged = (field) => !isSameValue(entity[field], prevState[field])
    const isAssignable = 'assignedOperator' in entity || 'assignedTractor' in entity
    const linked = isAssignable ? LINKED_FIELDS.filter((field) => field in entity) : []
    const sendLinked = linked.some(isChanged)
    return Object.fromEntries(
        Object.entries(entity).filter(([field]) => (linked.includes(field) ? sendLinked : isChanged(field)))
    )
}

/** Puts back the loaded value of each field that still reads the way the form first showed it. `asShown` holds the
 *  loaded values after the form's own rounding and date handling. */
export function keepLoadedValues(entity, loaded, asShown) {
    const untouched = Object.keys(asShown).filter((field) => isSameValue(entity[field], asShown[field]))
    return { ...entity, ...Object.fromEntries(untouched.map((field) => [field, loaded[field]])) }
}

/** The day of a saved date in the form the pages save it. */
export function toSavedDay(value) {
    return value ? `${String(value).slice(0, 10)} 00:00:00+00` : null
}

/** What to tell a person whose save replaced a change made after their page was opened. */
export function describeReplaced(columns) {
    const names = columns.map((column) => column.replaceAll('_', ' '))
    return `Changes saved. Someone else had changed this record since you opened it, and your save replaced their ${names.join(', ')}. Reload the page to see the record as it is now.`
}
