import React from 'react'

import { DETAIL_PAGE_CLS } from '../../../constants/sections/DetailFormConstants'
import EmptyState from '../../layout/EmptyState'

export default function DetailViewNotFound({
    className,
    docked,
    notFoundDescription,
    notFoundMessage,
    onBack,
    onClose
}) {
    return (
        <div
            className={`${className} ${docked ? 'h-full' : DETAIL_PAGE_CLS} flex flex-col items-center justify-center bg-bg-secondary`}
        >
            <EmptyState
                icon="fa-search"
                title={notFoundMessage}
                action={
                    !docked && (
                        <button type="button" onClick={onClose || onBack} className="btn-primary">
                            <i className="fas fa-arrow-left text-[12px]" aria-hidden="true"></i> Go Back
                        </button>
                    )
                }
            >
                {notFoundDescription}
            </EmptyState>
        </div>
    )
}
