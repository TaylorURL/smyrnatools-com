// @ts-ignore
import { errorResponse, jsonResponse } from '../../utils/CORSUtility.ts'

/** How long one save keeps others out: under the 10 seconds between one page's snapshots, so a page never blocks
 *  its own next one. */
const HOLD_MS = 5_000

/** Runs `save` for one snapshot at a time. Every open Dispatch page can post, and two saves at once would each work
 *  from the rows the other is replacing, so the second one is answered without saving. `column` is the feed's stamp
 *  for that source; a failed save puts it back. */
export async function saveOneAtATime(
    supabase: any,
    column: 'aujs_pushed_at' | 'last_push_at',
    headers: Record<string, string>,
    now: Date,
    save: (lastSavedAt: string | null) => Promise<Response>
): Promise<Response> {
    const { data: feed, error: readError } = await supabase
        .from('dispatch_feed')
        .select(column)
        .eq('id', 1)
        .maybeSingle()
    if (readError || !feed) return errorResponse('Could not read the dispatch feed', headers, 500)
    const lastSavedAt: string | null = feed[column] ?? null
    const skipped = () => jsonResponse({ ok: true, skipped: true }, headers)
    if (lastSavedAt && now.getTime() - Date.parse(lastSavedAt) < HOLD_MS) return skipped()

    const stamp = now.toISOString()
    const claim = supabase
        .from('dispatch_feed')
        .update({ [column]: stamp })
        .eq('id', 1)
    const { data: claimed, error: claimError } = await (
        lastSavedAt === null ? claim.is(column, null) : claim.eq(column, lastSavedAt)
    ).select('id')
    if (claimError) return errorResponse('Could not claim the dispatch feed', headers, 500)
    if (!claimed?.length) return skipped()

    const release = () =>
        supabase
            .from('dispatch_feed')
            .update({ [column]: lastSavedAt })
            .eq('id', 1)
            .eq(column, stamp)
    try {
        const response = await save(lastSavedAt)
        if (!response.ok) await release()
        return response
    } catch (error) {
        await release()
        throw error
    }
}
