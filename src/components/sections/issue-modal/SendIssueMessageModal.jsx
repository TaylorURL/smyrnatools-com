import React, { useEffect, useId, useRef, useState } from 'react'

import { SEVERITY_TO_TONE } from '../../../constants/issues/IssueModalConstants'
import { usePreferences } from '../../../hooks/preferences/usePreferences'
import MessageService from '../../../services/messages/MessageService'
import { UserService } from '../../../services/users/UserService'
import Badge from '../../badges/Badge'
import Dialog, { DIALOG_INPUT, DIALOG_TEXTAREA, DialogField } from '../../dialogs/Dialog'
import EmptyState from '../../layout/EmptyState'
import ErrorMessage from '../../shell/ErrorMessage'
import { RecipientFieldSkeleton } from './RecipientFieldSkeleton'

const recipientMeta = (mgr) => [mgr.roleName, mgr.plantCode].filter(Boolean).join(' · ')

/** Sends one issue to a teammate as a message attachment. The `Dialog` portal keeps it from
 *  showing under the navigation, and `z-modal-menu` keeps it above the issues dialog. */
function SendIssueMessageModal({ issue, itemNumber, itemType, creatorName, onClose }) {
    const [managers, setManagers] = useState([])
    const [selectedManager, setSelectedManager] = useState(null)
    const [commentary, setCommentary] = useState('')
    const [loading, setLoading] = useState(true)
    const [sending, setSending] = useState(false)
    const [sent, setSent] = useState(false)
    const [error, setError] = useState('')
    const [managerDropdownOpen, setManagerDropdownOpen] = useState(false)
    const dropdownRef = useRef(null)
    const recipientId = useId()
    const { preferences } = usePreferences()
    const regionCode = preferences?.selectedRegion?.code || ''

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setManagerDropdownOpen(false)
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    useEffect(() => {
        let cancelled = false
        const load = async () => {
            setLoading(true)
            try {
                const list = await MessageService.getRegionalRecipients(regionCode)
                if (!cancelled) setManagers(list)
            } catch {
                setError('Failed to load team members')
            }
            setLoading(false)
        }
        load()
        return () => {
            cancelled = true
        }
    }, [regionCode])

    const handleSend = async () => {
        if (!selectedManager || sending) return
        setSending(true)
        setError('')
        try {
            const currentUser = await UserService.getCurrentUser()
            const subject = `Issue on ${itemType} ${itemNumber || ''} — ${issue.severity} Severity`
            const attachment = {
                meta: {
                    issueId: issue.id,
                    issueText: issue.issue,
                    itemNumber,
                    itemType,
                    reportedBy: creatorName,
                    severity: issue.severity
                },
                type: 'issue'
            }
            await MessageService.sendMessage(
                currentUser?.id,
                selectedManager.id,
                subject,
                commentary || issue.issue,
                attachment
            )
            window.dispatchEvent(new Event('messages-refresh'))
            setSent(true)
        } catch (e) {
            setError(e?.message || 'Failed to send message')
        }
        setSending(false)
    }

    const recipientLabel = selectedManager
        ? [`${selectedManager.firstName} ${selectedManager.lastName}`, recipientMeta(selectedManager)]
              .filter(Boolean)
              .join(' · ')
        : 'Select a Recipient'

    const footer = sent ? (
        <button type="button" onClick={onClose} className="btn-primary">
            Done
        </button>
    ) : (
        <>
            <button type="button" onClick={onClose} className="btn-secondary">
                Cancel
            </button>
            <button type="button" onClick={handleSend} disabled={!selectedManager || sending} className="btn-primary">
                {sending ? 'Sending' : 'Send'}
            </button>
        </>
    )

    return (
        <Dialog
            open
            onClose={onClose}
            size="md"
            zClassName="z-modal-menu"
            eyebrow="Send issue to a teammate"
            title={`${itemType} ${itemNumber || 'N/A'}`}
            footer={footer}
        >
            {sent ? (
                <EmptyState icon="fa-paper-plane" title="Message sent">
                    {selectedManager?.firstName} {selectedManager?.lastName} will be notified.
                </EmptyState>
            ) : (
                <div className="flex flex-col gap-4">
                    <div className="rounded-card border border-border-light bg-bg-secondary px-4 py-3">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <Badge tone={SEVERITY_TO_TONE[issue.severity] || 'warning'} size="sm">
                                {issue.severity}
                            </Badge>
                            <span className="text-[12px] text-text-secondary">Reported by {creatorName}</span>
                        </div>
                        <p className="m-0 mt-2 whitespace-pre-wrap break-words text-[13px] leading-relaxed text-text-primary">
                            {issue.issue}
                        </p>
                    </div>

                    <DialogField label="Send to" htmlFor={recipientId}>
                        {loading ? (
                            <RecipientFieldSkeleton />
                        ) : (
                            <div ref={dropdownRef}>
                                <button
                                    id={recipientId}
                                    type="button"
                                    onClick={() => setManagerDropdownOpen((prev) => !prev)}
                                    aria-haspopup="listbox"
                                    aria-expanded={managerDropdownOpen}
                                    aria-label={`Send to: ${recipientLabel}`}
                                    className={`${DIALOG_INPUT} flex cursor-pointer items-center gap-2 text-left`}
                                >
                                    {selectedManager ? (
                                        <span className="min-w-0 flex-1 truncate">
                                            <span className="font-medium">
                                                {selectedManager.firstName} {selectedManager.lastName}
                                            </span>
                                            {recipientMeta(selectedManager) && (
                                                <span className="text-text-secondary">
                                                    {' · '}
                                                    {recipientMeta(selectedManager)}
                                                </span>
                                            )}
                                        </span>
                                    ) : (
                                        <span className="flex-1 text-text-tertiary">Select a Recipient</span>
                                    )}
                                    <i
                                        className={`fas fa-chevron-down text-[12px] text-text-secondary transition-transform duration-150 motion-reduce:transition-none ${
                                            managerDropdownOpen ? 'rotate-180' : ''
                                        }`}
                                        aria-hidden="true"
                                    />
                                </button>
                                {managerDropdownOpen && (
                                    <div
                                        role="listbox"
                                        aria-label="Recipients"
                                        className="mt-1 max-h-[220px] overflow-y-auto rounded-card border border-border-medium bg-bg-primary"
                                    >
                                        {managers.length === 0 ? (
                                            <p className="m-0 px-3 py-3 text-center text-[13px] text-text-secondary">
                                                No team members found
                                            </p>
                                        ) : (
                                            managers.map((mgr) => {
                                                const isSelected = selectedManager?.id === mgr.id
                                                return (
                                                    <button
                                                        type="button"
                                                        key={mgr.id}
                                                        role="option"
                                                        aria-selected={isSelected}
                                                        onClick={() => {
                                                            setSelectedManager(mgr)
                                                            setManagerDropdownOpen(false)
                                                        }}
                                                        className={`flex w-full cursor-pointer flex-col items-start border-0 border-b border-solid border-border-light px-3 py-2 text-left transition-colors duration-150 last:border-b-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent motion-reduce:transition-none ${
                                                            isSelected
                                                                ? 'bg-bg-tertiary font-medium'
                                                                : 'bg-transparent hover:bg-bg-hover'
                                                        }`}
                                                    >
                                                        <span className="text-[13px] text-text-primary">
                                                            {mgr.firstName} {mgr.lastName}
                                                        </span>
                                                        {recipientMeta(mgr) && (
                                                            <span className="text-[12px] font-normal text-text-secondary">
                                                                {recipientMeta(mgr)}
                                                            </span>
                                                        )}
                                                    </button>
                                                )
                                            })
                                        )}
                                    </div>
                                )}
                            </div>
                        )}
                    </DialogField>

                    <DialogField label="Message (optional)" htmlFor="issue-message-textarea">
                        <textarea
                            id="issue-message-textarea"
                            value={commentary}
                            onChange={(e) => setCommentary(e.target.value)}
                            placeholder="Add context, questions or instructions"
                            aria-label="Message"
                            rows="3"
                            className={DIALOG_TEXTAREA}
                        />
                    </DialogField>

                    <ErrorMessage message={error} />
                </div>
            )}
        </Dialog>
    )
}

export default SendIssueMessageModal
