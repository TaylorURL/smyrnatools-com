import React from 'react'

import { formatDate } from '../../../utils/issues/IssueModalUtility'
import NoteStatusChip from './NoteStatusChip'
import ResolvedNoteLine from './ResolvedNoteLine'

/** One comment or issue: writer and date with the actions at the right edge, the text at full
 *  width, then its status. `textLeads` puts the text first, in the strong style, and the writer
 *  under it, with the actions on a line of their own on a phone. `lead` is the mark on the left;
 *  `children` go before the status. */
export default function NoteRow({
    actions,
    author,
    autoResolved,
    children,
    createdAt,
    lead,
    permanent,
    resolved,
    resolvedAt,
    text,
    textLeads = false
}) {
    const body = (
        <p
            className={`m-0 whitespace-pre-wrap break-words text-[13px] leading-5 text-text-primary ${textLeads ? 'font-semibold' : 'mt-1'}`}
        >
            {text}
        </p>
    )
    return (
        <li className="flex items-start gap-3 border-b border-border-light px-6 py-3 last:border-b-0">
            {lead}
            <div className="min-w-0 flex-1">
                {textLeads && body}
                <div className={`flex items-start gap-2 ${textLeads ? 'mt-1 max-md:flex-wrap' : ''}`}>
                    <p
                        className={`m-0 flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2 text-[13px] leading-5 ${textLeads ? 'max-md:basis-full' : ''}`}
                    >
                        <span
                            className={`min-w-0 break-words ${textLeads ? 'text-text-secondary' : 'font-semibold text-text-primary'}`}
                        >
                            {author}
                        </span>
                        <span className="text-[12px] tabular-nums text-text-secondary">{formatDate(createdAt)}</span>
                    </p>
                    <div
                        className={`-my-1 -mr-2 flex shrink-0 items-center ${textLeads ? 'max-md:ml-auto max-md:empty:hidden' : ''}`}
                    >
                        {actions}
                    </div>
                </div>
                {!textLeads && body}
                <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 empty:hidden">
                    {children}
                    <NoteStatusChip createdAt={createdAt} permanent={permanent} resolved={resolved} />
                    {resolved && <ResolvedNoteLine autoResolved={autoResolved} when={formatDate(resolvedAt)} />}
                </div>
            </div>
        </li>
    )
}
