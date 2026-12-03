/** One plant: code, name, address, map location, manager ids, and a group id shared by plants at
 *  the same site (like Baytown 403 and 404). */
export class Plant {
    constructor(data = {}) {
        this.plantCode = data.plant_code ?? ''
        this.plantName = data.plant_name ?? ''
        this.plantAddress = data.plant_address ?? ''
        this.latitude = data.latitude != null ? Number(data.latitude) : null
        this.longitude = data.longitude != null ? Number(data.longitude) : null
        // Always an array — backend defaults the column to `'{}'`, so callers
        // never have to null-check before iterating.
        this.managerUserIds = Array.isArray(data.manager_user_ids) ? data.manager_user_ids : []
        // NULL when the plant is standalone. Plants sharing the same value
        // are at the same physical location.
        this.locationGroupId = data.location_group_id ?? null
        // Extra codes at this plant's site that have no plant row of their own (like "404" for 403).
        this.colocatedAliasCodes = Array.isArray(data.colocated_alias_codes) ? data.colocated_alias_codes : []
        this.createdAt = data.created_at ?? new Date().toISOString()
        this.updatedAt = data.updated_at ?? new Date().toISOString()
    }
    static fromRow(row) {
        if (!row) return null
        return new Plant(row)
    }
}
