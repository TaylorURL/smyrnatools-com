import React from 'react'

export const MobileFilterItem = ({ label, children, fullWidth = false }) => (
    <div className={`flex flex-col gap-1.5 ${fullWidth ? 'col-span-2' : ''}`}>
        <span className="text-[12px] font-medium text-text-tertiary">{label}</span>
        {children}
    </div>
)
