import React from 'react'

import Badge from '../../../components/badges/Badge'
import CardSection from '../../../components/sections/CardSection'
import { formatCentralCalendarDate } from '../../../utils/plans/PlanUtility'
import { getRoleColor } from '../../../utils/roles/RoleColorUtility'
import { CardField } from '../../operators/parts/OperatorCard'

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
                <CardField label="Role">
                    <Badge
                        variant="custom"
                        bg={getRoleColor(manager)}
                        className="!h-auto min-h-[20px] max-w-full !whitespace-normal !leading-tight"
                        title={`Role: ${manager.roleName}, Weight: ${manager.roleWeight || 0}`}
                    >
                        {manager.roleName || 'Unknown'}
                    </Badge>
                </CardField>
                <CardField label="Email" wide>
                    {manager.email || 'Not Assigned'}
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
