import React from 'react'

export const MobileFilterItem = ({ label, children, fullWidth = false }) => (
    <div className={`flex min-w-0 flex-col gap-1 ${fullWidth ? 'col-span-2' : ''}`}>
        <span className="text-[12px] font-medium text-text-secondary">{label}</span>
        {children}
    </div>
)
