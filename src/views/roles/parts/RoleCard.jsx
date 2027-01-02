import React, { useState } from 'react'

import Badge from '../../../components/badges/Badge'
import { DIALOG_INPUT } from '../../../components/dialogs/Dialog'
import { NAMESPACE_ICONS } from '../../../constants/roles/PermissionConstants'
import { getNamespace } from '../../../utils/roles/PermissionUtility'
import PermissionRow from './PermissionRow'

const PASTE_STATUS_TIMEOUT_MS = 2000
const COPY_STATUS_TIMEOUT_MS = 1500
const ELEVATED_WEIGHT_THRESHOLD = 75
const FIGURE = 'inline-block font-medium tabular-nums text-text-primary md:w-7 md:text-right'
const PASTE_STATUS_TEXT = { error: 'text-status-danger', info: 'text-text-secondary', success: 'text-status-active' }

/** One role, collapsed until opened. Permissions are grouped by the part before the first dot;
 *  Copy puts one per line, so Paste on another role adds to it. */
const RoleCard = ({
    role,
    isExpanded,
    onToggle,
    hasITAccess,
    onRemovePermission,
    onAddPermission,
    onPastePermissions,
    onEditWeight,
    savingPerms
}) => {
    const [addingPerm, setAddingPerm] = useState(false)
    const [newPerm, setNewPerm] = useState('')
    const [copied, setCopied] = useState(false)
    const [pasteStatus, setPasteStatus] = useState(null)
    const permissions = Array.isArray(role.permissions) ? [...role.permissions].sort() : []
    const namespaces = [...new Set(permissions.map(getNamespace))].sort()
    const isElevated = (role.weight || 0) > ELEVATED_WEIGHT_THRESHOLD

    const handleAddPerm = () => {
        const trimmed = newPerm.trim()
        if (!trimmed) return
        onAddPermission(role.id, trimmed)
        setNewPerm('')
        setAddingPerm(false)
    }

    const handlePastePermissions = async () => {
        try {
            const text = await navigator.clipboard.readText()
            const incoming = text
                .split(/\r?\n/)
                .map((line) => line.trim())
                .filter(Boolean)
            if (incoming.length === 0) {
                setPasteStatus({ text: 'Clipboard is empty', type: 'error' })
                setTimeout(() => setPasteStatus(null), PASTE_STATUS_TIMEOUT_MS)
                return
            }
            const existing = new Set(permissions)
            const toAdd = incoming.filter((p) => !existing.has(p))
            if (toAdd.length === 0) {
                setPasteStatus({ text: 'Already has all', type: 'info' })
                setTimeout(() => setPasteStatus(null), PASTE_STATUS_TIMEOUT_MS)
                return
            }
            await onPastePermissions(role.id, [...permissions, ...toAdd])
            setPasteStatus({ text: `Added ${toAdd.length}`, type: 'success' })
            setTimeout(() => setPasteStatus(null), PASTE_STATUS_TIMEOUT_MS)
        } catch {
            setPasteStatus({ text: 'Paste failed', type: 'error' })
            setTimeout(() => setPasteStatus(null), PASTE_STATUS_TIMEOUT_MS)
        }
    }

    const handleCopyPermissions = async () => {
        if (permissions.length === 0) return
        try {
            await navigator.clipboard.writeText(permissions.join('\n'))
            setCopied(true)
            setTimeout(() => setCopied(false), COPY_STATUS_TIMEOUT_MS)
        } catch {
            const textarea = document.createElement('textarea')
            textarea.value = permissions.join('\n')
            document.body.appendChild(textarea)
            textarea.select()
            document.execCommand('copy')
            document.body.removeChild(textarea)
            setCopied(true)
            setTimeout(() => setCopied(false), COPY_STATUS_TIMEOUT_MS)
        }
    }

    return (
        <div>
            <button
                type="button"
                aria-expanded={isExpanded}
                onClick={onToggle}
                className="flex w-full cursor-pointer items-center gap-4 border-none bg-transparent px-4 py-3 text-left transition-colors duration-150 hover:bg-bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent motion-reduce:transition-none"
            >
                <span className="flex min-w-0 flex-1 flex-col gap-x-4 gap-y-1 md:flex-row md:items-center">
                    <span className="flex min-w-0 flex-1 items-center gap-2 max-md:flex-wrap">
                        <span className="font-heading text-[15px] font-semibold text-text-primary md:truncate">
                            {role.name}
                        </span>
                        {isElevated && (
                            <Badge tone="warning" icon="bolt" title="Weight exceeds elevated threshold">
                                Elevated
                            </Badge>
                        )}
                    </span>
                    {/* Fixed columns, so each figure sits under the one above it down the list. */}
                    <span className="grid shrink-0 grid-cols-[64px_80px_128px] text-[13px] text-text-secondary">
                        <span className="flex items-center gap-2">
                            <i className="fas fa-scale-balanced text-[12px] text-text-tertiary" aria-hidden="true" />
                            <span className={FIGURE}>{role.weight || 0}</span>
                        </span>
                        <span>
                            <span className={FIGURE}>{permissions.length}</span> perms
                        </span>
                        <span>
                            <span className={FIGURE}>{namespaces.length}</span> namespaces
                        </span>
                    </span>
                </span>
                <i
                    className={`fas fa-chevron-down text-[12px] text-text-tertiary transition-transform duration-200 motion-reduce:transition-none ${isExpanded ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                />
            </button>

            {isExpanded && (
                <div className="border-t border-border-light animate-fade-in motion-reduce:animate-none">
                    <div className="flex flex-wrap items-center gap-2 border-b border-border-light bg-bg-secondary px-4 py-3">
                        {hasITAccess && (
                            <>
                                <button type="button" onClick={() => setAddingPerm(true)} className="btn-secondary">
                                    <i className="fas fa-plus text-[12px]" aria-hidden="true" />
                                    Add Permission
                                </button>
                                <button type="button" onClick={() => onEditWeight(role)} className="btn-secondary">
                                    <i className="fas fa-balance-scale text-[12px]" aria-hidden="true" />
                                    Edit Weight
                                </button>
                            </>
                        )}
                        <div className="flex items-center gap-2 md:ml-auto">
                            <button
                                type="button"
                                onClick={handleCopyPermissions}
                                disabled={permissions.length === 0}
                                className="btn-secondary"
                                title="Copy all permission nodes, one per line"
                            >
                                <i
                                    className={`fas ${copied ? 'fa-check' : 'fa-copy'} text-[12px]`}
                                    aria-hidden="true"
                                />
                                {copied ? 'Copied' : 'Copy'}
                            </button>
                            {hasITAccess && (
                                <button
                                    type="button"
                                    onClick={handlePastePermissions}
                                    className="btn-secondary"
                                    title="Paste permissions from clipboard, merging with existing"
                                >
                                    <i className="fas fa-paste text-[12px]" aria-hidden="true" />
                                    Paste
                                </button>
                            )}
                            {pasteStatus && (
                                <span
                                    className={`text-[12px] font-medium animate-fade-in-fast motion-reduce:animate-none md:order-first ${PASTE_STATUS_TEXT[pasteStatus.type]}`}
                                    role="status"
                                    aria-live="polite"
                                >
                                    {pasteStatus.text}
                                </span>
                            )}
                        </div>
                    </div>

                    {addingPerm && (
                        <div className="flex flex-wrap items-center gap-2 border-b border-border-light px-4 py-3 animate-fade-slide-in motion-reduce:animate-none">
                            <input
                                type="text"
                                value={newPerm}
                                onChange={(e) => setNewPerm(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleAddPerm()}
                                placeholder="e.g. reports.qc_strength"
                                autoFocus
                                className={`${DIALOG_INPUT} min-w-0 max-w-xl flex-1 basis-48`}
                                aria-label="New permission node"
                            />
                            <button
                                type="button"
                                onClick={handleAddPerm}
                                disabled={!newPerm.trim()}
                                className="btn-secondary"
                            >
                                Add
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setAddingPerm(false)
                                    setNewPerm('')
                                }}
                                className="btn-secondary"
                            >
                                Cancel
                            </button>
                        </div>
                    )}

                    <div className="flex flex-col gap-4 p-4">
                        {permissions.length === 0 && (
                            <p className="m-0 text-sm text-text-secondary">No permissions assigned</p>
                        )}
                        {namespaces.map((ns) => {
                            const nsPerms = permissions.filter((p) => getNamespace(p) === ns)
                            return (
                                <div key={ns}>
                                    <div className="flex items-center gap-2 text-[12px] text-text-secondary">
                                        <i
                                            className={`fas ${NAMESPACE_ICONS[ns] || 'fa-key'} w-4 text-center text-text-tertiary`}
                                            aria-hidden="true"
                                        />
                                        <span className="font-medium">{ns}</span>
                                        <span className="tabular-nums">{nsPerms.length}</span>
                                    </div>
                                    <div className="mt-1 grid grid-cols-[repeat(auto-fill,minmax(min(280px,100%),1fr))] gap-x-4 pl-4">
                                        {nsPerms.map((perm) => (
                                            <PermissionRow
                                                key={perm}
                                                permission={perm}
                                                hasITAccess={hasITAccess}
                                                isSaving={savingPerms.has(`${role.id}:${perm}`)}
                                                onRemove={(p) => onRemovePermission(role.id, p)}
                                            />
                                        ))}
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                </div>
            )}
        </div>
    )
}

export default RoleCard
