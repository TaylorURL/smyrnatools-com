import React from 'react'

import { formatCentralDate } from '../../utils/plans/PlanUtility'
import PageHeader from '../layout/PageHeader'
import Skeleton from '../layout/Skeleton'

/** Dashboard header: the title, the region and today's date. */
export default function DashboardHeader({ heroRegionSub, isLoading = false, regionDisplayName }) {
    const dateLabel = formatCentralDate(new Date(), { day: 'numeric', month: 'long', weekday: 'long' })
    return (
        <PageHeader
            title="Dashboard"
            meta={
                isLoading ? (
                    <Skeleton className="inline-block h-3 w-48" />
                ) : (
                    <>
                        <span className="font-medium text-text-primary">{regionDisplayName || 'Region'}</span>
                        {heroRegionSub && <span> · {heroRegionSub}</span>}
                        <span className="max-lg:hidden"> · {dateLabel}</span>
                    </>
                )
            }
        />
    )
}
