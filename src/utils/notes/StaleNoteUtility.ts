/** Age in days after which a note may be out of date. Older notes are flagged, and the dashboard
 *  asks the writer and the plant's managers if they still apply. */

export const STALE_NOTE_DAYS = 30

const MS_PER_DAY = 86400000

/** The instant a note has to be older than to count as stale, as ISO. */
export const staleNoteCutoff = (now: number = Date.now()): string =>
    new Date(now - STALE_NOTE_DAYS * MS_PER_DAY).toISOString()

/** Whole days since the note was written; 0 for a missing or unreadable date. */
export const noteAgeInDays = (dateString: string | null | undefined, now: number = Date.now()): number => {
    const time = dateString ? Date.parse(dateString) : NaN
    if (!Number.isFinite(time)) return 0
    return Math.max(0, Math.floor((now - time) / MS_PER_DAY))
}

/** True once the note is more than `STALE_NOTE_DAYS` old. */
export const isStaleNote = (dateString: string | null | undefined, now: number = Date.now()): boolean => {
    const time = dateString ? Date.parse(dateString) : NaN
    return Number.isFinite(time) && now - time > STALE_NOTE_DAYS * MS_PER_DAY
}

/** Months a note stays open unless kept. `expire_old_notes()` resolves older ones nightly (marked
 *  `auto_resolved`); change both together. */
export const NOTE_EXPIRY_MONTHS = 3

/** True for a comment that has been resolved, by hand or by the nightly
 *  timeout. Reads the model's `resolvedAt` or the raw row's `resolved_at`. */
export const isResolvedComment = (
    comment: { resolvedAt?: string | null; resolved_at?: string | null } | null | undefined
): boolean => Boolean(comment?.resolvedAt || comment?.resolved_at)

/** True when the nightly timeout resolved the note rather than a person. */
export const isAutoResolvedNote = (
    note: { autoResolved?: boolean; auto_resolved?: boolean } | null | undefined
): boolean => note?.autoResolved === true || note?.auto_resolved === true

/** When the nightly job will resolve a note from `dateString` (calendar months, like Postgres in
 *  UTC), or null for a bad date. */
export const noteExpiresAt = (dateString: string | null | undefined): Date | null => {
    const time = dateString ? Date.parse(dateString) : NaN
    if (!Number.isFinite(time)) return null
    const at = new Date(time)
    at.setUTCMonth(at.getUTCMonth() + NOTE_EXPIRY_MONTHS)
    return at
}

/** True for Plant Manager and combined roles that include it, matched like the dashboard does. */
export const isPlantManagerRole = (roleName: string | null | undefined): boolean => {
    const name = String(roleName || '').toLowerCase()
    return name.includes('plant') && name.includes('manager')
}

/** Who the dashboard's old-notes prompt is speaking to, for its heading. */
export type StaleNotesAudience = 'mine' | 'plants' | 'mixed'

interface StaleNoteLike {
    atMyPlants?: boolean
    authorId?: string | null
    key: string
    mine?: boolean
    plantCode?: string | null
}

/** Merges the author's notes and the plant manager's notes without repeats, marking whether the
 *  user wrote each one and whether it is at one of `managedPlants`. */
export const mergeStaleNotes = <T extends StaleNoteLike>(
    notes: T[],
    userId: string,
    managedPlants: Iterable<string> = []
): (T & { atMyPlants: boolean; mine: boolean })[] => {
    const plants = new Set([...managedPlants].map((code) => String(code).trim()).filter(Boolean))
    const byKey = new Map<string, T & { atMyPlants: boolean; mine: boolean }>()
    for (const note of notes) {
        if (!note?.key || byKey.has(note.key)) continue
        byKey.set(note.key, {
            ...note,
            atMyPlants: plants.has(String(note.plantCode ?? '').trim()),
            mine: Boolean(userId) && String(note.authorId ?? '') === userId
        })
    }
    return [...byKey.values()]
}

/** Whether the notes are all at the manager's plants, none of them are (so the user wrote each),
 *  or a mix. */
export const staleNotesAudience = (notes: StaleNoteLike[]): StaleNotesAudience => {
    const atPlants = notes.filter((note) => note.atMyPlants).length
    if (notes.length && atPlants === notes.length) return 'plants'
    return atPlants === 0 ? 'mine' : 'mixed'
}

/** The heading on the dashboard's old-notes card. */
export const staleNotesHeading = (notes: StaleNoteLike[]): string => {
    const audience = staleNotesAudience(notes)
    if (audience === 'plants') return 'Old notes at your plants'
    if (audience === 'mine') return 'Your old notes'
    return 'Old notes at your plants and yours'
}
