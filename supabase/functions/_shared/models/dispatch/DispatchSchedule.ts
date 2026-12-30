// @ts-ignore
import type { PlantBatching } from './DispatchBatching.ts'

export interface ScheduledLoad {
    plant: string
    order: string
    load: number | null
    ticketed: number
    status: string
    customer: string
    onJob: string | null
    leaveBy: string | null
}

export interface DayOrder {
    id: string
    number: string | null
    plant: string
    customer: string
    status: string
    shipped: number
    remaining: number
    ticketed: number
    load: number | null
    on_job: string | null
    minutes_late: number
}

export interface PlantLoads {
    yards: number
    loads: number
    first: string
    last: string
    /** When each truck last loaded, by the number in its name: AUJS writes "bay28" or "28" for BAY28. */
    trucks?: Record<string, string>
    /** The plant that has each truck's last job, for the trucks whose job is another plant's. */
    jobs?: Record<string, string>
    batching?: PlantBatching
}
