import React from 'react'

import { formatDate, formatFieldName, formatValue, isTerminatedGroup } from '../../../utils/recaps/RecapUtility'
import { ValueChange } from '../../histories/TimelineItem'
import EmptyState from '../../layout/EmptyState'
import Skeleton from '../../layout/Skeleton'

const COLUMNS = ['When', 'Record', 'Field', 'Change', 'By']
const SKELETON_WIDTHS = ['w-16', 'w-28', 'w-20', 'w-48', 'w-24']

/** Every recap change in one table, newest first: when, what, which field, old and new value, and
 *  who. The dialog body scrolls it both ways; on a phone the first column stays put. */
function RecapChangeTable({ isLoading, operatorNames, rows, userNames }) {
    if (!isLoading && rows.length === 0) {
        return (
            <EmptyState icon="fa-history" title="No changes in this period">
                Try a longer period or clear the filters.
            </EmptyState>
        )
    }
    return (
        <>
            {isLoading && (
                <span role="status" className="sr-only">
                    Loading changes
                </span>
            )}
            <table
                aria-label="Changes"
                aria-busy={isLoading}
                className="w-full min-w-[680px] border-separate border-spacing-0 text-left text-[13px] text-text-primary [&_td]:border-b [&_td]:border-border-light [&_td]:px-3 [&_td]:py-2 [&_td]:align-baseline [&_tr>:first-child]:pl-6 max-md:[&_tr>:first-child]:sticky max-md:[&_tr>:first-child]:left-0 max-md:[&_tr>:first-child]:border-r [&_tr>:last-child]:pr-6"
            >
                <thead>
                    <tr>
                        {COLUMNS.map((label) => (
                            <th
                                key={label}
                                scope="col"
                                className="sticky top-0 z-20 whitespace-nowrap border-b border-border-light bg-bg-tertiary px-3 py-2 text-xs font-medium text-text-secondary first:z-30"
                            >
                                {label}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {isLoading
                        ? Array.from({ length: 10 }, (_, index) => (
                              <tr key={index}>
                                  {SKELETON_WIDTHS.map((width) => (
                                      <td key={width} className="bg-bg-primary">
                                          <Skeleton className={`my-1 h-3 ${width}`} />
                                      </td>
                                  ))}
                              </tr>
                          ))
                        : rows.map(({ change, group }, index) => (
                              <tr key={change.id || `${group.type}-${group.id}-${index}`}>
                                  <td className="z-10 whitespace-nowrap bg-bg-primary tabular-nums text-text-secondary">
                                      {formatDate(change.changed_at)}
                                  </td>
                                  <td>
                                      <span className="mr-2 text-[12px] text-text-secondary">
                                          {group.type === 'mixer' ? 'Mixer' : 'Operator'}
                                      </span>
                                      <span
                                          className={`font-medium ${isTerminatedGroup(group) ? 'text-text-secondary line-through' : ''}`}
                                      >
                                          {group.name}
                                      </span>
                                  </td>
                                  <td className="whitespace-nowrap text-text-secondary">
                                      {formatFieldName(change.field_name)}
                                  </td>
                                  <td>
                                      <ValueChange
                                          from={formatValue(change.old_value, change.field_name, operatorNames)}
                                          to={formatValue(change.new_value, change.field_name, operatorNames)}
                                      />
                                  </td>
                                  <td className="text-text-secondary">
                                      {(change.changed_by && userNames[change.changed_by]) || '—'}
                                  </td>
                              </tr>
                          ))}
                </tbody>
            </table>
        </>
    )
}

export default RecapChangeTable
