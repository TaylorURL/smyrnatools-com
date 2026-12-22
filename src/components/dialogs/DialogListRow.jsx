import React from 'react'

/** One row of a picker list in a dialog. `leading` goes before the name; inside a listbox pass
 *  `role="option"` so the current pick is announced as selected. `dense` is for a dropdown, where the
 *  rows line up with the field above. */
export default function DialogListRow({
    aside,
    current = false,
    dense = false,
    detail,
    disabled = false,
    indent = false,
    leading,
    onClick,
    role,
    title
}) {
    const state = current
        ? 'bg-bg-tertiary font-medium'
        : disabled
          ? 'cursor-not-allowed bg-transparent opacity-50'
          : 'cursor-pointer bg-transparent hover:bg-bg-hover active:bg-bg-tertiary'
    const spacing = dense ? 'gap-2 px-3 py-2 font-medium' : `gap-4 py-3 pr-6 ${indent ? 'pl-14' : 'pl-6'}`
    const isOption = role === 'option'
    return (
        <button
            type="button"
            role={role}
            onClick={onClick}
            disabled={disabled}
            aria-current={!isOption && current ? 'true' : undefined}
            aria-selected={isOption ? current : undefined}
            className={`flex w-full items-start border-0 border-b border-solid border-border-light text-left text-[13px] text-text-primary transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent motion-reduce:transition-none ${spacing} ${state}`}
        >
            {leading && <span className="flex h-5 shrink-0 items-center gap-3">{leading}</span>}
            <span className="min-w-0 flex-1">
                <span className="block truncate" title={typeof title === 'string' ? title : undefined}>
                    {title}
                </span>
                {detail && (
                    <span
                        className={`block truncate text-[12px] font-normal text-text-secondary ${dense ? '' : 'mt-1'}`}
                    >
                        {detail}
                    </span>
                )}
            </span>
            {aside && <span className="flex min-h-5 shrink-0 items-center">{aside}</span>}
        </button>
    )
}
