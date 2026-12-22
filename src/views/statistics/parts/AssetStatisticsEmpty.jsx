import React from 'react'

export function AssetStatisticsEmpty({ icon = 'fa-circle-info', loading, message }) {
    return (
        <div className="flex items-center justify-center gap-2 px-4 py-8 text-center text-[13px] text-text-secondary">
            <i
                className={`fas ${loading ? 'fa-spinner animate-dv-spin motion-reduce:animate-none' : icon} text-[14px]`}
            />
            <span>{message}</span>
        </div>
    )
}
