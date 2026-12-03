/** Builds a simple history class for an asset type (TrailerHistory and so on). Mixers and tractors
 *  have their own classes. `dateFields` cut timestamps to YYYY-MM-DD.
 * @param {Object} config
 * @param {string} config.foreignKey       - camelCase instance property (e.g. 'trailerId')
 * @param {string} config.foreignKeyColumn - snake_case DB column (e.g. 'trailer_id')
 * @param {string[]} [config.dateFields=[]] - Field names whose timestamps are stripped to a YYYY-MM-DD string
 */
export function AssetHistory({ foreignKey, foreignKeyColumn, dateFields = [] }) {
    const dateFieldSet = new Set(dateFields)

    class AssetHistory {
        constructor(data = {}) {
            this.id = data.id ?? null
            this[foreignKey] = data[foreignKeyColumn] ?? ''
            this.fieldName = data.field_name ?? ''
            this.oldValue = data.old_value ?? ''
            this.newValue = data.new_value ?? ''
            this.changedAt = data.changed_at ?? ''
            this.changedBy = data.changed_by ?? ''
        }

        static fromApiFormat(data) {
            if (!data) return null
            let oldValue = data.old_value
            let newValue = data.new_value
            // Strip the time component on whitelisted date fields so history
            // rows display as `2026-04-12` instead of the raw ISO timestamp.
            if (dateFieldSet.has(data.field_name)) {
                if (typeof oldValue === 'string' && oldValue.includes('T')) oldValue = oldValue.split('T')[0]
                if (typeof newValue === 'string' && newValue.includes('T')) newValue = newValue.split('T')[0]
            }
            return new AssetHistory({
                changed_at: data.changed_at,
                changed_by: data.changed_by,
                field_name: data.field_name,
                [foreignKeyColumn]: data[foreignKeyColumn],
                id: data.id,
                new_value: newValue,
                old_value: oldValue
            })
        }

        toApiFormat() {
            return {
                changed_at: this.changedAt,
                changed_by: this.changedBy,
                field_name: this.fieldName,
                [foreignKeyColumn]: this[foreignKey],
                id: this.id,
                new_value: this.newValue,
                old_value: this.oldValue
            }
        }
    }

    return AssetHistory
}
