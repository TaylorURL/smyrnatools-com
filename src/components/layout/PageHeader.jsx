import React, { useContext } from 'react'
import { createPortal } from 'react-dom'

import { TopBarContext } from '../../context/navigation/TopBarContext'
import { useIsMobile } from '../../hooks/devices/useIsMobile'
import TabButton from './TabButton'

/** The header every top-level page starts with. The title goes into the shell's top bar, with the
 *  line beside it from 768px. The page itself keeps one row: tabs on the left, actions on the
 *  right, and on phones the line above them. */
export default function PageHeader({ title, meta, actions, tabs, activeTab, onTabChange }) {
    const slot = useContext(TopBarContext)
    const isMobile = useIsMobile()
    const line = meta && (
        <p className="m-0 min-w-0 truncate text-[13px] text-text-secondary [&:only-child]:my-1">{meta}</p>
    )
    const heading = (
        <>
            <h1 className="m-0 truncate font-heading text-[20px] font-semibold leading-tight max-md:text-[15px]">
                {title}
            </h1>
            {!isMobile && line}
        </>
    )
    return (
        <>
            {slot && createPortal(heading, slot)}
            {(tabs || actions || (isMobile && line)) && (
                <header
                    className={`flex shrink-0 flex-wrap items-end gap-x-4 gap-y-2 bg-bg-secondary px-4 md:px-6 ${tabs ? 'border-b border-border-light pt-2' : 'pt-3'}`}
                >
                    {isMobile && line && <div className="w-full">{line}</div>}
                    {tabs && (
                        // The 1px of padding holds the selected tab's line, which would otherwise be
                        // cut off by the sideways scroll.
                        <div className="-mb-px flex min-w-0 gap-6 overflow-x-auto pb-px" role="tablist">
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
                    )}
                    {actions && (
                        <div className="ml-auto flex max-w-full flex-wrap items-center gap-2 pb-2">{actions}</div>
                    )}
                </header>
            )}
        </>
    )
}
