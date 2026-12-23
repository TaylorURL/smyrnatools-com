import React from 'react'

import TabButton from '../../layout/TabButton'

/** Detail page header: back link, large name, tools and Save on the right, and tabs along the bottom.
 *  On phones the tools show only their icons, and Save and the tabs move to DetailViewMobileNav.
 *  Beside a list (`docked`) the tools show only icons below 1280,
 *  there is no Back, the name is smaller, and `onExpand` opens the record
 *  over the whole page. */
export default function DetailViewHeader({
    headerActions,
    commitActions,
    docked,
    icon: _icon,
    onBack,
    onClose,
    onExpand,
    subtitle,
    title,
    tabs,
    activeSection,
    setActiveSection
}) {
    const Heading = docked ? 'h2' : 'h1'
    return (
        <header className="relative shrink-0 border-b border-border-light bg-bg-secondary">
            <div className={docked ? 'px-4 pt-4' : 'px-4 pt-2 md:px-6 md:pt-4'}>
                {!docked && (
                    <button
                        type="button"
                        onClick={onBack || onClose}
                        aria-label="Back"
                        className="-ml-2 inline-flex h-9 cursor-pointer items-center gap-2 rounded-[4px] border-none bg-transparent px-2 text-[13px] text-text-secondary transition-colors duration-150 hover:bg-bg-hover hover:text-text-primary active:bg-bg-tertiary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary"
                    >
                        <i className="fas fa-arrow-left text-[12px]" aria-hidden="true"></i>
                        <span>Back</span>
                    </button>
                )}
                <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pb-4">
                    <div className={`min-w-0 shrink grow ${docked ? 'basis-28' : 'basis-36 md:basis-64'}`}>
                        <Heading
                            className={`m-0 break-words font-heading text-[20px] font-semibold leading-tight text-text-primary ${docked ? '' : 'md:text-[26px]'}`}
                        >
                            {title}
                        </Heading>
                        {subtitle && <p className="m-0 mt-1 text-[13px] text-text-secondary">{subtitle}</p>}
                    </div>
                    <div
                        className={`flex flex-wrap items-center gap-2 max-md:[&>button]:w-9 max-md:[&>button]:justify-center max-md:[&>button]:px-0 max-md:[&>button>span]:sr-only ${docked ? 'max-xl:[&>button]:w-9 max-xl:[&>button]:justify-center max-xl:[&>button]:px-0 max-xl:[&>button>span]:sr-only' : ''}`}
                    >
                        {docked && onExpand && (
                            <button type="button" className="btn-secondary" onClick={onExpand}>
                                <i className="fas fa-expand" aria-hidden="true"></i>
                                <span>Full Page</span>
                            </button>
                        )}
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
                {tabs && (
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
