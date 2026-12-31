import React, { useCallback, useEffect, useRef, useState } from 'react'

import { SEVERITY_TO_BAR, SEVERITY_TO_TONE } from '../../constants/issues/IssueModalConstants'
import { UserService } from '../../services/users/UserService'
import Badge from '../badges/Badge'
import ConfirmDialog from '../dialogs/ConfirmDialog'
import Dialog, { DIALOG_TEXTAREA } from '../dialogs/Dialog'
import EmptyState from '../layout/EmptyState'
import Skeleton, { SkeletonStack } from '../layout/Skeleton'
import Switcher from '../layout/Switcher'
import ErrorMessage from '../shell/ErrorMessage'
import DockedPanel from './DockedPanel'
import SendIssueMessageModal from './issue-modal/SendIssueMessageModal'
import KeepPermanentSwitch from './notes/KeepPermanentSwitch'
import NoteAction from './notes/NoteAction'
import NoteRow from './notes/NoteRow'
import NoteRowSkeleton from './notes/NoteRowSkeleton'
import NoteTabs from './notes/NoteTabs'

const SEVERITY_OPTIONS = ['Low', 'Medium', 'High'].map((sev) => ({ label: sev, value: sev }))

/** Issues for one asset with a composer. `displayMode: 'panel'` shows it as a card beside the
 *  list instead of a dialog. */
