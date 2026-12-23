import React from 'react'

import { formatCentralDate } from '../../utils/plans/PlanUtility'
import PageHeader from '../layout/PageHeader'

/** Dashboard header: the title, the region and today's date, and the plant filter and refresh
 *  button. `onShowAllPlants` is set while the page is narrowed to some plants. */
export default function DashboardHeader({
    heroRegionSub,
    isLoading = false,
    isMobile,
    onPlantFilterClick,
    onRefresh,
    onShowAllPlants,
    refreshing,
    regionDisplayName
}) {
    const dateLabel = formatCentralDate(new Date(), { day: 'numeric', month: 'long', weekday: 'long' })
    return (
        <PageHeader
            title="Dashboard"
            meta={
                isLoading ? (
                    <span className="my-0.5 block h-4 w-64 max-w-full animate-pulse rounded-[4px] bg-bg-tertiary motion-reduce:animate-none" />
                ) : (
                    <>
                        <span className="font-medium text-text-primary">{regionDisplayName || 'Region'}</span>
                        {heroRegionSub && <span> · {heroRegionSub}</span>}
                        <span className="hidden md:inline"> · {dateLabel}</span>
                    </>
                )
            }
            actions={
                <>
                    {onShowAllPlants && (
                        <button type="button" onClick={onShowAllPlants} className="btn-secondary">
                            All Plants
                        </button>
                    )}
                    {onPlantFilterClick && (
                        <button
                            type="button"
                            onClick={onPlantFilterClick}
                            className="btn-secondary"
                            aria-label="Plants, filter dashboard by plant"
                        >
                            <i className="fas fa-sliders text-[12px]" aria-hidden="true" />
                            {!isMobile && <span>Plants</span>}
                        </button>
                    )}
                    {onRefresh && (
                        <button
                            type="button"
                            onClick={onRefresh}
                            disabled={refreshing}
                            className="btn-secondary w-9 justify-center px-0"
                            title="Refresh"
                            aria-label="Refresh dashboard data"
                        >
                            <i
                                className={`fas fa-arrows-rotate text-[12px] ${refreshing ? 'animate-spin motion-reduce:animate-none' : ''}`}
                                aria-hidden="true"
                            />
                        </button>
                    )}
                </>
            }
        />
    )
}
