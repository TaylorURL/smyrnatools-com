import React from 'react'

import Badge from '../../../components/badges/Badge'
import CountBubble from '../../../components/badges/CountBubble'
import StarRating from '../../../components/ratings/StarRating'
import CardField from '../../../components/sections/CardField'
import { getStatusTone } from '../../../constants/statuses/StatusPaletteConstants'
import { statusWithDays } from '../../../utils/statistics/AssetStatisticsUtility'

const BUTTON_CLASS =
    'relative inline-flex h-9 shrink-0 cursor-pointer items-center justify-center rounded-[4px] border-none bg-transparent text-[12px] transition-colors duration-150 hover:bg-bg-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary'

/** Text action along the card's footer; a count follows the label in the
 *  status colour it belongs to. */
function CardFooterAction({ count, countTone, icon, label, onActivate }) {
    return (
        <button type="button" onClick={onActivate} className={`${BUTTON_CLASS} gap-1 px-1 text-text-secondary`}>
            <i className={`fas ${icon}`} aria-hidden="true" />
            <span>{label}</span>{' '}
            {count > 0 && (
                <span
                    className={`font-medium tabular-nums ${countTone === 'danger' ? 'text-status-danger' : 'text-text-primary'}`}
                >
                    {count > 99 ? '99+' : count}
                </span>
            )}
        </button>
    )
}

function AssignmentIconButton({ ariaLabel, count, icon, onActivate }) {
    const name = `${ariaLabel}${count > 0 ? `, ${count > 9 ? '9+' : count}` : ''}`
    return (
        <button
            type="button"
            onClick={onActivate}
            title={name}
            aria-label={name}
            className={`${BUTTON_CLASS} w-9 text-text-tertiary`}
        >
            <i className={`fas ${icon}`} aria-hidden="true" />
            <CountBubble count={count} size="sm" tone="accent" className="absolute right-0 top-0.5" />
        </button>
    )
}

/** The grid card for every asset type. The config decides which parts show, so a new type needs
 *  only a config entry. The number is the card's button and its `after` layer covers the card, so
 *  the whole card opens the record without holding buttons inside a button. */
function AssetGridCard({
    item,
    config,
    operator,
    tractor,
    plantName,
    isVerified,
    displayStatus,
    onSelect,
    onShowCommentModal,
    onShowIssueModal,
    onShowHistoryModal,
    onShowOperatorCommentModal,
    onShowOperatorHistoryModal
}) {
    const number = item[config.primaryField] || '---'

    const subtitleName = config.hasOperatorAssignment
        ? operator?.name
        : config.hasTractorAssignment
          ? tractor?.truckNumber
              ? `#${tractor.truckNumber}`
              : null
          : null

    const fields = config.gridCardFields || []

    return (
        <div className="relative flex h-full flex-col rounded-card border border-border-light bg-bg-primary p-4 transition-colors duration-150 hover:border-border-medium">
            <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                    <button
                        type="button"
                        onClick={() => onSelect?.(item.id)}
                        aria-label={`${config.singularLabel} ${number}`}
                        title={String(number)}
                        className="cursor-pointer truncate rounded-[4px] border-none bg-transparent p-0 text-left font-heading text-[15px] font-semibold tabular-nums text-text-primary after:absolute after:inset-0 after:rounded-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary"
                    >
                        {number}
                    </button>
                    {config.hasVerification && isVerified !== undefined && (
                        <i
                            onClick={() => onSelect?.(item.id)}
                            className={`fas ${isVerified ? 'fa-circle-check text-status-active' : 'fa-circle-exclamation text-status-warning'} relative shrink-0 cursor-pointer text-[12px]`}
                            title={isVerified ? 'Verified this week' : 'Not verified this week'}
                            role="img"
                            aria-label={isVerified ? 'Verified' : 'Unverified'}
                        />
                    )}
                </div>
                <Badge tone={getStatusTone(displayStatus)} size="sm">
                    {statusWithDays(displayStatus || '---', item.status === 'Retired' ? null : item.statusChangedAt)}
                </Badge>
            </div>
            <div className="mb-2 flex min-h-9 items-center gap-2 text-[13px]">
                <span className="shrink-0 text-text-secondary">{config.singularLabel}</span>
                {(config.hasOperatorAssignment || config.hasTractorAssignment) && (
                    <span
                        className={`min-w-0 flex-1 break-words ${subtitleName ? 'text-text-primary' : 'italic text-text-tertiary'}`}
                    >
                        {subtitleName || 'Not assigned'}
                    </span>
                )}
                {config.hasOperatorAssignment && operator?.name && (
                    <span className="-mr-3 inline-flex">
                        <AssignmentIconButton
                            ariaLabel="Operator comments"
                            count={operator.commentsCount}
                            icon="fa-comment"
                            onActivate={() => onShowOperatorCommentModal?.(operator)}
                        />
                        <AssignmentIconButton
                            ariaLabel="Operator History"
                            icon="fa-history"
                            onActivate={() => onShowOperatorHistoryModal?.(operator)}
                        />
                    </span>
                )}
            </div>

            <dl className="m-0 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-border-light py-3">
                {fields.map((field) => {
                    const value = field.getValue
                        ? field.getValue(item, { operator, plantName, tractor })
                        : (item[field.key] ?? '---')
                    const warning = field.isOverdue?.(item) ? 'Overdue' : field.getWarning?.(item)
                    const isMonospace = field.type === 'monospace'
                    return (
                        <CardField key={field.label} label={field.label} wide={isMonospace}>
                            <span className="flex min-h-5 flex-wrap items-center gap-x-2">
                                {field.type === 'stars' ? (
                                    <StarRating value={value || 0} tone="warning" size="sm" className="h-5" />
                                ) : (
                                    <span
                                        className={`min-w-0 break-words tabular-nums ${isMonospace ? 'font-mono' : ''}`}
                                    >
                                        {value}
                                    </span>
                                )}
                                {warning && <span className="text-[12px] text-status-danger">{warning}</span>}
                            </span>
                        </CardField>
                    )
                })}
            </dl>

            <div className="-mb-2 mt-auto flex items-center border-t border-border-light pt-2 [&>:first-child]:-ml-1">
                <CardFooterAction
                    count={item.commentsCount}
                    countTone="accent"
                    icon="fa-comment"
                    label="Comments"
                    onActivate={onShowCommentModal}
                />
                <CardFooterAction
                    count={item.openIssuesCount}
                    countTone="danger"
                    icon="fa-wrench"
                    label="Issues"
                    onActivate={onShowIssueModal}
                />
                <CardFooterAction icon="fa-clock-rotate-left" label="History" onActivate={onShowHistoryModal} />
            </div>
        </div>
    )
}

export default AssetGridCard
