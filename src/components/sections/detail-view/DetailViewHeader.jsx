import React from 'react'

import TabButton from '../../layout/TabButton'

/** Detail page header: back link, large name, tools and Save on the right, and tabs along the bottom.
 *  With `isOnePage` the tabs are links to the sections below.
 *  On phones the tools show only their icons, and Save and the tabs move to DetailViewMobileNav. */
export default function DetailViewHeader({
    headerActions,
    commitActions,
    icon: _icon,
    onBack,
    onClose,
    subtitle,
    title,
    tabs,
    activeSection,
    isOnePage = false,
    setActiveSection
}) {
    return (
        <header className="relative shrink-0 border-b border-border-light bg-bg-secondary">
            <div className="px-4 pt-2 md:px-6 md:pt-4">
                <button
                    type="button"
                    onClick={onBack || onClose}
                    aria-label="Back"
                    className="-ml-2 inline-flex h-9 cursor-pointer items-center gap-2 rounded-[4px] border-none bg-transparent px-2 text-[13px] text-text-secondary transition-colors duration-150 hover:bg-bg-hover hover:text-text-primary active:bg-bg-tertiary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary"
                >
                    <i className="fas fa-arrow-left text-[12px]" aria-hidden="true"></i>
                    <span>Back</span>
                </button>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pb-4">
                    <div className="min-w-0 shrink grow basis-36 md:basis-64">
                        <h1 className="m-0 break-words font-heading text-[20px] font-semibold leading-tight text-text-primary md:text-[26px]">
                            {title}
                        </h1>
                        {subtitle && <p className="m-0 mt-1 text-[13px] text-text-secondary">{subtitle}</p>}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 max-md:[&>button]:w-9 max-md:[&>button]:justify-center max-md:[&>button]:px-0 max-md:[&>button>span]:sr-only">
                        {headerActions}
                        {commitActions && (
                            <div
                                className={`hidden flex-wrap items-center gap-2 empty:hidden md:flex [&>*]:!flex-none ${headerActions ? 'border-l border-border-medium pl-3' : ''}`}
                            >
                                {commitActions}
                            </div>
                        )}
                    </div>
                </div>
                {tabs && isOnePage && (
                    <nav className="-ml-2 hidden items-center gap-1 pb-2 md:flex" aria-label="Sections">
                        {tabs.map((section) => (
                            <button
                                key={section.id}
                                type="button"
                                onClick={() => setActiveSection(section.id)}
                                className="h-9 cursor-pointer rounded-[4px] border-none bg-transparent px-2 text-[13px] text-text-secondary transition-colors duration-150 hover:bg-bg-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                            >
                                {section.title}
                            </button>
                        ))}
                    </nav>
                )}
                {tabs && !isOnePage && (
                    <div className="hidden items-center gap-6 md:flex" role="tablist" aria-label="Sections">
                        {tabs.map((section) => (
                            <TabButton
                                key={section.id}
                                role="tab"
                                label={section.title}
                                isActive={activeSection === section.id}
                                onClick={() => setActiveSection(section.id)}
                            />
                        ))}
                    </div>
                )}
            </div>
        </header>
    )
}
