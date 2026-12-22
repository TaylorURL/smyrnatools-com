import React from 'react'

import EmptyState from '../../../components/layout/EmptyState'

/** Shown when nothing matches the filters. Offers an add button unless a search is active. */
export default function AssetEmptyState({ config, filters, onAdd }) {
    const hasActiveScope =
        filters.searchText || filters.selectedPlant || (filters.statusFilter && filters.statusFilter !== 'All Statuses')

    return (
        <EmptyState
            icon={config.emptyState.icon}
            title={config.emptyState.title}
            action={
                !filters.searchText && (
                    <button type="button" onClick={onAdd} className="btn-secondary">
                        <i className="fas fa-plus text-[12px]" aria-hidden="true" />
                        {config.emptyState.addLabel}
                    </button>
                )
            }
        >
            {hasActiveScope
                ? 'No items match your search criteria.'
                : `There are no ${config.pluralLabel.toLowerCase()} in the system yet.`}
        </EmptyState>
    )
}
