import React from 'react'

export function AssetStatisticsEmpty({ icon = 'fa-circle-info', loading, message }) {
    return (
        <div className="flex items-center justify-center gap-2 py-8 text-[12px] text-text-tertiary">
            <i className={`fas ${loading ? 'fa-spinner animate-dv-spin' : icon} text-[14px]`} />
            <span>{message}</span>
        </div>
    )
}
