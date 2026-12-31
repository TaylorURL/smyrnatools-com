import React from 'react'

import PageHeader from '../../../components/layout/PageHeader'

/** Messages page header: the title with the conversation and unread counts
 *  under it, Mark all read and Compose on the right. */
export default function MessagesPageHeader({ conversationCount = 0, onCompose, onMarkAllRead, unreadCount = 0 }) {
    return (
        <div className="shrink-0 border-b border-border-light">
            <PageHeader
                title="Messages"
                meta={
                    <>
                        <span className="tabular-nums">{conversationCount}</span> conversation
                        {conversationCount === 1 ? '' : 's'}
                        {unreadCount > 0 && (
                            <>
                                {' · '}
                                <span className="font-medium text-status-danger">
                                    <span className="tabular-nums">{unreadCount}</span> unread
                                </span>
                            </>
                        )}
                    </>
                }
                actions={
                    <>
                        {unreadCount > 0 && (
                            <button
                                type="button"
                                onClick={onMarkAllRead}
                                aria-label="Mark all read"
                                className="btn-secondary"
                            >
                                <i className="fas fa-check-double text-[12px]" aria-hidden="true" />
                                <span className="hidden md:inline">Mark all read</span>
                            </button>
                        )}
                        <button type="button" onClick={onCompose} className="btn-primary">
                            <i className="fas fa-pen text-[12px]" aria-hidden="true" />
                            Compose
                        </button>
                    </>
                }
            />
        </div>
    )
}
