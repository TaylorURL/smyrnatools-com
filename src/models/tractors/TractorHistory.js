/**
 * Tractor field-change history entry. Strips time components from service date fields
 * during deserialization for cleaner display.
 */
export class TractorHistory {
    constructor(data = {}) {
        this.id = data.id ?? null
        this.tractorId = data.tractor_id ?? ''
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
        if (['last_service_date'].includes(data.field_name)) {
            try {
                if (oldValue?.includes('T')) oldValue = oldValue.split('T')[0]
                if (newValue?.includes('T')) newValue = newValue.split('T')[0]
            } catch (error) {
                console.error('Error formatting date in history:', error)
            }
        }
        return new TractorHistory({
            changed_at: data.changed_at,
            changed_by: data.changed_by,
            field_name: data.field_name,
            id: data.id,
            new_value: newValue,
            old_value: oldValue,
            tractor_id: data.tractor_id
        })
    }
}
