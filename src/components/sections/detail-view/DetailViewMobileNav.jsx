import React from 'react'

/** Phone bottom bar: Save and Delete on their own row above the tabs, so neither gets cut off. It sits
 *  under the scrolling cards rather than over them, so it never hides the last one. */
export default function DetailViewMobileNav({ activeSection, footerActions, sections, setActiveSection }) {
    return (
        <nav
            className="flex shrink-0 flex-col gap-2 border-t border-border-light bg-bg-primary px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] pt-3 md:hidden"
            aria-label="Sections"
        >
            {footerActions && (
                <div className="flex justify-center gap-2 empty:hidden [&>*]:min-h-[44px]">{footerActions}</div>
            )}
            <div className="flex overflow-hidden rounded-[4px] border border-border-medium empty:hidden">
                {sections.map((section) => {
                    const isActive = activeSection === section.id
                    return (
                        <button
                            type="button"
                            key={section.id}
                            onClick={() => setActiveSection(section.id)}
                            aria-current={isActive ? 'true' : undefined}
                            className={`flex h-11 min-w-0 flex-auto cursor-pointer items-center justify-center border-0 border-r border-solid border-border-light px-2 text-[13px] transition-colors duration-150 last:border-r-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent ${
                                isActive
                                    ? 'bg-bg-tertiary font-medium text-text-primary'
                                    : 'bg-bg-primary text-text-secondary active:bg-bg-tertiary'
                            }`}
                        >
                            <span className="truncate">{section.title}</span>
                        </button>
                    )
                })}
            </div>
        </nav>
    )
}
