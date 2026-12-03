import { useEffect, useState } from 'react'

import { Database } from '../../services/database/DatabaseService'
import { isResolvedComment } from '../../utils/notes/StaleNoteUtility'

/**
 * Loads the comments and maintenance issues belonging to the trailer. The data
 * feeds buildTrailerExportEmail; TrailerDetailView calls this without binding
 * the return value, so the fetch happens and the result goes nowhere.
 */
export function useTrailerCommentsAndIssues(trailer, trailerId) {
    const [comments, setComments] = useState([])
    const [issues, setIssues] = useState([])

    useEffect(() => {
        async function fetchCommentsAndIssues() {
            const id = trailer?.id || trailerId
            if (!id) return
            const { data: commentData } = await Database.from('trailers_comments')
                .select('*')
                .eq('trailer_id', id)
                .order('created_at', { ascending: false })
            setComments(
                Array.isArray(commentData)
                    ? commentData.filter((c) => c && (c.comment || c.text) && !isResolvedComment(c))
                    : []
            )
            const { data: issueData } = await Database.from('trailers_maintenance')
                .select('*')
                .eq('trailer_id', id)
                .order('time_created', { ascending: false })
            setIssues(
                Array.isArray(issueData) ? issueData.filter((i) => i && (i.issue || i.title || i.description)) : []
            )
        }
        fetchCommentsAndIssues()
    }, [trailer, trailerId])

    return { comments, issues }
}
