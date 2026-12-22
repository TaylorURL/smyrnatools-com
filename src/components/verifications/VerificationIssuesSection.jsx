import React, { useState } from 'react'

import { SEVERITY_TO_TONE } from '../../constants/issues/IssueModalConstants'
import { formatVerificationDate } from '../../constants/verifications/VerificationModalConstants'
import Badge from '../badges/Badge'
import { DIALOG_TEXTAREA } from '../dialogs/Dialog'
import Skeleton, { SkeletonStack } from '../layout/Skeleton'
import Switcher from '../layout/Switcher'
import { Banner } from './Banner'
import { IconButton } from './IconButton'
import { Section } from './Section'
import { StatusMarker } from './StatusMarker'

function IssueSkeleton() {
    return (
        <div className="flex items-start gap-2 border-b border-border-light pb-3 last:border-b-0">
            <div className="flex min-w-0 flex-1 flex-col gap-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-5 w-3/5" />
            </div>
            <Skeleton className="h-9 w-9 max-md:h-11 max-md:w-11" />
        </div>
    )
}

const SEVERITY_OPTIONS = ['Low', 'Medium', 'High'].map((severity) => ({ label: severity, value: severity }))

function IssueCard({ canDelete, issue, onComplete, onDelete, userNames }) {
    return (
        <li className="flex items-start gap-2 border-b border-border-light pb-3">
            <div className="min-w-0 flex-1">
                <p className="m-0 whitespace-pre-wrap break-words text-[13px] leading-5 text-text-primary">
                    {issue.issue}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-text-secondary">
                    <Badge tone={SEVERITY_TO_TONE[issue.severity]}>{issue.severity}</Badge>
                    <span>{userNames[issue.created_by] || 'Unknown'}</span>
                    <span className="tabular-nums">{formatVerificationDate(issue.time_created)}</span>
                </div>
            </div>
            <div className="flex shrink-0 gap-1">
                <IconButton
                    icon="fa-check"
                    tone="success"
                    onClick={() => onComplete(issue.id)}
                    title="Mark as resolved"
                />
                {canDelete && (
                    <IconButton icon="fa-trash" tone="danger" onClick={() => onDelete(issue.id)} title="Delete issue" />
                )}
            </div>
        </li>
    )
}

function AddIssueComposer({ onAddIssue }) {
    const [isOpen, setIsOpen] = useState(false)
    const [text, setText] = useState('')
    const [severity, setSeverity] = useState('Medium')
    const [isSubmitting, setIsSubmitting] = useState(false)

    const reset = () => {
        setText('')
        setSeverity('Medium')
        setIsOpen(false)
    }

    const handleSubmit = async () => {
        if (!text.trim() || isSubmitting) return
        setIsSubmitting(true)
        try {
            await onAddIssue({ severity, text })
            reset()
        } catch (error) {
            console.error('Failed to add issue:', error)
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
                Add an issue
            </button>
        )
    }

    return (
        <div className="flex flex-col gap-3">
            <textarea
                rows={3}
                placeholder="What's the issue?"
                aria-label="Describe the issue"
                value={text}
                onChange={(e) => setText(e.target.value)}
                className={DIALOG_TEXTAREA}
                autoFocus
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex max-md:[&>div]:h-11">
                    <Switcher ariaLabel="Severity" options={SEVERITY_OPTIONS} value={severity} onChange={setSeverity} />
                </div>
                <div className="ml-auto flex gap-2">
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
                            className={`fas ${isSubmitting ? 'fa-spinner fa-spin' : 'fa-plus'} text-[12px]`}
                            aria-hidden="true"
                        />
                        {isSubmitting ? 'Adding' : 'Add issue'}
                    </button>
                </div>
            </div>
        </div>
    )
}

function buildSubtitle({ hasHighSeverityIssues, openIssues }) {
    if (openIssues.length === 0) return 'No open issues'
    const base = `${openIssues.length} open ${openIssues.length === 1 ? 'issue' : 'issues'}`
    return hasHighSeverityIssues ? `${base} · includes high severity` : base
}

function issuesStatus({ hasHighSeverityIssues, isIssueRequired, openIssues }) {
    if (isIssueRequired) return <StatusMarker tone="attention" />
    if (openIssues.length === 0) return <StatusMarker tone="done" />
    if (hasHighSeverityIssues) return <StatusMarker tone="warn" />
    return <StatusMarker tone="optional" />
}

/** Open issues, with a composer if the viewer may add one. High severity only warns; a truck can
 *  be verified with open issues. `isIssueRequired` marks the step missing: a mixer in the shop needs one. */
export default function VerificationIssuesSection({
    canAddIssue,
    canDelete,
    expanded,
    hasHighSeverityIssues,
    isIssueRequired,
    isLoadingIssues,
    onAddIssue,
    onCompleteIssue,
    onDeleteIssue,
    onToggle,
    openIssues,
    userNames
}) {
    return (
        <Section
            title="Maintenance Issues"
            subtitle={buildSubtitle({ hasHighSeverityIssues, openIssues })}
            status={issuesStatus({ hasHighSeverityIssues, isIssueRequired, openIssues })}
            expanded={expanded}
            onToggle={onToggle}
        >
            {isLoadingIssues ? (
                <SkeletonStack count={2} gapClassName="gap-3">
                    {() => <IssueSkeleton />}
                </SkeletonStack>
            ) : (
                <div className="flex flex-col gap-3">
                    {hasHighSeverityIssues && (
                        <Banner tone="danger" icon="fa-exclamation-triangle">
                            High-severity issues are open. Consider resolving them before verifying.
                        </Banner>
                    )}
                    {openIssues.length === 0 ? (
                        <p className="m-0 text-center text-[13px] text-text-secondary">No open maintenance issues</p>
                    ) : (
                        <ul className="m-0 flex list-none flex-col gap-3 p-0">
                            {openIssues.map((issue) => (
                                <IssueCard
                                    key={issue.id}
                                    canDelete={canDelete}
                                    issue={issue}
                                    onComplete={onCompleteIssue}
                                    onDelete={onDeleteIssue}
                                    userNames={userNames}
                                />
                            ))}
                        </ul>
                    )}
                    {canAddIssue && <AddIssueComposer onAddIssue={onAddIssue} />}
                </div>
            )}
        </Section>
    )
}
