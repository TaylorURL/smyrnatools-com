import React from 'react'

import Badge from '../../../components/badges/Badge'
import { formatSessionTime } from '../../../utils/accounts/AccountDisplayUtility'
import AccountCard from './AccountCard'

const DEVICE_ICONS = { Mobile: 'fa-mobile-alt', Tablet: 'fa-tablet-alt' }

/** Security tab body — password change trigger card + active sessions list
 *  with per-row revoke (current session is non-revokable). */
export default function AccountSecurityTab({ onOpenPasswordModal, onRevokeSession, sessions }) {
    return (
        <>
            <AccountCard id="password" title="Password" description="Keep your account secure with a strong password">
                <button type="button" onClick={onOpenPasswordModal} className="btn-primary">
                    <i className="fas fa-lock text-[12px]" aria-hidden="true" />
                    Change Password
                </button>
            </AccountCard>

            <AccountCard
                id="sessions"
                title="Active sessions"
                description="Where you’re signed in"
                right={<span className="text-[13px] tabular-nums text-text-secondary">{sessions.length}</span>}
            >
                {sessions.map((session) => (
                    <div
                        key={session.id}
                        className="flex items-center gap-3 border-t border-border-light py-3 last:pb-0"
                    >
                        <i
                            aria-hidden="true"
                            className={`fas ${DEVICE_ICONS[session.device] || 'fa-desktop'} w-4 shrink-0 text-center text-[14px] text-text-tertiary`}
                        />
                        <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                                <span className="truncate text-sm font-medium text-text-primary">
                                    {session.browser}
                                </span>
                                {session.isCurrent && <Badge tone="success">Current</Badge>}
                            </div>
                            <div className="mt-1 text-[12px] tabular-nums text-text-secondary">
                                {session.os} · {session.device} · {formatSessionTime(session.lastActive)}
                            </div>
                        </div>
                        {!session.isCurrent && (
                            <button type="button" onClick={() => onRevokeSession(session.id)} className="btn-danger">
                                Revoke
                            </button>
                        )}
                    </div>
                ))}
                {sessions.length === 0 && (
                    <p className="m-0 border-t border-border-light pt-4 text-sm text-text-secondary">
                        No active sessions found
                    </p>
                )}
            </AccountCard>
        </>
    )
}
