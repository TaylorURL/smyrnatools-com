import React from 'react'

import Badge from '../../../components/badges/Badge'
import CardField from '../../../components/sections/CardField'
import CardSection from '../../../components/sections/CardSection'
import { formatCentralCalendarDate } from '../../../utils/plans/PlanUtility'
import { getRoleColor } from '../../../utils/roles/RoleColorUtility'

/** An email that may break after its @, so a long one does not break inside a word. */
const breakAfterAt = (email) => {
    const end = email.indexOf('@') + 1
    if (end === 0) return email
    return (
        <>
            {email.slice(0, end)}
            <wbr />
            {email.slice(end)}
        </>
    )
}

function ManagerCard({ manager, plantName, onSelect }) {
    return (
        <CardSection
            item={manager}
            itemType="Manager"
            itemNumber={`${manager.firstName} ${manager.lastName}`}
            onSelect={onSelect ? () => onSelect(manager) : undefined}
        >
            <dl className="m-0 grid grid-cols-2 gap-x-4 gap-y-3">
                <CardField label="Plant">{plantName || 'None'}</CardField>
                <CardField label="Role" wide>
                    <Badge
                        variant="custom"
                        bg={getRoleColor(manager)}
                        className="!h-auto min-h-[20px] max-w-full !justify-start !whitespace-normal !text-left !leading-tight"
                        title={`Role: ${manager.roleName}, Weight: ${manager.roleWeight || 0}`}
                    >
                        {manager.roleName || 'Unknown'}
                    </Badge>
                </CardField>
                <CardField label="Email" wide>
                    {manager.email ? breakAfterAt(manager.email) : 'Not Assigned'}
                </CardField>
                <CardField label="Last Login">
                    {manager.lastLoginAt
                        ? formatCentralCalendarDate(manager.lastLoginAt, {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric'
                          })
                        : 'Never'}
                </CardField>
            </dl>
        </CardSection>
    )
}
export default ManagerCard