function IssueModalSection({ itemId, itemNumber, itemType, onClose, service, displayMode = 'modal' }) {
    const [issues, setIssues] = useState([])
    const [newIssue, setNewIssue] = useState('')
    const [severity, setSeverity] = useState('Medium')
    const [permanent, setPermanent] = useState(false)
    const [isLoading, setIsLoading] = useState(true)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [error, setError] = useState(null)
    const [userNames, setUserNames] = useState({})
    const [canDelete, setCanDelete] = useState(false)
    const [activeTab, setActiveTab] = useState('open')
    const [messageIssue, setMessageIssue] = useState(null)
    const [pendingDeleteId, setPendingDeleteId] = useState(null)

    // A stable close handler keeps a re-render from pulling focus out of the composer. While a
    // dialog on top is open, Escape closes only that one.
    const onCloseRef = useRef(onClose)
    const nestedOpenRef = useRef(false)
    useEffect(() => {
        onCloseRef.current = onClose
        nestedOpenRef.current = pendingDeleteId !== null || messageIssue !== null
    }, [onClose, pendingDeleteId, messageIssue])
    const handleDialogClose = useCallback(() => {
        if (!nestedOpenRef.current) onCloseRef.current()
    }, [])
    const closeMessage = useCallback(() => setMessageIssue(null), [])
    const cancelDelete = useCallback(() => setPendingDeleteId(null), [])

    useEffect(() => {
        async function checkDeletePermission() {
            try {
                const currentUser = await UserService.getCurrentUser()
                const userId = currentUser?.id || null
                if (userId) {
                    const hasPermission = await UserService.hasPermission(userId, 'detailview.bypass.plantrestriction')
                    setCanDelete(hasPermission)
                }
            } catch {
                setCanDelete(false)
            }
        }
        checkDeletePermission()
    }, [])

    const sortedIssues = [...issues].sort((a, b) => new Date(b.time_created) - new Date(a.time_created))
    const openIssues = sortedIssues.filter((issue) => !issue.time_completed)
    const resolvedIssues = sortedIssues.filter((issue) => issue.time_completed)

    // The panel keeps its place while the asset changes, so only the newest load of the asset now
    // shown may fill it.
    const shownItemRef = useRef(itemId)
    const latestLoadRef = useRef(0)
    const fetchIssues = useCallback(async () => {
        if (shownItemRef.current !== itemId) return
        const load = ++latestLoadRef.current
        const isLatest = () => latestLoadRef.current === load
        setIsLoading(true)
        setError(null)
        try {
            const fetchedIssues = await service.fetchIssues(itemId)
            if (!isLatest()) return
            setIssues(Array.isArray(fetchedIssues) ? fetchedIssues : [])
            const userIds = new Set()
            fetchedIssues.forEach((issue) => {
                if (issue.created_by) userIds.add(issue.created_by)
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
            setError('Failed to load issues. Please try again.')
            setIssues([])
        } finally {
            if (isLatest()) setIsLoading(false)
        }
    }, [itemId, service])

    useEffect(() => {
        shownItemRef.current = itemId
        if (itemId) fetchIssues()
    }, [itemId, fetchIssues])

    const handleDeleteIssue = (issueId) => setPendingDeleteId(issueId)

    const confirmDeleteIssue = async () => {
        const issueId = pendingDeleteId
        setPendingDeleteId(null)
        try {
            await service.deleteIssue(issueId)
            fetchIssues()
        } catch {
            setError('Failed to delete issue. Please try again.')
        }
    }

    const handleCompleteIssue = async (issueId) => {
        try {
            await service.completeIssue(issueId)
            fetchIssues()
        } catch {
            setError('Failed to complete issue. Please try again.')
        }
    }

    const handleAddIssue = async (e) => {
        e.preventDefault()
        if (!newIssue.trim()) {
            setError('Please enter an issue description')
            return
        }
        setIsSubmitting(true)
        setError(null)
        try {
            const currentUser = await UserService.getCurrentUser()
            const userId = currentUser?.id || null
            if (!userId) {
                setError('You must be logged in to add an issue')
                return
            }
            await service.addIssue(itemId, newIssue, severity, userId, permanent)
            setNewIssue('')
            setSeverity('Medium')
            setPermanent(false)
            fetchIssues()
        } catch (err) {
            setError(err.message || 'Failed to add issue. Please try again.')
        } finally {
            setIsSubmitting(false)
        }
    }

    const getCreatorName = (issue) => {
        if (issue.created_by && userNames[issue.created_by]) return userNames[issue.created_by]
        return 'Unknown'
    }

    const displayIssues = activeTab === 'open' ? openIssues : resolvedIssues
    const isPanel = displayMode === 'panel'
    const isSubmitDisabled = isSubmitting || !newIssue.trim()
    const title = 'Issues'
    const eyebrow = [itemType, itemNumber || itemId].filter(Boolean).join(' ')
    const noun = String(itemType || 'item').toLowerCase()

    const toolbar = (
        <NoteTabs
            activeTab={activeTab}
            isLoading={isLoading}
            onChange={setActiveTab}
            tabs={[
                { count: openIssues.length, id: 'open', label: 'Open' },
                { count: resolvedIssues.length, id: 'resolved', label: 'Resolved' }
            ]}
        />
    )

    // Newest first with the composer below on the Open tab. "Keep" is chosen only when reporting
    // and can't be changed afterward.
    const body = (
        <>
            {error && activeTab !== 'open' && (
                <div className="px-6 pt-4">
                    <ErrorMessage message={error} onDismiss={() => setError(null)} />
                </div>
            )}

            {isLoading ? (
                <SkeletonStack count={3} gapClassName="gap-0">
                    {() => <NoteRowSkeleton lead={<Skeleton className="w-1 self-stretch" rounded="rounded-full" />} />}
                </SkeletonStack>
            ) : displayIssues.length === 0 ? (
                <EmptyState icon="fa-wrench" title={activeTab === 'open' ? 'No open issues' : 'No resolved issues yet'}>
                    {activeTab === 'open'
                        ? 'Report one below when something needs fixing.'
                        : 'Issues marked resolved, including ones that timed out, show up here.'}
                </EmptyState>
            ) : (
                <ul className="m-0 list-none p-0">
                    {displayIssues.map((issue) => (
                        <NoteRow
                            key={issue.id}
                            lead={
                                <span
                                    aria-hidden="true"
                                    className={`w-1 shrink-0 self-stretch rounded-full ${
                                        SEVERITY_TO_BAR[issue.severity] || SEVERITY_TO_BAR.Medium
                                    }`}
                                />
                            }
                            author={getCreatorName(issue)}
                            createdAt={issue.time_created}
                            text={issue.issue}
                            textLeads
                            permanent={issue.permanent}
                            resolved={!!issue.time_completed}
                            autoResolved={issue.auto_resolved === true}
                            resolvedAt={issue.time_completed}
                            actions={
                                <>
                                    {!issue.time_completed && (
                                        <>
                                            <NoteAction onClick={() => handleCompleteIssue(issue.id)} tone="success">
                                                Resolve
                                            </NoteAction>
                                            <NoteAction label="Send message" onClick={() => setMessageIssue(issue)}>
                                                Message
                                            </NoteAction>
                                        </>
                                    )}
                                    {canDelete && (
                                        <NoteAction
                                            label="Delete issue"
                                            onClick={() => handleDeleteIssue(issue.id)}
                                            tone="danger"
                                        >
                                            Delete
                                        </NoteAction>
                                    )}
                                </>
                            }
                        >
                            <Badge tone={SEVERITY_TO_TONE[issue.severity] || 'warning'} size="xs">
                                {issue.severity}
                            </Badge>
                        </NoteRow>
                    ))}
                </ul>
            )}
        </>
    )

    const composer =
        activeTab === 'open' ? (
            <form onSubmit={handleAddIssue} className="flex w-full flex-col gap-2" aria-label="Report a new issue">
                <span className="text-[12px] font-medium text-text-secondary">Report a new issue</span>
                <ErrorMessage message={error} onDismiss={() => setError(null)} />
                <textarea
                    value={newIssue}
                    onChange={(e) => setNewIssue(e.target.value)}
                    placeholder={`What's wrong with this ${noun}?`}
                    aria-label="Describe the issue"
                    disabled={isSubmitting}
                    rows="3"
                    className={`${DIALOG_TEXTAREA} !min-h-[72px]`}
                />
                <div className="flex items-center gap-3">
                    <span className="text-[12px] font-medium text-text-secondary">Severity</span>
                    <Switcher ariaLabel="Severity" onChange={setSeverity} options={SEVERITY_OPTIONS} value={severity} />
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
                    <KeepPermanentSwitch
                        checked={permanent}
                        disabled={isSubmitting}
                        noun="issue"
                        onChange={setPermanent}
                    />
                    <button type="submit" disabled={isSubmitDisabled} className="btn-primary ml-auto">
                        {isSubmitting ? 'Reporting' : 'Report issue'}
                    </button>
                </div>
            </form>
        ) : null

    const overlays = (
        <>
            {messageIssue && (
                <SendIssueMessageModal
                    issue={messageIssue}
                    itemNumber={itemNumber}
                    itemType={itemType}
                    creatorName={getCreatorName(messageIssue)}
                    onClose={closeMessage}
                />
            )}
            <ConfirmDialog
                isOpen={pendingDeleteId !== null}
                onConfirm={confirmDeleteIssue}
                onCancel={cancelDelete}
                title="Delete this issue?"
                message="This can't be undone."
                confirmLabel="Delete"
                variant="danger"
            />
        </>
    )

    if (isPanel) {
        return (
            <>
                <DockedPanel onClose={onClose} eyebrow={eyebrow} title={title} toolbar={toolbar} footer={composer}>
                    {body}
                </DockedPanel>
                {overlays}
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
            {overlays}
        </>
    )
}

export default IssueModalSection
