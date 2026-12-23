/* eslint-disable react/forbid-dom-props */
import React from 'react'

import { CARD_GRID } from '../../constants/sections/TopSectionConstants'
import { useIsMobile } from '../../hooks/devices/useIsMobile'
import Skeleton from '../layout/Skeleton'

const DEFAULT_GRID_COUNT = 8
const DEFAULT_LIST_COUNT = 10
const CARD_ROW_WIDTHS = ['w-3/5', 'w-2/5', 'w-1/2', 'w-2/3']
const STAGGER_MS = 60

function SkeletonAssetCard() {
    return (
        <div className="rounded-card border border-border-light bg-bg-primary p-4">
            <Skeleton className="h-5 w-3/5" rounded="rounded-[3px]" />
            <div className="mt-3 flex flex-col gap-3 border-t border-border-light pt-3">
                {CARD_ROW_WIDTHS.map((width) => (
                    <Skeleton key={width} className={`h-4 ${width}`} rounded="rounded-[3px]" />
                ))}
            </div>
        </div>
    )
}

/** Loading placeholder for every list page: the same card grid, or the same table card with its
 *  heading row, with rows as tall as `rowClass` makes them. */
export default function AssetListSkeleton({ viewMode, columnCount = 8, rowClass = 'h-12' }) {
    const isMobile = useIsMobile()
    const status = { 'aria-busy': true, 'aria-live': 'polite', role: 'status' }
    if (viewMode === 'grid' || viewMode === 'board') {
        return (
            <div {...status} className={CARD_GRID}>
                <span className="sr-only">Loading…</span>
                {Array.from({ length: isMobile ? 4 : DEFAULT_GRID_COUNT }, (_, index) => (
                    <div
                        key={index}
                        className="animate-fade-in-up motion-reduce:animate-none"
                        style={{ animationDelay: `${index * STAGGER_MS}ms` }}
                    >
                        <SkeletonAssetCard />
                    </div>
                ))}
            </div>
        )
    }
    return (
        <div
            {...status}
            className="mx-4 mb-6 overflow-hidden rounded-card border border-border-light bg-bg-primary md:mx-6"
        >
            <span className="sr-only">Loading…</span>
            <div className="h-[33px] border-b border-border-light bg-bg-tertiary" />
            {Array.from({ length: DEFAULT_LIST_COUNT }, (_, rowIndex) => (
                <div
                    key={rowIndex}
                    className={`flex ${rowClass} items-center border-b border-border-light last:border-b-0`}
                >
                    {Array.from({ length: columnCount }, (_, index) => (
                        <div key={index} className="min-w-0 flex-1 px-3">
                            <Skeleton
                                className={`h-4 ${CARD_ROW_WIDTHS[index % CARD_ROW_WIDTHS.length]}`}
                                rounded="rounded-[3px]"
                            />
                        </div>
                    ))}
                </div>
            ))}
        </div>
    )
}
