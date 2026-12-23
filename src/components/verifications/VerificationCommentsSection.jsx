import React, { useState } from 'react'

import { formatVerificationDate } from '../../constants/verifications/VerificationModalConstants'
import { DIALOG_TEXTAREA } from '../dialogs/Dialog'
import Skeleton, { SkeletonStack } from '../layout/Skeleton'
import { IconButton } from './IconButton'
import { Section } from './Section'
import { StatusMarker } from './StatusMarker'

function CommentSkeleton() {
    return (
        <div className="flex items-start gap-2 border-b border-border-light pb-3 last:border-b-0">
            <div className="flex min-w-0 flex-1 flex-col gap-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/5" />
            </div>
            <Skeleton className="h-9 w-9 max-md:h-11 max-md:w-11" />
        </div>
    )
}

function CommentCard({ comment, onDelete, userNames }) {
    return (
        <li className="flex items-start gap-2 border-b border-border-light pb-3">
            <div className="min-w-0 flex-1">
                <p className="m-0 whitespace-pre-wrap break-words text-[13px] leading-5 text-text-primary">
                    {comment.text}
                </p>
                <div className="mt-1 flex flex-wrap gap-x-2 text-xs text-text-secondary">
                    {comment.author && userNames[comment.author] && <span>{userNames[comment.author]}</span>}
                    <span className="tabular-nums">{formatVerificationDate(comment.createdAt)}</span>
                </div>
            </div>
            <IconButton icon="fa-trash" tone="danger" onClick={() => onDelete(comment.id)} title="Delete Comment" />
        </li>
    )
}

function AddCommentComposer({ onAddComment }) {
    const [isOpen, setIsOpen] = useState(false)
    const [text, setText] = useState('')
    const [isSubmitting, setIsSubmitting] = useState(false)

    const reset = () => {
        setText('')
        setIsOpen(false)
    }

    const handleSubmit = async () => {
        if (!text.trim() || isSubmitting) return
        setIsSubmitting(true)
        try {
            await onAddComment(text)
            reset()
        } catch (error) {
            console.error('Failed to add comment:', error)
        } finally {
            setIsSubmitting(false)
        }
    }

    if (!isOpen) {
        return (
            <button
                type="button"
                onClick={() => setIsOpen(true)}
                className="btn-secondary w-full justify-center max-md:h-11"
            >
                <i className="fas fa-plus text-[12px]" aria-hidden="true" />
                Add a Comment
            </button>
        )
    }

    return (
        <div className="flex flex-col gap-3">
            <textarea
                rows={3}
                placeholder="Write a comment..."
                aria-label="Write a comment"
                value={text}
                onChange={(e) => setText(e.target.value)}
                className={DIALOG_TEXTAREA}
                autoFocus
            />
            <div className="flex justify-end gap-2">
                <button type="button" onClick={reset} className="btn-secondary max-md:h-11">
                    Cancel
                </button>
                <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={!text.trim() || isSubmitting}
                    className="btn-secondary max-md:h-11"
                >
                    <i
                        className={`fas ${isSubmitting ? 'fa-spinner fa-spin' : 'fa-paper-plane'} text-[12px]`}
                        aria-hidden="true"
                    />
                    {isSubmitting ? 'Posting' : 'Post Comment'}
                </button>
            </div>
        </div>
    )
}

function commentsSubtitle(comments) {
    if (comments.length === 0) return 'No prior comments'
    return `${comments.length} prior ${comments.length === 1 ? 'comment' : 'comments'}`
}

/** The asset's comments, with a composer if the viewer may add one. Comments never block
 *  verifying, so the step is always optional. */
export default function VerificationCommentsSection({
    canAddComment,
    comments,
    expanded,
    isLoadingComments,
    onAddComment,
    onDeleteComment,
    onToggle,
    userNames
}) {
    return (
        <Section
            title="Comments"
            subtitle={commentsSubtitle(comments)}
            status={<StatusMarker tone="optional" />}
            expanded={expanded}
            onToggle={onToggle}
        >
            {isLoadingComments ? (
                <SkeletonStack count={2} gapClassName="gap-3">
                    {() => <CommentSkeleton />}
                </SkeletonStack>
            ) : (
                <div className="flex flex-col gap-3">
                    {comments.length === 0 ? (
                        <p className="m-0 text-center text-[13px] text-text-secondary">No comments yet</p>
                    ) : (
                        <ul className="m-0 flex list-none flex-col gap-3 p-0">
                            {comments.map((comment) => (
                                <CommentCard
                                    key={comment.id}
                                    comment={comment}
                                    onDelete={onDeleteComment}
                                    userNames={userNames}
                                />
                            ))}
                        </ul>
                    )}
                    {canAddComment && <AddCommentComposer onAddComment={onAddComment} />}
                </div>
            )}
        </Section>
    )
}
