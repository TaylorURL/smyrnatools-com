import React from 'react'

import Toggle from '../../../components/layout/Toggle'
import AccountCard from './AccountCard'

/** Notifications tab body — inbox summary (unread + total + open button) and
 *  per-channel email notification toggles. */
export default function AccountNotificationsTab({
    conversations = [],
    onOpenMessages,
    preferences,
    unreadMessageCount = 0,
    updatePreferences
}) {
    const conversationCount = conversations?.length || 0
    const figures = [
        { isAlert: unreadMessageCount > 0, label: 'Unread', value: unreadMessageCount },
        { label: 'Conversations', value: conversationCount }
    ]
    return (
        <>
            {onOpenMessages && (
                <AccountCard id="messages" title="Messages" description="Direct messages with teammates and managers">
                    <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
                        {figures.map(({ isAlert, label, value }) => (
                            <div key={label} className="flex flex-col gap-1">
                                <span className="text-[12px] text-text-secondary">{label}</span>
                                <span
                                    className={`font-heading text-[28px] font-semibold leading-tight tabular-nums ${isAlert ? 'text-status-danger' : 'text-text-primary'}`}
                                >
                                    {value}
                                </span>
                            </div>
                        ))}
                        <button type="button" onClick={() => onOpenMessages()} className="btn-primary ml-auto">
                            <i className="fas fa-inbox text-[12px]" aria-hidden="true" />
                            Open inbox
                        </button>
                    </div>
                    {conversationCount === 0 && (
                        <p className="m-0 mt-4 text-[13px] text-text-secondary">
                            Nothing here yet. New messages from teammates will land in your inbox.
                        </p>
                    )}
                </AccountCard>
            )}

            <AccountCard
                id="notifications"
                title="Email notifications"
                description="Control which email notifications you receive"
            >
                <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                        <span className="text-sm font-medium text-text-primary">Asset comment emails</span>
                        <p className="m-0 mt-1 text-[13px] text-text-secondary">
                            Receive an email when someone comments on an asset assigned to your plant. Applies to Plant
                            Managers and District Managers only.
                        </p>
                    </div>
                    <Toggle
                        label="Toggle asset comment email notifications"
                        checked={!!preferences.acceptCommentEmails}
                        onChange={(accept) => updatePreferences('acceptCommentEmails', accept)}
                    />
                </div>
            </AccountCard>
        </>
    )
}
