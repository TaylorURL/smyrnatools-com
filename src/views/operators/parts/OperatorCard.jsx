import React from 'react'

import Badge from '../../../components/badges/Badge'
import PhoneLink from '../../../components/people/PhoneLink'
import StarRating from '../../../components/ratings/StarRating'
import CardSection from '../../../components/sections/CardSection'
import DateUtility from '../../../utils/dates/DateUtility'
import { getOperatorStatusTone } from '../../../utils/operators/OperatorStatusUtility'

/** One labelled value on an operator or manager card; `wide` takes the whole row. */
export function CardField({ children, label, wide }) {
    return (
        <div className={`min-w-0 ${wide ? 'col-span-2' : ''}`}>
            <dt className="text-xs text-text-secondary">{label}</dt>
            <dd className="m-0 break-words text-[13px] text-text-primary">{children}</dd>
        </div>
    )
}

function OperatorCard({
    operator,
    plantName,
    onSelect,
    onDelete: _onDelete,
    trainers,
    children,
    rating,
    isDuplicateName
}) {
    if (!operator) return null
    let trainerName = 'None'
    if (operator.assignedTrainer && operator.assignedTrainer !== '0' && Array.isArray(trainers)) {
        const trainerObj = trainers.find((t) => t.employeeId === operator.assignedTrainer)
        trainerName = trainerObj ? trainerObj.name : 'Unknown'
    }
    const hasScheduledOff = Array.isArray(operator.daysOff) && operator.daysOff.length > 0
    const displayRating =
        typeof rating === 'number'
            ? rating
            : typeof operator.rating === 'number'
              ? operator.rating
              : Number(operator.rating) || 0
    return (
        <CardSection
            item={operator}
            itemType="Operator"
            itemNumber={operator.name}
            onSelect={onSelect ? () => onSelect(operator) : undefined}
        >
            {(hasScheduledOff || isDuplicateName) && (
                <div className="absolute right-4 top-4 flex gap-1">
                    {isDuplicateName && (
                        <Badge
                            tone="warning"
                            icon="exclamation-triangle"
                            title="Duplicate name"
                            aria-label="Duplicate name"
                        />
                    )}
                    {hasScheduledOff && (
                        <Badge
                            tone="accent"
                            icon="calendar-alt"
                            title="Has scheduled days off"
                            aria-label="Has scheduled days off"
                        />
                    )}
                </div>
            )}
            {children}
            <dl className="m-0 grid grid-cols-2 gap-x-4 gap-y-3">
                <CardField label="Plant">{plantName || 'None'}</CardField>
                <CardField label="Status">
                    <Badge tone={getOperatorStatusTone(operator.status)}>{operator.status || 'Unknown'}</Badge>
                </CardField>
                <CardField label="Employee ID">{operator.smyrnaId || 'Not Assigned'}</CardField>
                <CardField label="Phone">{operator.phone ? <PhoneLink phone={operator.phone} /> : 'Not Set'}</CardField>
                {operator.status === 'Pending Start' && (
                    <CardField label="Pending Start Date">
                        {operator.pendingStartDate ? DateUtility.formatDate(operator.pendingStartDate) : 'Not Set'}
                    </CardField>
                )}
                <CardField label="Role">
                    {operator.isTrainer ? (
                        <Badge tone="accent" icon="graduation-cap">
                            Trainer
                        </Badge>
                    ) : (
                        'Operator'
                    )}
                </CardField>
                {operator.position && <CardField label="Position">{operator.position}</CardField>}
                {!operator.isTrainer && operator.status !== 'Active' && (
                    <CardField label="Trainer">{trainerName}</CardField>
                )}
                <CardField label="Rating">
                    <StarRating value={displayRating} tone="warning" size="sm" />
                </CardField>
            </dl>
        </CardSection>
    )
}
export default OperatorCard
