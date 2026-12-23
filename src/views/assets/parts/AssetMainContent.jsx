import React from 'react'

import ListViewModeSection from '../../../components/sections/ListViewModeSection'
import { useIsMobile } from '../../../hooks/devices/useIsMobile'
import AssetEmptyState from './AssetEmptyState'
import AssetGridSection from './AssetGridSection'
import AssetPhoneList from './AssetPhoneList'
import AssetPotentialMatches from './AssetPotentialMatches'
import AssetYardSection from './AssetYardSection'

const ONE_DAY_MS = 86400000

/** A group's count, as "120 of 186" when a group above holds some of the trucks its name covers. */
const countOf = (covers, groupedItems, items) => {
    const covered = covers ? items.filter(covers).length : groupedItems.length
    return covered > groupedItems.length ? `${groupedItems.length} of ${covered}` : String(groupedItems.length)
}

/** Splits items into the config's headed groups, keeping their order within each. A group the config
 *  does not place goes last. */
const groupItems = ({ listGroupCovers, listGroupOf, listGroupOrder }, items) => {
    const byLabel = new Map(listGroupOrder.map((label) => [label, []]))
    items.forEach((item) => {
        const label = listGroupOf(item) || 'Other'
        if (!byLabel.has(label)) byLabel.set(label, [])
        byLabel.get(label).push(item)
    })
    return Array.from(byLabel, ([label, groupedItems]) => ({
        count: countOf(listGroupCovers?.[label], groupedItems, items),
        items: groupedItems,
        label
    })).filter((group) => group.items.length > 0)
}

/** The results area: an empty state, the board, list or grid, and search hits outside the filters. */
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
    const isMobile = useIsMobile()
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
        const dateToUse = item.statusChangedAt
        if (!dateToUse || item.status === 'Retired') return null
        return Math.max(1, Math.floor((Date.now() - new Date(dateToUse).getTime()) / ONE_DAY_MS))
    }

    const rowHandlers = {
        onComment: onShowCommentModal,
        onHistory: onShowHistoryModal,
        onIssue: onShowIssueModal,
        onVerify: config.hasVerification ? verification.handleVerify : undefined
    }

    const renderViewSection = (itemsToRender) => {
        if (filters.viewMode === 'board' && config.yardFleet) {
            return (
                <AssetYardSection
                    fleetKey={config.yardFleet}
                    isPartial={Boolean(filters.searchText || filters.statusFilter)}
                    items={itemsToRender}
                    modalsRef={modalsRef}
                    onSelectItem={handleSelectItem}
                    onVerify={verification.handleVerify}
                    operators={data.operators}
                    plants={data.plants}
                />
            )
        }
        const groups = config.listGroupOf && filters.viewMode !== 'grid' ? groupItems(config, itemsToRender) : null
        if (groups && isMobile) {
            return (
                <AssetPhoneList
                    fleetKey={config.yardFleet}
                    groups={groups}
                    onSelectItem={handleSelectItem}
                    operators={data.operators}
                />
            )
        }
        return filters.viewMode === 'grid' ? (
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
                groups={groups}
                items={itemsToRender}
                labels={config.listConfig.headerLabels}
                onSort={filters.handleHeaderClick}
                pinnedColumn={config.listConfig.columns.findIndex(({ key }) => key === config.primaryField)}
                renderRow={(item) => renderRow(item, rowHandlers)}
                sortDirection={filters.sortDirection}
                sortKey={filters.sortKey}
            />
        )
    }

    return (
        <>
            {hasFiltered ? renderViewSection(filteredResult.filtered) : null}
            {hasPotential ? (
                <AssetPotentialMatches count={filteredResult.potentialMatches.length} hasFiltered={hasFiltered}>
                    {renderViewSection(filteredResult.potentialMatches)}
                </AssetPotentialMatches>
            ) : null}
        </>
    )
}
