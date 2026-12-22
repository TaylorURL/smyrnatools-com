import React from 'react'

/** Notice shown above the manager cards when the user can't edit them. */
export default function ManagerReadOnlyBanner() {
    return (
        <div className="col-span-full flex gap-3 rounded-card border border-border-light bg-bg-primary p-4">
            <i className="fas fa-lock text-[20px] leading-none text-text-secondary" aria-hidden="true"></i>
            <div>
                <div className="mb-1 font-heading text-[15px] font-semibold leading-tight text-text-primary">
                    View-Only Mode
                </div>
                <div className="text-[13px] leading-normal text-text-secondary">
                    You do not have permission to edit this manager. Contact an administrator if you need to make
                    changes.
                </div>
            </div>
        </div>
    )
}
