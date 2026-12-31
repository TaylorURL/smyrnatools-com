import React from 'react'

import EmptyState from '../../../components/layout/EmptyState'

/** Shown when no thread is selected in the chat pane — explains where to
 *  click next and offers a Compose shortcut. */
export default function EmptyThreadPane({ onCompose }) {
    return (
        <div className="flex flex-1 flex-col justify-center">
            <EmptyState
                icon="fa-comments"
                title="No conversation open"
                action={
                    <button type="button" onClick={onCompose} className="btn-secondary">
                        <i className="fas fa-pen text-[12px]" aria-hidden="true" />
                        New message
                    </button>
                }
            >
                Pick one from the list, or start a new message.
            </EmptyState>
        </div>
    )
}
