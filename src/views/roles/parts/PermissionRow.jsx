import React from 'react'

const PermissionRow = ({ permission, onRemove, hasITAccess, isSaving }) => (
    <div className="flex min-h-9 items-center gap-2 rounded-[4px] pl-2 transition-colors duration-150 hover:bg-bg-hover motion-reduce:transition-none">
        <span className="min-w-0 flex-1 break-words font-mono text-[13px] text-text-primary max-md:text-[12px]">
            {permission}
        </span>
        {hasITAccess && (
            <button
                type="button"
                onClick={() => onRemove(permission)}
                disabled={isSaving}
                className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[4px] border-none bg-transparent text-text-tertiary transition-colors duration-150 hover:text-status-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none"
                title="Remove permission"
                aria-label={`Remove permission ${permission}`}
            >
                <i className="fas fa-times text-[12px]" aria-hidden="true" />
            </button>
        )}
    </div>
)

export default PermissionRow
