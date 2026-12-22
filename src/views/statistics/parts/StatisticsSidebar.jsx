import React from 'react'

import TabButton from '../../../components/layout/TabButton'

/** Section menu beside the content, from tablet width up. */
export function StatisticsSidebar({ activeSection, onSelect, sections }) {
    return (
        <aside
            aria-label="Statistics sections"
            className="sticky top-4 hidden w-[200px] shrink-0 flex-col gap-1 self-start md:flex"
        >
            {sections.map((section) => {
                const active = section.id === activeSection
                return (
                    <button
                        type="button"
                        key={section.id}
                        onClick={() => onSelect(section.id)}
                        title={section.description}
                        aria-current={active ? 'page' : undefined}
                        className={`flex h-9 cursor-pointer items-center rounded-[4px] border-none px-3 text-left text-[13px] transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent motion-reduce:transition-none ${
                            active
                                ? 'bg-bg-tertiary font-medium text-text-primary'
                                : 'bg-transparent text-text-secondary hover:bg-bg-hover hover:text-text-primary'
                        }`}
                    >
                        {section.label}
                    </button>
                )
            })}
        </aside>
    )
}

/** The same sections on a phone: a row of tabs that scrolls to the screen edges. */
export function StatisticsSectionTabs({ activeSection, onSelect, sections }) {
    return (
        <div
            role="group"
            aria-label="Statistics sections"
            className="-mx-4 scroll-px-4 overflow-x-auto px-4 [scrollbar-width:none] md:hidden"
        >
            <div className="flex w-max min-w-full items-end gap-6 border-b border-border-light">
                {sections.map((section) => (
                    <TabButton
                        key={section.id}
                        isActive={section.id === activeSection}
                        label={section.label}
                        onClick={() => onSelect(section.id)}
                    />
                ))}
            </div>
        </div>
    )
}
