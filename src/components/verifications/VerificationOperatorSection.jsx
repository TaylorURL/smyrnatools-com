import React from 'react'

import { RATING_LABELS } from '../../constants/verifications/VerificationModalConstants'
import { DIALOG_INPUT } from '../dialogs/Dialog'
import Skeleton, { SkeletonStack } from '../layout/Skeleton'
import StarRating from '../ratings/StarRating'
import { OperatorRow } from './OperatorRow'
import { RequiredHint } from './RequiredHint'
import { Section } from './Section'
import { StatusMarker } from './StatusMarker'

function OperatorRowSkeleton({ valueWidth }) {
    return (
        <div className="flex flex-col gap-1 border-b border-border-light py-3 first-of-type:pt-0 last:border-b-0 last:pb-0 md:flex-row md:gap-4">
            <div className="flex h-5 shrink-0 items-center md:w-[38%]">
                <Skeleton className="h-3 w-20" />
            </div>
            <div className="flex h-5 flex-1 items-center">
                <Skeleton className={`h-4 ${valueWidth}`} />
            </div>
        </div>
    )
}

function operatorStatus({ operatorOk }) {
    return operatorOk ? <StatusMarker tone="done" /> : <StatusMarker tone="attention" />
}

function buildSubtitle({ operatorOk, phoneOk, ratingOk, operatorData }) {
    if (!operatorData) return 'Operator details unavailable'
    if (operatorOk) return operatorData.name || 'Phone and rating confirmed'
    const missing = [!phoneOk && 'phone', !ratingOk && 'rating'].filter(Boolean)
    return `Needs ${missing.join(' and ')}`
}

function RatingControl({ onSelect, ratingOk, value }) {
    return (
        <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-3 max-md:pt-2">
                <StarRating
                    value={value}
                    onChange={onSelect}
                    size="md"
                    tone="warning"
                    className="-ml-2 max-md:-ml-3 max-md:[&>button]:h-11 max-md:[&>button]:w-11"
                />
                <span className="text-xs text-text-secondary">
                    {value > 0 ? `${RATING_LABELS[value]}` : 'Not yet rated'}
                </span>
            </div>
            {!ratingOk && <RequiredHint>Rating is required to verify</RequiredHint>}
        </div>
    )
}

function PhoneControl({ isSavingPhone, onChange, onSave, phoneOk, value }) {
    return (
        <div className="flex flex-col gap-2">
            <div className="flex gap-2">
                <input
                    type="tel"
                    placeholder="(555) 555-5555"
                    aria-label="Phone number"
                    aria-invalid={!phoneOk}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    className={`${DIALOG_INPUT} min-w-0 flex-1 font-mono tabular-nums aria-[invalid=true]:border-status-danger max-md:h-11`}
                />
                <button
                    type="button"
                    onClick={onSave}
                    disabled={isSavingPhone || !value.trim()}
                    className="btn-secondary w-9 justify-center px-0 max-md:h-11 max-md:w-11"
                    aria-label="Save Phone"
                    title="Save Phone"
                >
                    <i
                        className={`fas ${isSavingPhone ? 'fa-spinner fa-spin' : 'fa-save'} text-[14px]`}
                        aria-hidden="true"
                    />
                </button>
            </div>
            {!phoneOk && <RequiredHint>Phone is required to verify</RequiredHint>}
        </div>
    )
}

/** The assigned operator. Rating and phone can be edited here because both are needed before
 *  verifying; the rest is read-only. */
export default function VerificationOperatorSection({
    expanded,
    isLoadingOperator,
    isSavingPhone,
    onSavePhone,
    onSaveRating,
    onToggle,
    operatorData,
    operatorOk,
    operatorPhone,
    operatorRating,
    phoneOk,
    ratingOk,
    setOperatorPhone
}) {
    return (
        <Section
            title="Operator"
            subtitle={buildSubtitle({ operatorData, operatorOk, phoneOk, ratingOk })}
            status={operatorStatus({ operatorOk })}
            expanded={expanded}
            onToggle={onToggle}
        >
            {isLoadingOperator ? (
                <SkeletonStack count={4} gapClassName="gap-0">
                    {(i) => <OperatorRowSkeleton valueWidth={['w-1/2', 'w-2/3', 'w-1/3', 'w-3/5'][i]} />}
                </SkeletonStack>
            ) : operatorData ? (
                <div>
                    <OperatorRow label="Name" value={operatorData.name || 'N/A'} />
                    {operatorData.position && <OperatorRow label="Position" value={operatorData.position} />}
                    {operatorData.smyrna_id && <OperatorRow label="Employee ID" value={operatorData.smyrna_id} mono />}
                    <OperatorRow
                        label="Performance rating"
                        required={!ratingOk}
                        value={<RatingControl onSelect={onSaveRating} ratingOk={ratingOk} value={operatorRating} />}
                    />
                    <OperatorRow
                        label="Phone number"
                        required={!phoneOk}
                        value={
                            <PhoneControl
                                isSavingPhone={isSavingPhone}
                                onChange={setOperatorPhone}
                                onSave={onSavePhone}
                                phoneOk={phoneOk}
                                value={operatorPhone}
                            />
                        }
                    />
                </div>
            ) : (
                <div className="py-2 text-center text-[13px]">
                    <p className="m-0 font-medium text-text-primary">Operator details unavailable</p>
                    <p className="m-0 mt-1 text-text-secondary">
                        The operator may have been removed, or the connection failed.
                    </p>
                </div>
            )}
        </Section>
    )
}
