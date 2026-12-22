import React from 'react'

/** Sticky nav for the account page's left column. Each entry scrolls to its section, and the
 *  section in view sits on a filled row, the way the rail marks the current page. */
export default function AccountSideNav({ activeId, onJump, sections }) {
    return (
        <aside className="sticky top-0 hidden max-h-screen w-[180px] shrink-0 self-start overflow-y-auto py-4 supports-[height:1dvh]:max-h-[100dvh] lg:block">
            <div className="px-2 pb-2 text-[12px] font-medium text-text-secondary">On this page</div>
            <nav className="flex flex-col gap-px">
                {sections.map(({ id, label }) => {
                    const isActive = activeId === id
                    return (
                        <button
                            type="button"
                            key={id}
                            onClick={() => onJump(id)}
                            aria-current={isActive ? 'true' : undefined}
                            className={`flex h-9 cursor-pointer items-center rounded-[4px] border-none px-2 text-left text-[13px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent motion-reduce:transition-none ${
                                isActive
                                    ? 'bg-bg-tertiary font-medium text-text-primary'
                                    : 'bg-transparent text-text-secondary hover:bg-bg-hover hover:text-text-primary'
                            }`}
                        >
                            <span className="truncate">{label}</span>
                        </button>
                    )
                })}
            </nav>
        </aside>
    )
}
