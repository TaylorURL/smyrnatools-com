import React from 'react'

import { SEVERITY_TO_TONE } from '../../constants/issues/IssueModalConstants'
import { formatDate } from '../../utils/issues/IssueModalUtility'
import Badge from '../badges/Badge'
import Skeleton from '../layout/Skeleton'

/** The most notes shown on the record; the dialog has the rest. */
const SHOWN = 5

/** A truck's open issues or comments, to read in place. The button opens the dialog that adds and
 *  resolves them. `notes` is null while they load and undefined when they could not be loaded. */
export default function MixerNotesCard({ buttonLabel, emptyText, notes, onOpen, title }) {
    const hidden = Math.max(0, (notes?.length ?? 0) - SHOWN)
    return (
        <section className="min-w-0 rounded-card border border-border-light bg-bg-primary">
            <div className="flex items-center justify-between gap-3 border-b border-border-light py-1 pl-4 pr-1">
                <h3 className="m-0 font-heading text-[15px] font-semibold text-text-primary">
                    {title}
                    {notes && <span className="ml-2 font-normal tabular-nums text-text-secondary">{notes.length}</span>}
                </h3>
                <button type="button" className="btn-secondary border-transparent" onClick={onOpen}>
                    {buttonLabel}
                </button>
            </div>
            {notes === null && (
                <div className="p-4">
                    <Skeleton className="h-4 w-2/3" />
                </div>
            )}
            {notes === undefined && (
                <p className="m-0 p-4 text-[13px] text-text-secondary">{title} could not be loaded.</p>
            )}
            {notes?.length === 0 && <p className="m-0 p-4 text-[13px] text-text-secondary">{emptyText}</p>}
            {notes?.length > 0 && (
                <ul className="m-0 list-none divide-y divide-border-light p-0">
                    {notes.slice(0, SHOWN).map((note) => (
                        <li key={note.id} className="px-4 py-3">
                            <p className="m-0 whitespace-pre-wrap break-words text-[13px] leading-5 text-text-primary">
                                {note.text}
                            </p>
                            <p className="m-0 mt-1 flex flex-wrap items-center gap-2 text-xs text-text-secondary">
                                {note.severity && <Badge tone={SEVERITY_TO_TONE[note.severity]}>{note.severity}</Badge>}
                                {formatDate(note.createdAt)}
                            </p>
                        </li>
                    ))}
                    {hidden > 0 && <li className="px-4 py-3 text-xs text-text-secondary">{hidden} More</li>}
                </ul>
            )}
        </section>
    )
}
