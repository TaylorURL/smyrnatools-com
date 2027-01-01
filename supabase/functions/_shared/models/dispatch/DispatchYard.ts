export interface ShopArea {
    plant: string
    name: string
    north: number
    south: number
    west: number
    east: number
}

export interface SnapshotVehicle {
    id: string
    name: string
    engineOn: boolean
    isMoving: boolean
    placeName: string
    address: string
    latitude: number | null
    longitude: number | null
    locationTime: number | null
}

/** Where a truck by a plant stands: latitude, longitude, and the way its nose points in degrees clockwise from north,
 *  null until it has been seen to move. */
export type TruckSpot = [number, number, number | null]

/** Every truck by a plant, by its Samsara id. */
export type TruckSpots = Record<string, TruckSpot>

/** Which way a truck out of the yards is headed. `empty` left its yard without a load. */
export type RoadLeg = 'to_job' | 'to_plant' | 'empty'

export interface YardRow {
    samsara_id: string
    truck_name: string
    mixer_id: string | null
    plant_code: string | null
    last_plant_code: string | null
    place_name: string | null
    in_yard: boolean
    engine_on: boolean
    is_moving: boolean
    active?: boolean
    timer_started_at: string | null
    yard_since: string | null
    location_at: string | null
    shut_off_at: string | null
    engine_off_since: string | null
    location_label: string | null
    site_since: string | null
    site_address: string | null
    road_leg?: RoadLeg | null
    updated_at: string
}

/** One saved yard stay, as read back to tell how a truck left. */
export interface YardStay {
    samsara_id: string
    started_at: string
    ended_at: string | null
    started_by: 'arrived' | 'engine_on' | null
}

export interface YardVisit {
    samsara_id: string
    started_at: string
    truck_name: string
    mixer_id: string | null
    plant_code: string
    ended_at: string | null
    ended_by: 'left' | 'shut_off' | 'no_signal' | 'day_end' | null
    started_by?: 'arrived' | 'engine_on'
}
