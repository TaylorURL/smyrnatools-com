import VerifiedUtility from '../../utils/verifications/VerifiedUtility'

/** One mixer truck: maps columns to camelCase. */
export class Mixer {
    constructor(data = {}) {
        this.id = data.id ?? null
        this.truckNumber = data.truck_number ?? ''
        this.assignedPlant = data.assigned_plant ?? ''
        this.assignedOperator = data.assigned_operator ?? ''
        this.lastServiceDate = data.last_service_date ?? null
        this.lastChipDate = data.last_chip_date ?? null
        this.cleanlinessRating = data.cleanliness_rating ?? 0
        this.status = data.status ?? 'Active'
        this.createdAt = data.created_at ?? new Date().toISOString()
        this.updatedAt = data.updated_at ?? new Date().toISOString()
        this.updatedLast = data.updated_last ?? new Date().toISOString()
        this.updatedBy = data.updated_by ?? null
        this.vin = (data.vin ?? '').toUpperCase()
        this.make = data.make ?? ''
        this.model = data.model ?? ''
        this.year = data.year ?? ''
        this.shopStatus = data.shop_status ?? data.shopStatus ?? null
        this.hours = data.hours ?? null
        this.latestHistoryDate = data.latestHistoryDate ?? null
        this.openIssuesCount = data.openIssuesCount ?? 0
        this.commentsCount = data.commentsCount ?? 0
        this.statusChangedAt = data.status_changed_at ?? data.statusChangedAt ?? null
    }
    static fromApiFormat(data) {
        if (!data) return null
        return new Mixer(data)
    }
    static ensureInstance(obj) {
        if (obj instanceof Mixer) return obj
        return Mixer.fromApiFormat(obj)
    }
    isVerified() {
        return VerifiedUtility.isVerified(this.updatedLast, this.updatedAt, this.updatedBy)
    }
}
