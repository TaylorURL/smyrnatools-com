/* eslint-disable react/forbid-dom-props */
import React from 'react'

export function AssetStatisticsSidebar({ activeSection, onSelect, sections }) {
    return (
        <aside
            aria-label="Statistics sections"
            className="hidden md:flex shrink-0 flex-col gap-px sticky top-0 self-start w-[200px]"
        >
            {sections.map((section) => {
                const active = section.id === activeSection
                return (
                    <button
                        type="button"
                        key={section.id}
                        onClick={() => onSelect(section.id)}
                        aria-current={active ? 'page' : undefined}
                        aria-label={`${section.label}. ${section.description}`}
                        className={`flex h-8 items-center rounded-[4px] border-none cursor-pointer text-left px-2.5 text-[13px] transition-colors duration-150 ease-out motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                            active
                                ? 'bg-bg-tertiary font-medium text-text-primary'
                                : 'bg-transparent text-text-secondary hover:bg-bg-hover hover:text-text-primary'
                        }`}
                    >
                        <span className="truncate">{section.label}</span>
                    </button>
                )
            })}
        </aside>
    )
}

export function AssetStatisticsSectionTabs({ activeSection, onSelect, sections }) {
    return (
        <div
            className="md:hidden flex items-end gap-5 overflow-x-auto border-b border-border-light"
            style={{ scrollbarWidth: 'none' }}
        >
            {sections.map((section) => {
                const active = section.id === activeSection
                return (
                    <button
                        type="button"
                        key={section.id}
                        onClick={() => onSelect(section.id)}
                        aria-current={active ? 'page' : undefined}
                        aria-label={`${section.label}. ${section.description}`}
                        className={`-mb-px shrink-0 border-0 border-b-2 border-solid bg-transparent pb-2.5 pt-1 text-[13px] cursor-pointer transition-colors duration-150 ease-out motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                            active
                                ? 'border-text-primary font-medium text-text-primary'
                                : 'border-transparent text-text-secondary hover:text-text-primary'
                        }`}
                    >
                        {section.label}
                    </button>
                )
            })}
        </div>
    )
}

export default AssetStatisticsSidebar
