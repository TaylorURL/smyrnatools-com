import React from 'react'

import CountBubble from '../../../components/badges/CountBubble'
import PageHeader from '../../../components/layout/PageHeader'

/** Account page header: title, then region, messages and sign out on the right, and the
 *  account's sections as underline tabs along the bottom. */
export default function AccountHeader({
    activeTab,
    isMobile,
    onChangeTab,
    onOpenMessages,
    onSignOut,
    regionLabel,
    tabs,
    unreadMessageCount = 0
}) {
    return (
        <PageHeader
            title="Account"
            meta={regionLabel}
            activeTab={activeTab}
            onTabChange={onChangeTab}
            tabs={tabs.map(({ id, label }) => ({
                id,
                label,
                tutorialTarget: id === 'preferences' ? 'preferences-tab' : undefined
            }))}
            actions={
                <>
                    {onOpenMessages && (
                        <button
                            type="button"
                            onClick={() => onOpenMessages()}
                            aria-label={
                                unreadMessageCount > 0
                                    ? `Open messages — ${unreadMessageCount > 9 ? '9+' : unreadMessageCount} unread`
                                    : 'Open messages'
                            }
                            className="btn-secondary relative"
                        >
                            <i className="fas fa-envelope text-[12px]" aria-hidden="true" />
                            {!isMobile && <span>Messages</span>}{' '}
                            <CountBubble
                                count={unreadMessageCount}
                                size="sm"
                                ring="ring-bg-secondary"
                                className="absolute -right-1.5 -top-1.5"
                            />
                        </button>
                    )}
                    <button type="button" onClick={onSignOut} aria-label="Sign out" className="btn-danger">
                        <i className="fas fa-arrow-right-from-bracket text-[12px]" aria-hidden="true" />
                        {!isMobile && <span>Sign out</span>}
                    </button>
                </>
            }
        />
    )
}
