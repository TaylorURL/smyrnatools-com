import React from 'react'

import TabButton from '../../layout/TabButton'

/** The two views of a comment or issue list with their counts. Pulled down by the toolbar's 16px
 *  padding plus 1px, so the active tab's line sits on the toolbar's bottom rule. */
export default function NoteTabs({ activeTab, isLoading, onChange, tabs }) {
    return (
        <div className="-mb-[17px] flex gap-5 overflow-x-auto pb-px">
            {tabs.map((tab) => (
                <TabButton
                    key={tab.id}
                    label={
                        <>
                            {tab.label}
                            {!isLoading && (
                                <span className="ml-2 font-normal tabular-nums text-text-secondary">{tab.count}</span>
                            )}
                        </>
                    }
                    isActive={activeTab === tab.id}
                    onClick={() => onChange(tab.id)}
                />
            ))}
        </div>
    )
}
