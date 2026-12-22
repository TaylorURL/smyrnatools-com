import React from 'react'

import { DATE_OPTIONS, TYPE_OPTIONS } from '../../../constants/recaps/RecapConstants'
import { formatFieldName } from '../../../utils/recaps/RecapUtility'
import DialogSearchField from '../../dialogs/DialogSearchField'
import Switcher from '../../layout/Switcher'
import { FilterSelect } from '../top-section/FilterSelect'

const PERIOD_LABELS = { all: 'All time', day: '24 hours', month: '30 days', week: '7 days' }
const TYPE_LABELS = { all: 'Everything', mixers: 'Mixers', operators: 'Operators', terminated: 'Terminated' }

/** A signed net change. `positive` says which way is good (more operators is green, more trucks
 *  in the shop is red). */
function NetFigure({ label, positive, value }) {
    const colorClass =
        value === 0 ? 'text-text-primary' : value > 0 === positive ? 'text-status-active' : 'text-status-danger'
    return (
        <span className="inline-flex items-baseline gap-2">
            <span className={`font-heading text-[20px] font-semibold tabular-nums ${colorClass}`}>
                {value > 0 ? `+${value}` : value < 0 ? `−${Math.abs(value)}` : '0'}
            </span>
            <span className="text-[13px] text-text-secondary">{label}</span>
        </span>
    )
}

/** The controls above the change table, plus the net change and count. The parent holds all the
 *  state. */
function RecapFiltersToolbar({
    assetCount,
    availableFields,
    changeCount,
    changeMetrics,
    dateFilter,
    fieldFilter,
    hasActiveFilters,
    onClearFilters,
    onDateFilterChange,
    onFieldFilterChange,
    onSearchQueryChange,
    onTypeFilterChange,
    searchQuery,
    typeFilter
}) {
    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
                <DialogSearchField
                    type="search"
                    label="Search recap by name"
                    className="min-w-[200px] flex-1"
                    placeholder="Search trucks and operators"
                    value={searchQuery}
                    onChange={onSearchQueryChange}
                />
                <Switcher
                    ariaLabel="Period"
                    options={DATE_OPTIONS.map((d) => ({ label: PERIOD_LABELS[d.id] || d.label, value: d.id }))}
                    value={dateFilter}
                    onChange={onDateFilterChange}
                />
                <div className="min-w-[140px] max-md:flex-1">
                    <FilterSelect
                        ariaLabel="Show"
                        options={TYPE_OPTIONS.map((t) => ({ label: TYPE_LABELS[t.id] || t.label, value: t.id }))}
                        value={typeFilter}
                        onChange={onTypeFilterChange}
                    />
                </div>
                {availableFields.length > 1 && (
                    <div className="min-w-[140px] max-md:flex-1">
                        <FilterSelect
                            ariaLabel="Filter by field"
                            options={[
                                { label: 'Every field', value: 'all' },
                                ...availableFields.map((f) => ({ label: formatFieldName(f), value: f }))
                            ]}
                            value={fieldFilter}
                            onChange={onFieldFilterChange}
                        />
                    </div>
                )}
            </div>

            <div className="flex min-h-9 flex-wrap items-center gap-x-6 gap-y-2">
                <NetFigure label="operators" positive value={changeMetrics.operatorsNet} />
                <NetFigure label="runnable" positive value={changeMetrics.runnableNet} />
                <NetFigure label="in the shop" positive={false} value={changeMetrics.downNet} />
                <NetFigure label="transfers" positive value={changeMetrics.transfersNet} />
                <span className="ml-auto flex items-center gap-3 text-[12px] tabular-nums text-text-secondary">
                    {changeCount} change{changeCount === 1 ? '' : 's'} on {assetCount} record
                    {assetCount === 1 ? '' : 's'}
                    {hasActiveFilters && (
                        <button type="button" onClick={onClearFilters} className="btn-secondary">
                            Clear filters
                        </button>
                    )}
                </span>
            </div>
        </div>
    )
}

export default RecapFiltersToolbar
