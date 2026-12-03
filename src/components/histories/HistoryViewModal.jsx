import React, { useCallback } from 'react'

import TabButton from '../../app/components/ui/TabButton'
import Dialog from '../dialogs/Dialog'

/**
 * The change-history dialog: the record's name under a "Change history"
 * line, underline tabs pinned in the toolbar, and the caller's tab content in
 * the scrolling body. `scrollContainerRef` is pointed at that scrolling body
 * so the timeline tab can watch how far it has been scrolled.
 *
 * No footer: nothing here is a form, so like the comments and issues popups
 * it closes from the header's close button, Escape or the scrim.
 */
export default function HistoryViewModal({
    activeTab,
    children,
    itemName,
    onClose,
    scrollContainerRef,
    setActiveTab,
    tabs
}) {
    // The Dialog's body is the element that scrolls; this wrapper sits
    // directly inside it, so its parent is the node the ref needs.
    const attachScrollContainer = useCallback(
        (node) => {
            if (scrollContainerRef) scrollContainerRef.current = node ? node.parentElement : null
        },
        [scrollContainerRef]
    )

    return (
        <Dialog
            open
            onClose={onClose}
            size="xl"
            tall
            eyebrow="Change history"
            title={itemName}
            toolbar={
                // Pulled down onto the toolbar's bottom rule (its 16px padding
                // plus the 1px the active tab's bar overlaps) so the 2px bar
                // sits on that rule, as underline tabs do everywhere else.
                <div className="-mb-[17px] flex gap-5 overflow-x-auto pb-px">
                    {tabs.map((tab) => (
                        <TabButton
                            key={tab.id}
                            label={tab.label}
                            isActive={activeTab === tab.id}
                            onClick={() => setActiveTab(tab.id)}
                        />
                    ))}
                </div>
            }
        >
            <div ref={attachScrollContainer}>{children}</div>
        </Dialog>
    )
}
