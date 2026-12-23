import React, { useState } from 'react'

import useDialogClose from '../../hooks/dialogs/useDialogClose'
import Dialog from '../dialogs/Dialog'
import DialogListRow from '../dialogs/DialogListRow'
import DialogSearchField from '../dialogs/DialogSearchField'
import EmptyState from '../layout/EmptyState'

/** Picks the operator or tractor (`noun`) for an asset. Each item gives `id`, `title`, `detail`,
 *  `aside`, `sortKey`, `searchKeys`, `assigned` (on another asset) and `busy` (cannot be picked).
 *  Assigned items are hidden except in read-only mode; the current one always shows. */
export default function AssetAssigneeModal({
    assignedPlant,
    currentValue,
    emptyAction,
    emptyIcon,
    emptyText,
    emptyTitle,
    isOpen,
    items,
    notice,
    noun,
    onClose,
    onRefresh,
    onSelect,
    readOnly
}) {
    const [searchText, setSearchText] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const [sortAvailableFirst, setSortAvailableFirst] = useState(true)
    const { anchorRef, handleClose } = useDialogClose(onClose)

    async function handleRefresh() {
        if (!onRefresh) return
        setIsLoading(true)
        try {
            await onRefresh()
        } finally {
            setIsLoading(false)
        }
    }

    if (!isOpen) return null

    const query = searchText.trim() === '' ? '' : searchText.toLowerCase()
    const rows = items
        .filter(
            (item) =>
                item.id === currentValue ||
                ((readOnly || !item.assigned) &&
                    (!query || item.searchKeys.some((key) => key && key.toLowerCase().includes(query))))
        )
        .sort((a, b) => {
            if (sortAvailableFirst && a.busy !== b.busy) return a.busy ? 1 : -1
            return a.sortKey.localeCompare(b.sortKey)
        })

    return (
        <Dialog
            open
            onClose={handleClose}
            size="md"
            tall
            eyebrow={assignedPlant ? `Plant ${assignedPlant}` : undefined}
            title={`Select ${noun}`}
            zClassName="z-system"
            bodyClassName="p-0"
            toolbar={
                <div className="flex flex-col gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                        <DialogSearchField
                            autoFocus
                            className="min-w-[200px] flex-1"
                            label={`Search ${noun}s`}
                            onChange={setSearchText}
                            placeholder={`Search ${noun}s`}
                            type="search"
                            value={searchText}
                        />
                        <button
                            type="button"
                            aria-pressed={sortAvailableFirst}
                            className={`btn-secondary ${sortAvailableFirst ? 'bg-bg-tertiary' : ''}`}
                            onClick={() => setSortAvailableFirst(!sortAvailableFirst)}
                        >
                            Available First
                        </button>
                        <button
                            type="button"
                            aria-label={`Refresh ${noun} list`}
                            className="btn-secondary"
                            disabled={isLoading}
                            onClick={handleRefresh}
                        >
                            <i className="fas fa-sync text-[12px]" aria-hidden="true" />
                            Refresh
                        </button>
                    </div>
                    <div className="text-xs tabular-nums text-text-secondary">
                        {rows.length} {noun}
                        {rows.length !== 1 ? 's' : ''} found
                    </div>
                    {notice}
                </div>
            }
        >
            <div ref={anchorRef} className="h-full">
                {isLoading ? (
                    <div className="flex h-full min-h-[240px] items-center justify-center gap-2 text-[13px] text-text-secondary">
                        <i className="fas fa-spinner fa-spin motion-reduce:animate-none" aria-hidden="true" />
                        Loading {noun}s
                    </div>
                ) : rows.length === 0 ? (
                    <EmptyState
                        icon={emptyIcon}
                        title={emptyTitle}
                        action={
                            <div className="flex flex-wrap items-center justify-center gap-2">
                                <button type="button" className="btn-secondary" onClick={() => setSearchText('')}>
                                    Reset Search
                                </button>
                                {emptyAction}
                            </div>
                        }
                    >
                        {emptyText}
                    </EmptyState>
                ) : (
                    rows.map((item) => (
                        <DialogListRow
                            key={item.id}
                            current={item.id === currentValue}
                            disabled={!readOnly && item.busy}
                            title={item.title}
                            detail={item.detail}
                            aside={item.aside}
                            onClick={() => {
                                onSelect(item.id)
                                onClose()
                            }}
                        />
                    ))
                )}
            </div>
        </Dialog>
    )
}
