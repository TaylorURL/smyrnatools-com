const TIME_ZONE = 'America/Chicago'

export function isoOrNull(value: unknown): string | null {
    if (typeof value !== 'string') return null
    const date = new Date(value)
    return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

/** Local date and minutes since midnight in the plants' time zone. */
export function localClock(date: Date): { minutes: number; day: string } {
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: TIME_ZONE,
        hour: '2-digit',
        minute: '2-digit',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hourCycle: 'h23'
    }).formatToParts(date)
    const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
    return {
        minutes: parseInt(get('hour'), 10) * 60 + parseInt(get('minute'), 10),
        day: `${get('year')}-${get('month')}-${get('day')}`
    }
}

/** Every day, 6 AM to 5 PM plant time. */
export function isOperatingHours(date: Date): boolean {
    const { minutes } = localClock(date)
    return minutes >= 360 && minutes < 1020
}

export function sameLocalDay(iso: string | null, now: Date): boolean {
    return !!iso && localClock(new Date(iso)).day === localClock(now).day
}
