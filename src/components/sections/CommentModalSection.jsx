import React, { useCallback, useEffect, useRef, useState } from 'react'

import { UserService } from '../../services/users/UserService'
import { isAutoResolvedNote, isResolvedComment } from '../../utils/notes/StaleNoteUtility'
import ConfirmDialog from '../dialogs/ConfirmDialog'
import Dialog, { DIALOG_TEXTAREA } from '../dialogs/Dialog'
import EmptyState from '../layout/EmptyState'
import Skeleton, { SkeletonStack } from '../layout/Skeleton'
import ErrorMessage from '../shell/ErrorMessage'
import UserAvatar from '../users/UserAvatar'
import DockedPanel from './DockedPanel'
import KeepPermanentSwitch from './notes/KeepPermanentSwitch'
import NoteAction from './notes/NoteAction'
import NoteRow from './notes/NoteRow'
import NoteRowSkeleton from './notes/NoteRowSkeleton'
import NoteTabs from './notes/NoteTabs'

/** `service` must have fetchComments, addComment and deleteComment. `displayMode: 'panel'` shows the comments
 *  as a card beside the list instead of a dialog. */
function CommentModalSection({ itemId, itemNumber, itemType, onClose, service, displayMode = 'modal' }) {
    const [comments, setComments] = useState([])
    const [newComment, setNewComment] = useState('')
    const [permanent, setPermanent] = useState(false)
    const [isLoading, setIsLoading] = useState(true)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [error, setError] = useState(null)
    const [userNames, setUserNames] = useState({})
    const [pendingDeleteId, setPendingDeleteId] = useState(null)
    const [activeTab, setActiveTab] = useState('active')

    // A stable close handler keeps a re-render from pulling focus out of the composer. While the
    // delete confirmation is open, Escape closes only that.
    const onCloseRef = useRef(onClose)
    const confirmOpenRef = useRef(false)
    useEffect(() => {
        onCloseRef.current = onClose
        confirmOpenRef.current = pendingDeleteId !== null
    }, [onClose, pendingDeleteId])
    const handleDialogClose = useCallback(() => {
        if (!confirmOpenRef.current) onCloseRef.current()
    }, [])
    const cancelDelete = useCallback(() => setPendingDeleteId(null), [])

    // The panel keeps its place while the asset changes, so only the newest load of the asset now
    // shown may fill it.
    const shownItemRef = useRef(itemId)
    const latestLoadRef = useRef(0)
    const fetchComments = useCallback(async () => {
        if (shownItemRef.current !== itemId) return
        const load = ++latestLoadRef.current
        const isLatest = () => latestLoadRef.current === load
        setIsLoading(true)
        setError(null)
        try {
            const fetchedComments = await service.fetchComments(itemId)
            if (!isLatest()) return
            setComments(Array.isArray(fetchedComments) ? fetchedComments : [])
            const userIds = new Set()
            fetchedComments.forEach((comment) => {
                if (comment.author) userIds.add(comment.author)
            })
            const names = {}
            for (const userId of userIds) {
                try {
                    const displayName = await UserService.getUserDisplayName(userId)
                    names[userId] = displayName || 'Unknown'
                } catch {
                    names[userId] = 'Unknown'
                }
            }
            setUserNames((prev) => ({ ...prev, ...names }))
        } catch {
            if (!isLatest()) return
            setError('Failed to load comments. Please try again.')
            setComments([])
        } finally {
            if (isLatest()) setIsLoading(false)
        }
    }, [itemId, service])

    useEffect(() => {
        shownItemRef.current = itemId
        if (itemId) fetchComments()
    }, [itemId, fetchComments])

    const handleDeleteComment = (commentId) => setPendingDeleteId(commentId)

    const confirmDeleteComment = async () => {
        const commentId = pendingDeleteId
        setPendingDeleteId(null)
        try {
            await service.deleteComment(commentId)
            fetchComments()
        } catch {
            setError('Failed to delete comment. Please try again.')
        }
    }

    const handleAddComment = async (e) => {
        e.preventDefault()
        if (!newComment.trim()) {
            setError('Please enter a comment')
            return
        }
        setIsSubmitting(true)
        setError(null)
        try {
            const currentUser = await UserService.getCurrentUser()
            const userId = currentUser?.id || null
            if (!userId) {
                setError('You must be logged in to add comments')
                return
            }
            await service.addComment(itemId, newComment, userId, permanent)
            setNewComment('')
            setPermanent(false)
            fetchComments()
        } catch (err) {
            setError(err.message || 'Failed to add comment. Please try again.')
        } finally {
            setIsSubmitting(false)
        }
    }

    const getAuthorName = (comment) => {
        if (comment.author && userNames[comment.author]) return userNames[comment.author]
        return 'Loading...'
    }

    const sortedComments = [...comments].sort((a, b) => {
        const dateA = new Date(a.createdAt || a.created_at)
        const dateB = new Date(b.createdAt || b.created_at)
        return dateB - dateA
    })
    // A comment stays active until it is resolved; the nightly job resolves
    // the ones left unkept for three months and flags them as timed out.
    const activeComments = sortedComments.filter((comment) => !isResolvedComment(comment))
    const resolvedComments = sortedComments.filter((comment) => isResolvedComment(comment))
    const displayComments = activeTab === 'active' ? activeComments : resolvedComments

    const isSubmitDisabled = isSubmitting || !newComment.trim()
    const isPanel = displayMode === 'panel'
    const eyebrow = [itemType, itemNumber || itemId].filter(Boolean).join(' ')
    const noun = String(itemType || 'item').toLowerCase()

    // Newest first with the composer below. "Keep" is chosen only when posting and can't be
    // changed afterward.
    const body = (
        <>
            {error && activeTab !== 'active' && (
                <div className="px-6 pt-4">
                    <ErrorMessage message={error} onDismiss={() => setError(null)} />
                </div>
            )}

            {isLoading ? (
                <SkeletonStack count={3} gapClassName="gap-0">
                    {() => <NoteRowSkeleton lead={<Skeleton className="h-8 w-8 shrink-0" rounded="rounded-full" />} />}
                </SkeletonStack>
            ) : displayComments.length === 0 ? (
                <EmptyState
                    icon="fa-comments"
                    title={activeTab === 'active' ? 'No comments yet' : 'No resolved comments'}
                >
                    {activeTab === 'active'
                        ? 'Be the first to add one below.'
                        : 'Comments marked resolved, including ones that timed out, show up here.'}
                </EmptyState>
            ) : (
                <ul className="m-0 list-none p-0">
                    {displayComments.map((comment) => (
                        <NoteRow
                            key={comment.id}
                            lead={<UserAvatar name={getAuthorName(comment)} userId={comment.author} size={32} />}
                            author={getAuthorName(comment)}
                            createdAt={comment.createdAt || comment.created_at}
                            text={comment.text}
                            permanent={comment.permanent}
                            resolved={isResolvedComment(comment)}
                            autoResolved={isAutoResolvedNote(comment)}
                            resolvedAt={comment.resolvedAt || comment.resolved_at}
                            actions={
                                <NoteAction
                                    label="Delete comment"
                                    onClick={() => handleDeleteComment(comment.id)}
                                    tone="danger"
                                >
                                    Delete
                                </NoteAction>
                            }
                        />
                    ))}
                </ul>
            )}
        </>
    )

    const composer =
        activeTab === 'active' ? (
            <form onSubmit={handleAddComment} className="flex w-full flex-col gap-2" aria-label="New comment">
                <span className="text-[12px] font-medium text-text-secondary">New comment</span>
                <ErrorMessage message={error} onDismiss={() => setError(null)} />
                <textarea
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder={`Write a comment for this ${noun}…`}
                    aria-label="Write a comment"
                    disabled={isSubmitting}
                    rows="3"
                    className={`${DIALOG_TEXTAREA} !min-h-[72px]`}
                />
                <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
                    <KeepPermanentSwitch
                        checked={permanent}
                        disabled={isSubmitting}
                        noun="comment"
                        onChange={setPermanent}
                    />
                    <button type="submit" disabled={isSubmitDisabled} className="btn-primary ml-auto">
                        {isSubmitting ? 'Posting' : 'Post comment'}
                    </button>
                </div>
            </form>
        ) : null

    const confirmDialog = (
        <ConfirmDialog
            isOpen={pendingDeleteId !== null}
            onConfirm={confirmDeleteComment}
            onCancel={cancelDelete}
            title="Delete this comment?"
            message="This can't be undone."
            confirmLabel="Delete"
            variant="danger"
        />
    )

    const title = (
        <>
            Comments{' '}
            {!isLoading && (
                <span className="ml-2 font-sans text-[13px] font-normal tabular-nums tracking-normal text-text-secondary">
                    {activeComments.length}
                </span>
            )}
        </>
    )
    const toolbar = (
        <NoteTabs
            activeTab={activeTab}
            isLoading={isLoading}
            onChange={setActiveTab}
            tabs={[
                { count: activeComments.length, id: 'active', label: 'Active' },
                { count: resolvedComments.length, id: 'resolved', label: 'Resolved' }
            ]}
        />
    )

    if (isPanel) {
        return (
            <>
                <DockedPanel onClose={onClose} eyebrow={eyebrow} title={title} toolbar={toolbar} footer={composer}>
                    {body}
                </DockedPanel>
                {confirmDialog}
            </>
        )
    }

    return (
        <>
            <Dialog
                open
                onClose={handleDialogClose}
                size="md"
                eyebrow={eyebrow}
                title={title}
                toolbar={toolbar}
                footer={composer}
                bodyClassName="p-0"
            >
                {body}
            </Dialog>
            {confirmDialog}
        </>
    )
}

export default CommentModalSection
