import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'

import { usePreferences } from '../../hooks/preferences/usePreferences'
import MessageService from '../../services/messages/MessageService'
import { UserService } from '../../services/users/UserService'
import Dialog, { DIALOG_INPUT, DIALOG_TEXTAREA, DialogField } from '../dialogs/Dialog'
import DialogListRow from '../dialogs/DialogListRow'
import DialogSearchField from '../dialogs/DialogSearchField'
import EmptyState from '../layout/EmptyState'
import Skeleton, { SkeletonStack } from '../layout/Skeleton'
import ErrorMessage from '../shell/ErrorMessage'

const recipientMeta = (mgr) => [mgr.roleName, mgr.plantCode].filter(Boolean).join(' · ')

/** Sends one asset to someone in the selected region as a message attachment. A successful send
 *  fires a `messages-refresh` window event so open inboxes update.
 * @param {object} props.item - The asset item being sent; `id` and `status` go into the attachment.
 * @param {string} props.itemNumber - Display identifier (truck #, trailer #, etc.)
 * @param {string} props.itemType - Asset type label ("Tractor", "Trailer", etc.)
 * @param {function} props.onClose - Close handler
 */
export default function SendAssetMessageModal({ item, itemNumber, itemType, onClose }) {
    const [managers, setManagers] = useState([])
    const [selectedManager, setSelectedManager] = useState(null)
    const [commentary, setCommentary] = useState('')
    const [loading, setLoading] = useState(true)
    const [sending, setSending] = useState(false)
    const [sent, setSent] = useState(false)
    const [error, setError] = useState('')
    const [dropdownOpen, setDropdownOpen] = useState(false)
    const [recipientSearch, setRecipientSearch] = useState('')
    const dropdownRef = useRef(null)
    const searchRef = useRef(null)
    const recipientId = useId()
    const messageId = useId()
    const { preferences } = usePreferences()
    const regionCode = preferences?.selectedRegion?.code || ''

    // A stable close handler: a new one on each parent re-render would make the Dialog pull
    // focus out of the field being typed in.
    const onCloseRef = useRef(onClose)
    useEffect(() => {
        onCloseRef.current = onClose
    }, [onClose])
    const handleClose = useCallback(() => onCloseRef.current(), [])

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setDropdownOpen(false)
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    // The search box appears after the dialog has opened, so Dialog's own
    // autofocus has already run; focus it here each time the list opens.
    useEffect(() => {
        if (dropdownOpen) searchRef.current?.focus()
    }, [dropdownOpen])

    useEffect(() => {
        let cancelled = false
        async function load() {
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

    const filteredManagers = useMemo(() => {
        const query = recipientSearch.trim().toLowerCase()
        if (!query) return managers
        return managers.filter((mgr) => {
            const fullName = `${mgr.firstName || ''} ${mgr.lastName || ''}`.toLowerCase()
            const role = (mgr.roleName || '').toLowerCase()
            const plant = (mgr.plantCode || '').toLowerCase()
            return fullName.includes(query) || role.includes(query) || plant.includes(query)
        })
    }, [managers, recipientSearch])

    const handleSend = async () => {
        if (!selectedManager || sending) return
        setSending(true)
        setError('')
        try {
            const currentUser = await UserService.getCurrentUser()
            const subject = `${itemType} ${itemNumber || ''} — ${item.status || 'Unknown'} Status`
            const attachment = {
                meta: { itemId: item.id, itemNumber, itemType, status: item.status },
                type: 'asset'
            }
            await MessageService.sendMessage(
                currentUser?.id,
                selectedManager.id,
                subject,
                commentary || `${itemType} ${itemNumber || 'N/A'} — Status: ${item.status || 'Unknown'}`,
                attachment
            )
            window.dispatchEvent(new Event('messages-refresh'))
            setSent(true)
        } catch (e) {
            setError(e?.message || 'Failed to send message')
        }
        setSending(false)
    }

    const disabled = !selectedManager || sending

    const recipientLabel = selectedManager
        ? [`${selectedManager.firstName} ${selectedManager.lastName}`, recipientMeta(selectedManager)]
              .filter(Boolean)
              .join(' · ')
        : 'Select a recipient'

    const footer = sent ? (
        <button type="button" onClick={handleClose} className="btn-primary">
            Done
        </button>
    ) : (
        <>
            <button type="button" onClick={handleClose} className="btn-secondary">
                Cancel
            </button>
            <button type="button" onClick={handleSend} disabled={disabled} className="btn-primary">
                {sending ? 'Sending' : 'Send'}
            </button>
        </>
    )

    return (
        <Dialog
            open
            onClose={handleClose}
            size="md"
            zClassName="z-modal-menu"
            eyebrow="Send to a teammate"
            title={`${itemType} ${itemNumber || 'N/A'}`}
            description={`Status: ${item.status || 'Unknown'}`}
            footer={footer}
        >
            {sent ? (
                <EmptyState icon="fa-paper-plane" title="Message sent">
                    Sent to {selectedManager?.firstName} {selectedManager?.lastName}.
                </EmptyState>
            ) : (
                <div className="flex flex-col gap-4">
                    <DialogField label="Send to" htmlFor={recipientId}>
                        {loading ? (
                            <SkeletonStack count={1} gapClassName="gap-0">
                                {() => <Skeleton className="h-9 w-full" rounded="rounded-[4px]" />}
                            </SkeletonStack>
                        ) : (
                            <div ref={dropdownRef}>
                                <button
                                    id={recipientId}
                                    type="button"
                                    onClick={() => setDropdownOpen((prev) => !prev)}
                                    aria-haspopup="listbox"
                                    aria-expanded={dropdownOpen}
                                    aria-label={
                                        selectedManager ? `Select recipient: ${recipientLabel}` : recipientLabel
                                    }
                                    className={`${DIALOG_INPUT} flex cursor-pointer items-center gap-2 text-left`}
                                >
                                    {selectedManager ? (
                                        <span className="min-w-0 flex-1 truncate">
                                            <span className="font-medium">
                                                {selectedManager.firstName} {selectedManager.lastName}
                                            </span>
                                            {recipientMeta(selectedManager) && (
                                                <span className="text-text-tertiary">
                                                    {' · '}
                                                    {recipientMeta(selectedManager)}
                                                </span>
                                            )}
                                        </span>
                                    ) : (
                                        <span className="flex-1 text-text-tertiary">Select a recipient</span>
                                    )}
                                    <i
                                        className={`fas fa-chevron-down text-[12px] text-text-secondary transition-transform duration-150 motion-reduce:transition-none ${
                                            dropdownOpen ? 'rotate-180' : ''
                                        }`}
                                        aria-hidden="true"
                                    />
                                </button>

                                {dropdownOpen && (
                                    <div className="mt-1 overflow-hidden rounded-card border border-border-light bg-bg-primary">
                                        <div className="border-b border-border-light p-2">
                                            <DialogSearchField
                                                inputRef={searchRef}
                                                label="Search recipients"
                                                onChange={setRecipientSearch}
                                                placeholder="Search recipients"
                                                type="search"
                                                value={recipientSearch}
                                            />
                                        </div>

                                        {/* The box draws its own bottom edge, so the last row drops its rule. */}
                                        <div
                                            role={filteredManagers.length > 0 ? 'listbox' : undefined}
                                            aria-label={filteredManagers.length > 0 ? 'Recipients' : undefined}
                                            className="max-h-[220px] overflow-y-auto [&>button:last-child]:border-b-0"
                                        >
                                            {filteredManagers.length === 0 ? (
                                                <p className="m-0 px-6 py-3 text-center text-[13px] text-text-secondary">
                                                    {managers.length === 0 ? 'No team members found' : 'No matches'}
                                                </p>
                                            ) : (
                                                filteredManagers.map((mgr) => (
                                                    <DialogListRow
                                                        key={mgr.id}
                                                        role="option"
                                                        current={selectedManager?.id === mgr.id}
                                                        onClick={() => {
                                                            setSelectedManager(mgr)
                                                            setDropdownOpen(false)
                                                            setRecipientSearch('')
                                                        }}
                                                        title={[mgr.firstName, mgr.lastName].filter(Boolean).join(' ')}
                                                        detail={recipientMeta(mgr)}
                                                    />
                                                ))
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </DialogField>

                    <DialogField label="Message (optional)" htmlFor={messageId}>
                        <textarea
                            id={messageId}
                            value={commentary}
                            onChange={(e) => setCommentary(e.target.value)}
                            placeholder="Add a note"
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
