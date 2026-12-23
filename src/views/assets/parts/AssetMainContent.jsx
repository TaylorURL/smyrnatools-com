import React, { useMemo, useState } from 'react'

import GroupHeading from '../../../components/sections/GroupHeading'
import ListViewModeSection from '../../../components/sections/ListViewModeSection'
import { CARD_GRID } from '../../../constants/sections/TopSectionConstants'
import AssetEmptyState from './AssetEmptyState'
import AssetGridSection from './AssetGridSection'
import AssetPotentialMatches from './AssetPotentialMatches'

const ONE_DAY_MS = 86400000

/** The results area: an empty state, the list or grid, and search hits outside the filters. A config
 *  with `groupItems` gets its results under headings that fold. */
export default function AssetMainContent({
    config,
    data,
    filteredResult,
    filters,
    handleSelectItem,
    modalsRef,
    onAdd,
    renderRow,
    verification
}) {
    const [foldedKeys, setFoldedKeys] = useState(() => new Set())
    const groups = useMemo(
        () => config.groupItems?.(filteredResult.filtered, { isSorted: Boolean(filters.sortKey), plants: data.plants }),
        [config, data.plants, filteredResult.filtered, filters.sortKey]
    )
    const toggleGroup = (key) =>
        setFoldedKeys((keys) => {
            const next = new Set(keys)
            if (!next.delete(key)) next.add(key)
            return next
        })

    const hasPotential = filteredResult.potentialMatches.length > 0
    const hasFiltered = filteredResult.filtered.length > 0

    if (!hasFiltered && !hasPotential) {
        return <AssetEmptyState config={config} filters={filters} onAdd={onAdd} />
    }

    const onShowCommentModal = (id, number) => modalsRef.current?.openCommentModal(id, number)
    const onShowIssueModal = (id, number) => modalsRef.current?.openIssueModal(id, number)
    const onShowHistoryModal = (item) => modalsRef.current?.openHistoryModal(item)
    const onShowOperatorCommentModal = (op) => modalsRef.current?.openOperatorCommentModal(op)
    const onShowOperatorHistoryModal = (op) => modalsRef.current?.openOperatorHistoryModal(op)

    const statusCol = config.listConfig.columns.find((c) => c.type === 'status')
    const getDisplayStatus = (item) => (statusCol?.getDisplayStatus ? statusCol.getDisplayStatus(item) : item.status)
    const getStatusDays = (item) => {
        const dateToUse = item.statusChangedAt || item.createdAt
        if (!dateToUse || item.status === 'Retired') return null
        return Math.max(1, Math.floor((Date.now() - new Date(dateToUse).getTime()) / ONE_DAY_MS))
    }

    const rowHandlers = {
        onComment: onShowCommentModal,
        onHistory: onShowHistoryModal,
        onIssue: onShowIssueModal,
        onVerify: config.hasVerification ? verification.handleVerify : undefined
    }

    const renderCards = (items) => (
        <div className={`${CARD_GRID} max-md:gap-2`}>
            {items.map((item) => renderRow(item, { ...rowHandlers, isCard: true }))}
        </div>
    )

    const renderGroupedCards = () =>
        groups.map(({ items, key, label, status }) => (
            <section key={key} aria-label={label}>
                <div className="sticky top-[var(--sticky-cover-height,0px)] z-raised mb-2 bg-bg-secondary px-1 md:px-3">
                    <GroupHeading
                        count={items.length}
                        isFolded={foldedKeys.has(key)}
                        label={label}
                        onToggle={() => toggleGroup(key)}
                        status={status}
                    />
                </div>
                {!foldedKeys.has(key) && renderCards(items)}
            </section>
        ))

    const renderViewSection = (itemsToRender, itemGroups) =>
        filters.viewMode === 'grid' && config.ListRow ? (
            itemGroups ? (
                renderGroupedCards()
            ) : (
                renderCards(itemsToRender)
            )
        ) : filters.viewMode === 'grid' ? (
            <AssetGridSection
                config={config}
                getDisplayStatus={getDisplayStatus}
                getStatusDays={getStatusDays}
                itemsToRender={itemsToRender}
                onSelectItem={handleSelectItem}
                onShowCommentModal={onShowCommentModal}
                onShowHistoryModal={onShowHistoryModal}
                onShowIssueModal={onShowIssueModal}
                onShowOperatorCommentModal={onShowOperatorCommentModal}
                onShowOperatorHistoryModal={onShowOperatorHistoryModal}
                operators={data.operators}
                plants={data.plants}
                tractors={data.tractors}
            />
        ) : (
            <ListViewModeSection
                colWidths={config.listConfig.colWidths}
                foldedKeys={foldedKeys}
                groups={itemGroups}
                isDense={Boolean(config.ListRow)}
                items={itemsToRender}
                labels={config.listConfig.headerLabels}
                onSort={filters.handleHeaderClick}
                onToggleGroup={toggleGroup}
                pinnedColumn={config.listConfig.columns.findIndex(({ key }) => key === config.primaryField)}
                renderRow={(item) => renderRow(item, rowHandlers)}
                sortDirection={filters.sortDirection}
                sortKey={filters.sortKey}
            />
        )

    return (
        <>
            {hasFiltered ? renderViewSection(filteredResult.filtered, groups) : null}
            {hasPotential ? (
                <AssetPotentialMatches count={filteredResult.potentialMatches.length} hasFiltered={hasFiltered}>
                    {renderViewSection(filteredResult.potentialMatches)}
                </AssetPotentialMatches>
            ) : null}
        </>
    )
}
