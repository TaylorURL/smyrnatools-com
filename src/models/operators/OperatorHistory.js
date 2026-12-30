/** Operator field-change history entry. */
export class OperatorHistory {
    constructor(data = {}) {
        this.id = data.id ?? null
        this.operatorId = data.operator_id ?? ''
        this.fieldName = data.field_name ?? ''
        this.oldValue = data.old_value ?? ''
        this.newValue = data.new_value ?? ''
        this.changedAt = data.changed_at ?? ''
        this.changedBy = data.changed_by ?? ''
    }
}
