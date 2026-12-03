/* eslint-disable react/forbid-dom-props */
import React from 'react'

import Badge from '../../../components/badges/Badge'
import StarRating from '../../../components/ratings/StarRating'
import { useIsMobile } from '../../hooks/useIsMobile'

const BASE_ROW_DELAY_MS = 80
const MIN_ROW_DELAY_MS = 6
const DECAY_FACTOR = 0.88

/**
 * Status name → Badge tone for the fallback row below. AssetListRow carries
 * the same mapping over a wider status set, so a status reads the same
 * whichever of the two renders it.
 */
const STATUS_TO_TONE = {
    Active: 'success',
    'Down In Yard': 'danger',
    'In Shop': 'info',
    Spare: 'neutral',
    'Third Party Work': 'warning',
    'Waiting For Shop': 'warning'
}

/**
 * Computes cumulative animation delay for a row index using exponential decay.
 * Early rows cascade slowly; later rows arrive almost simultaneously.
 */
function getRowDelay(index) {
    let total = 0
    for (let i = 0; i < index; i++) {
        total += Math.max(MIN_ROW_DELAY_MS, BASE_ROW_DELAY_MS * Math.pow(DECAY_FACTOR, i))
    }
    return Math.round(total)
}

const RowIconButton = ({ icon, title, onClick }) => (
    <button
        type="button"
        onClick={onClick}
        title={title}
        aria-label={title}
        className="flex items-center justify-center w-5 h-5 rounded text-[11px] cursor-pointer border-none bg-transparent hover:brightness-90 transition-colors text-text-tertiary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:ring-offset-1 focus-visible:ring-offset-bg-primary"
    >
        <i className={`fas ${icon}`} />
    </button>
)

/**
 * Asset list. Rows are deliberately dense and single-line: a plant's fleet runs
 * to hundreds of assets, and anything taller turns scanning the list into
 * scrolling it. Padding, type size and pill size are all tuned together — grow
 * one and the row height goes with it.
 */
