import React from 'react'

import { Panel } from '../layout/Panel'

const SEVERITY_CONFIG = {
    danger: { icon: 'fas fa-circle-exclamation', iconColor: 'text-status-danger', label: 'Critical' },
    info: { icon: 'fas fa-circle-info', iconColor: 'text-text-tertiary', label: 'Info' },
    warning: { icon: 'fas fa-triangle-exclamation', iconColor: 'text-status-warning', label: 'Warning' }
}

/** One alert row: severity icon, message and figure. A row that opens something is a button with a
 *  chevron, so the keyboard can reach it. */
function AlertRow({ message, metric, onClick, severity }) {
    const config = SEVERITY_CONFIG[severity]
    const Wrapper = onClick ? 'button' : 'div'
    return (
        <Wrapper
            onClick={onClick}
            type={onClick ? 'button' : undefined}
            className={`flex min-h-11 w-full items-center gap-3 border-0 border-b border-solid border-border-light bg-transparent px-4 py-2 text-left text-[13px] transition-colors duration-150 last:border-b-0 ${
                onClick
                    ? 'cursor-pointer hover:bg-bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent'
                    : ''
            }`}
        >
            <i
                className={`${config.icon} w-4 shrink-0 text-center ${config.iconColor}`}
                role="img"
                aria-label={config.label}
            />
            <span className="min-w-0 flex-1 text-text-primary">{message}</span>
            <span className="shrink-0 font-semibold tabular-nums text-text-primary">{metric}</span>
            {onClick && (
                <i aria-hidden="true" className="fas fa-chevron-right shrink-0 text-[10px] text-text-tertiary" />
            )}
        </Wrapper>
    )
}

/** Alerts that belong to the region rather than one plant. `onOpenOperators` opens the operators list
 *  with a status filter; the statuses must match OperatorsView's options exactly. */
export default function DashboardAlertsPanel({ onOpenOperators, plantNotifications }) {
    const { pendingOperators, shopIssue, trainingOperators, unassignedOperators } = plantNotifications
    const rows = [
        shopIssue && {
            message: 'More mixers in shop than spare',
            metric: `${shopIssue.inShopCount} In Shop, ${shopIssue.spareCount} Spare`,
            severity: 'danger'
        },
        unassignedOperators.length > 0 && {
            message: 'Unassigned operators',
            metric: unassignedOperators.length,
            onClick: () => onOpenOperators('Unassigned Active'),
            severity: 'warning'
        },
        pendingOperators.length > 0 && {
            message: 'Operators awaiting start date',
            metric: pendingOperators.length,
            onClick: () => onOpenOperators('Pending Start'),
            severity: 'info'
        },
        trainingOperators.length > 0 && {
            message: 'Operators currently in training',
            metric: trainingOperators.length,
            onClick: () => onOpenOperators('Training'),
            severity: 'info'
        }
    ].filter(Boolean)

    return (
        <Panel id="alerts" title="Region Alerts" innerClassName="">
            {rows.length === 0 ? (
                <p className="m-0 p-4 text-[13px] text-text-secondary">All clear. No active alerts.</p>
            ) : (
                rows.map((row) => <AlertRow key={row.message} {...row} />)
            )}
        </Panel>
    )
}
