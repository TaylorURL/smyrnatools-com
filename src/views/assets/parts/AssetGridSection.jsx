import React from 'react'

import { CARD_GRID } from '../../../constants/sections/TopSectionConstants'
import AssetGridCard from './AssetGridCard'

const CARD_DELAY_MS = 40
const LAST_DELAYED_CARD = 12

/** The asset grid. The first cards fade in one after another, the rest together. */
export default function AssetGridSection({
    config,
    getDisplayStatus,
    getStatusDays,
    itemsToRender,
    onSelectItem,
    onShowCommentModal,
    onShowHistoryModal,
    onShowIssueModal,
    onShowOperatorCommentModal,
    onShowOperatorHistoryModal,
    operators,
    plants,
    tractors
}) {
    return (
        <div className={CARD_GRID}>
            {itemsToRender.map((item, index) => {
                const operator = operators?.find((op) => op.employeeId === item.assignedOperator)
                const plant = plants?.find((p) => p.code === item.assignedPlant)
                const tractor = tractors?.find((t) => t.id === item.assignedTractor)
                const isVerified =
                    typeof item.isVerified === 'function' ? item.isVerified(item.latestHistoryDate) : undefined
                const number = config.getModalIdentifier(item)

                return (
                    <div
                        key={item.id}
                        className="h-full animate-fade-in-up motion-reduce:animate-none"
                        style={{ animationDelay: `${Math.min(index, LAST_DELAYED_CARD) * CARD_DELAY_MS}ms` }}
                    >
                        <AssetGridCard
                            config={config}
                            displayStatus={getDisplayStatus(item)}
                            isVerified={isVerified}
                            item={item}
                            onSelect={onSelectItem}
                            onShowCommentModal={() => onShowCommentModal(item.id, number)}
                            onShowHistoryModal={() => onShowHistoryModal(item)}
                            onShowIssueModal={() => onShowIssueModal(item.id, number)}
                            onShowOperatorCommentModal={onShowOperatorCommentModal}
                            onShowOperatorHistoryModal={onShowOperatorHistoryModal}
                            operator={operator}
                            plantName={plant?.name || item.assignedPlant || '---'}
                            statusDays={getStatusDays(item)}
                            tractor={tractor}
                        />
                    </div>
                )
            })}
        </div>
    )
}
