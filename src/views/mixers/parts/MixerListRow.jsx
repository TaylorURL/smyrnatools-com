import React from 'react'

import Badge from '../../../components/badges/Badge'
import { getStatusTone } from '../../../constants/statuses/StatusPaletteConstants'
import { getStatusDays } from '../../../utils/assets/AssetStatusUtility'
import { getMixerStatus } from '../../../utils/mixers/MixerGroupUtility'
import MixerRowMenu from './MixerRowMenu'

const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent'
const ROW_BUTTON = `relative inline-flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-[4px] border-none bg-transparent text-[13px] transition-colors duration-150 hover:bg-bg-tertiary ${FOCUS}`

/** Runs a button's own action without opening the record behind it. */
const only = (action) => (event) => {
    event.stopPropagation()
    action()
}

function StatusBadge({ item }) {
    const status = getMixerStatus(item)
    const days = getStatusDays(item)
    return <Badge tone={getStatusTone(status)}>{`${status || '---'}${days ? ` · ${days}d` : ''}`}</Badge>
}

/** An icon with its count beside it, quiet at zero. */
function CountButton({ count = 0, icon, label, onClick, tone }) {
    return (
        <button
            type="button"
            onClick={only(onClick)}
            aria-label={count > 0 ? `${label}, ${count}` : label}
            title={label}
            className={`${ROW_BUTTON} min-w-9 px-2 ${count > 0 ? tone : 'text-text-tertiary'}`}
        >
            <i className={`fas ${icon} text-[12px]`} aria-hidden="true" />
            {count > 0 && <span className="font-semibold tabular-nums">{count}</span>}
        </button>
    )
}

function VerifyButton({ item, onVerify }) {
    if (item.status === 'Retired') return null
    const isVerified = item.isVerified?.()
    return (
        <button
            type="button"
            onClick={only(() => onVerify?.(item.id))}
            aria-label={isVerified ? 'Verified' : 'Verify'}
            className={`${ROW_BUTTON} px-2 ${isVerified ? 'text-text-secondary' : 'font-medium text-text-primary'}`}
        >
            <i
                className={`fas ${isVerified ? 'fa-circle-check text-status-active' : 'fa-circle-exclamation text-status-warning'} text-[12px]`}
                aria-hidden="true"
            />
            {isVerified ? 'Verified' : 'Verify'}
        </button>
    )
}

const formatHours = (hours) => (Number.isFinite(hours) ? hours.toLocaleString() : null)

/** A mixer in the list: one line in the table, or a card with `isCard`. The rest is in its menu. */
export default function MixerListRow({
    className,
    isCard,
    item,
    onComment,
    onHistory,
    onIssue,
    onOperatorComment,
    onOperatorHistory,
    onSelect,
    onSendMessage,
    onVerify,
    operators,
    style
}) {
    const number = item.truckNumber || 'Unknown'
    const operator = operators.find((op) => op.employeeId === item.assignedOperator)
    const trainees = operator?.isTrainer ? operators.filter((op) => op.assignedTrainer === operator.employeeId) : []
    const hours = formatHours(item.hours)
    const driver = operator?.name ? (
        <span className="block max-w-32 truncate lg:max-w-64" title={operator.name}>
            {operator.name}
            {trainees.length > 0 && <span className="text-text-secondary"> · Training {trainees.length}</span>}
        </span>
    ) : (
        <span className="text-text-secondary">No Driver</span>
    )
    const issues = (
        <CountButton
            count={item.openIssuesCount}
            icon="fa-wrench"
            label="View issues"
            onClick={() => onIssue(item.id, number)}
            tone="text-status-danger"
        />
    )
    const comments = (
        <CountButton
            count={item.commentsCount}
            icon="fa-comment"
            label="View comments"
            onClick={() => onComment(item.id, number)}
            tone="text-text-primary"
        />
    )
    const menu = (
        <MixerRowMenu
            item={item}
            onHistory={onHistory}
            onOperatorComment={onOperatorComment}
            onOperatorHistory={onOperatorHistory}
            onSendMessage={onSendMessage}
            operator={operator}
            trainees={trainees}
        />
    )

    if (isCard) {
        return (
            <div className="relative min-w-0 rounded-card border border-border-light bg-bg-primary pb-1 pl-3 pr-1 pt-2 transition-colors duration-150 hover:border-border-medium">
                <div className="flex items-center gap-2 pr-2">
                    {/* Its `after` layer covers the card, so the whole card opens the record. */}
                    <button
                        type="button"
                        onClick={() => onSelect(item.id)}
                        className="cursor-pointer rounded-[4px] border-none bg-transparent p-0 font-mono text-[15px] font-semibold text-text-primary after:absolute after:inset-0 after:rounded-card focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-accent"
                    >
                        {number}
                    </button>
                    <span className="text-[13px] text-text-secondary">{item.assignedPlant}</span>
                    <span className="ml-auto">
                        <StatusBadge item={item} />
                    </span>
                </div>
                <div className="flex items-center justify-between gap-3 pr-2 pt-1 text-[13px] text-text-primary">
                    <span className="min-w-0">{driver}</span>
                    {hours && <span className="shrink-0 tabular-nums text-text-secondary">{hours} Hours</span>}
                </div>
                <div className="-ml-2 flex items-center">
                    <VerifyButton item={item} onVerify={onVerify} />
                    <span className="ml-auto flex items-center">
                        {issues}
                        {comments}
                        {menu}
                    </span>
                </div>
            </div>
        )
    }

    return (
        <tr className={className} style={style} onClick={() => onSelect(item.id)}>
            <td>
                <button
                    type="button"
                    onClick={only(() => onSelect(item.id))}
                    className={`${ROW_BUTTON} -ml-1 px-1 font-mono font-semibold text-text-primary`}
                >
                    {number}
                </button>
            </td>
            <td className="tabular-nums">{item.assignedPlant || '---'}</td>
            <td>{driver}</td>
            <td>
                <StatusBadge item={item} />
            </td>
            <td className="tabular-nums">{hours || <span className="text-text-secondary">---</span>}</td>
            <td>{issues}</td>
            <td>{comments}</td>
            <td>
                <VerifyButton item={item} onVerify={onVerify} />
            </td>
            <td>{menu}</td>
        </tr>
    )
}
