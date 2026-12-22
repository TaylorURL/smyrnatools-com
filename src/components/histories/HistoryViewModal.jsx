import React, { useCallback } from 'react'

import Dialog from '../dialogs/Dialog'
import TabButton from '../layout/TabButton'

/** The change-history dialog: tabs in the toolbar, the tab's content in the scrolling body.
 *  `scrollContainerRef` gets the scrolling body so the timeline tab can track scrolling. */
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
            bodyLabel="Change history"
            title={itemName}
            toolbar={
                // Pulled down 17px (toolbar padding plus 1px) so the active tab's bar sits on the
                // toolbar's bottom line.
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