function ListViewModeSection({
    filteredItems,
    operators,
    plants,
    handleSelectItem,
    renderRow,
    onShowCommentModal,
    onShowIssueModal,
    onShowHistoryModal,
    onVerify
}) {
    const isMobile = useIsMobile()
    const cellBase = 'text-[12px] font-medium text-left align-middle whitespace-nowrap py-1.5 px-2.5'
    const cellHighlight = `font-bold text-left align-middle whitespace-nowrap font-mono tabular-nums py-1.5 ${
        isMobile ? 'text-[12px] px-2' : 'text-[12.5px] px-2.5'
    }`
    const cellSecondary = `text-left align-middle whitespace-nowrap py-1.5 ${
        isMobile ? 'text-[11px] px-2' : 'text-[12px] px-2.5'
    }`

    const verifyBtnClass = (isVerified) => {
        const bg = isVerified
            ? 'bg-[color:var(--badge-success-bg)]'
            : 'bg-[color:var(--notice-warning-bg-strong)] hover:brightness-95'
        const text = 'text-text-primary'
        const cursor = isVerified ? 'cursor-default' : 'cursor-pointer'
        return `inline-flex items-center gap-1 border-none rounded text-[12px] font-medium px-1.5 py-0.5 ${cursor} ${bg} ${text}`
    }

    // Horizontal scroll lives on the outer wrapper; the inner container sets a
    // min-width on mobile so the dense column set forces overflow inside the
    // table area instead of bleeding past the viewport edge.
    // On desktop the column headings above end the toolbar, and this card
    // continues them: no top border, square top corners, same side inset.
    const wrapperClasses = `mb-8 overflow-x-auto ${isMobile ? 'mx-3 mt-1' : 'mx-4 sm:mx-6 lg:mx-8 mt-0'}`
    const containerStyle = {
        background: 'var(--bg-primary)',
        border: '1px solid var(--border-light)',
        borderTop: isMobile ? '1px solid var(--border-light)' : 'none',
        borderRadius: isMobile ? 6 : '0 0 6px 6px',
        overflow: 'hidden'
    }
    const containerClasses = `box-border ${isMobile ? 'min-w-[1100px]' : 'w-full'}`

    if (!filteredItems || filteredItems.length === 0) {
        return (
            <div className={wrapperClasses} style={{ WebkitOverflowScrolling: 'touch' }}>
                <div className={containerClasses} style={containerStyle}>
                    <div className="text-center py-6 px-4 text-[12px] text-text-secondary">
                        No items match the current filters.
                    </div>
                </div>
            </div>
        )
    }

    if (renderRow) {
        return (
            <div className={wrapperClasses} style={{ WebkitOverflowScrolling: 'touch' }}>
                <div className={containerClasses} style={containerStyle}>
                    <table className="border-collapse w-full">
                        <tbody>
                            {filteredItems.map((item, index) => {
                                const row = renderRow(
                                    item,
                                    handleSelectItem,
                                    onShowCommentModal,
                                    onShowIssueModal,
                                    onVerify,
                                    onShowHistoryModal,
                                    index,
                                    'var(--bg-primary)'
                                )
                                return React.cloneElement(row, {
                                    className:
                                        `animate-slide-in-row hover:[&>td]:bg-bg-tertiary ${row.props.className || ''}`.trim(),
                                    key: row.key || item.id,
                                    style: {
                                        animationDelay: `${getRowDelay(index)}ms`,
                                        backgroundColor: 'var(--bg-primary)',
                                        borderBottom:
                                            index === filteredItems.length - 1
                                                ? 'none'
                                                : '1px solid var(--border-light)',
                                        cursor: 'pointer',
                                        ...row.props.style
                                    }
                                })
                            })}
                        </tbody>
                    </table>
                </div>
            </div>
        )
    }

    const renderStars = (rating) => <StarRating value={rating} tone="warning" size="xs" notRatedLabel="—" />

    return (
        <div className={wrapperClasses} style={{ WebkitOverflowScrolling: 'touch' }}>
            <div className={containerClasses} style={containerStyle}>
                <table className="border-collapse w-full">
                    <tbody>
                        {filteredItems.map((item, index) => {
                            const operator = operators?.find((op) => op.employeeId === item.assignedOperator)
                            const plant = plants?.find((p) => p.code === item.assignedPlant)
                            const number = item.identifyingNumber || item.truckNumber || item.trailerNumber || ''
                            const isVerified = typeof item.isVerified === 'function' ? item.isVerified() : item.verified
                            return (
                                <tr
                                    key={item.id}
                                    className="animate-slide-in-row cursor-pointer hover:[&>td]:bg-bg-tertiary bg-bg-primary border-b border-border-light"
                                    style={{ animationDelay: `${getRowDelay(index)}ms` }}
                                    onClick={() => handleSelectItem(item.id)}
                                >
                                    <td className={cellBase} style={{ color: 'var(--text-primary)' }}>
                                        {plant?.name || item.assignedPlant || '—'}
                                    </td>
                                    <td className={cellHighlight} style={{ color: 'var(--text-primary)' }}>
                                        {item.truckNumber || item.trailerNumber || '—'}
                                    </td>
                                    <td className={cellSecondary} style={{ color: 'var(--text-secondary)' }}>
                                        <Badge
                                            tone={STATUS_TO_TONE[item.status] || 'neutral'}
                                            size="sm"
                                            weight="semibold"
                                        >
                                            {item.status}
                                        </Badge>
                                    </td>
                                    <td className={cellSecondary} style={{ color: 'var(--text-secondary)' }}>
                                        {operator?.name || (
                                            <span className="italic text-text-tertiary">Unassigned</span>
                                        )}
                                    </td>
                                    <td className={cellSecondary}>{renderStars(item.cleanlinessRating)}</td>
                                    <td className={cellSecondary} style={{ color: 'var(--text-secondary)' }}>
                                        {item.vinNumber || item.vin ? (
                                            <Badge
                                                tone="neutral"
                                                size="sm"
                                                weight="semibold"
                                                uppercase={false}
                                                className="font-mono tabular-nums"
                                            >
                                                {item.vinNumber || item.vin}
                                            </Badge>
                                        ) : (
                                            <span className="text-text-tertiary">None</span>
                                        )}
                                    </td>
                                    <td className={cellSecondary}>
                                        {item.status === 'Retired' ? (
                                            <Badge tone="neutral" size="sm" weight="bold">
                                                N/A
                                            </Badge>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation()
                                                    if (!isVerified && onVerify) {
                                                        onVerify(item.id, number)
                                                    }
                                                }}
                                                title={isVerified ? 'Verified' : 'Click to verify'}
                                                className={verifyBtnClass(isVerified)}
                                                disabled={isVerified}
                                            >
                                                <i
                                                    className={`fas ${
                                                        isVerified ? 'fa-check-circle' : 'fa-exclamation-circle'
                                                    } text-[8px]`}
                                                />
                                                <span>{isVerified ? 'Verified' : 'Verify'}</span>
                                            </button>
                                        )}
                                    </td>
                                    <td className={cellSecondary}>
                                        <div className="flex items-center gap-0.5">
                                            <RowIconButton
                                                icon="fa-comment"
                                                title="Comments"
                                                onClick={(e) => {
                                                    e.stopPropagation()
                                                    onShowCommentModal && onShowCommentModal(item.id, number)
                                                }}
                                            />
                                            <RowIconButton
                                                icon="fa-wrench"
                                                title="Issues"
                                                onClick={(e) => {
                                                    e.stopPropagation()
                                                    onShowIssueModal && onShowIssueModal(item.id, number)
                                                }}
                                            />
                                        </div>
                                    </td>
                                </tr>
                            )
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    )
}

export default ListViewModeSection
