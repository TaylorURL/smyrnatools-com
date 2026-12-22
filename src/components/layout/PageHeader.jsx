import React from 'react'

import TabButton from './TabButton'

/** The header every top-level page starts with: a large title, an optional line under it,
 *  actions on the right and optional tabs along the bottom. When the actions don't fit beside
 *  the title they move to a row under it; the line under the title shortens instead. */
export default function PageHeader({ title, meta, actions, tabs, activeTab, onTabChange }) {
    return (
        <header className={`shrink-0 bg-bg-secondary px-4 pt-4 md:px-6 md:pt-6 ${tabs ? '' : 'pb-4'}`}>
            <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
                <div className="min-w-0 grow">
                    <h1 className="m-0 truncate font-heading text-[20px] font-semibold leading-tight text-text-primary md:text-[28px]">
                        {title}
                    </h1>
                    {meta && <p className="m-0 mt-1 w-0 min-w-full truncate text-[13px] text-text-secondary">{meta}</p>}
                </div>
                {actions && <div className="flex max-w-full flex-wrap items-center gap-2">{actions}</div>}
            </div>
            {tabs && (
                <div className="mt-2 border-b border-border-light md:mt-3">
                    {/* The 1px of padding holds the selected tab's line, which would otherwise be
                        cut off by the sideways scroll. */}
                    <div className="-mb-px flex gap-6 overflow-x-auto pb-px" role="tablist">
                        {tabs.map((tab) => (
                            <TabButton
                                key={tab.id}
                                role="tab"
                                label={tab.label}
                                isActive={tab.id === activeTab}
                                onClick={() => onTabChange?.(tab.id)}
                                data-tutorial-target={tab.tutorialTarget}
                            />
                        ))}
                    </div>
                </div>
            )}
        </header>
    )
}
