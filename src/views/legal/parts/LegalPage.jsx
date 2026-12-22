import React from 'react'
import { Link } from 'react-router-dom'

import AppFooter from '../../../components/shell/AppFooter'
import { SRM_LOGO_URL } from '../../../constants/media/MediaURLConstants'

/** One column of about 70 characters, shared by the header and the text so both start at one edge. */
const COLUMN_CLS = 'mx-auto w-full max-w-[600px] px-4 md:px-6'

/** Shared layout for the privacy, terms and contact pages. They have their own header and use the
 *  current theme (light for new visitors). */
function LegalPage({ title, summary, effective, children }) {
    return (
        <div className="flex h-full w-full flex-col overflow-y-auto bg-bg-secondary font-sans">
            <header className="shrink-0 border-b border-border-light bg-bg-primary">
                <div className={`${COLUMN_CLS} flex items-center py-3`}>
                    <Link
                        to="/"
                        className="group flex min-w-0 items-center gap-3 rounded-[4px] transition-opacity duration-150 ease-out hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary motion-reduce:transition-none"
                    >
                        <img
                            src={SRM_LOGO_URL}
                            alt=""
                            aria-hidden="true"
                            width={28}
                            height={28}
                            className="h-7 w-7 shrink-0"
                        />
                        <span className="flex min-w-0 flex-col leading-tight">
                            <span className="font-heading text-[15px] font-semibold text-text-primary">
                                Smyrna Tools
                            </span>
                            <span className="text-[12px] font-medium text-text-secondary">
                                Operations · Fleet · Concrete
                            </span>
                        </span>
                    </Link>
                </div>
            </header>
            <main className="flex-1">
                <article className={`${COLUMN_CLS} pb-12 pt-4 md:pt-6`}>
                    <h1 className="m-0 font-heading text-[20px] font-semibold md:text-[28px] leading-tight text-text-primary">
                        {title}
                    </h1>
                    <p className="mb-0 mt-2 text-[15px] leading-relaxed text-text-secondary">{summary}</p>
                    <p className="mb-0 mt-2 text-[12px] font-medium text-text-secondary">In effect {effective}</p>
                    <div className="mt-8 flex flex-col gap-8">{children}</div>
                </article>
            </main>
            <AppFooter />
        </div>
    )
}

/** One titled block of a legal page. */
export function LegalSection({ heading, children }) {
    return (
        <section className="flex flex-col gap-2">
            <h2 className="m-0 font-heading text-[15px] font-semibold leading-tight text-text-primary md:text-[20px]">
                {heading}
            </h2>
            {children}
        </section>
    )
}

/** Body paragraph, sized and spaced to read as running prose. */
export function LegalParagraph({ children }) {
    return <p className="m-0 text-[15px] leading-relaxed text-text-secondary">{children}</p>
}

const LINK_CLASS =
    'rounded-[3px] font-semibold text-accent underline underline-offset-2 transition-opacity duration-150 ease-out hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary motion-reduce:transition-none'

/** Inline link inside legal prose. `to` routes internally, `href` leaves the site. */
export function LegalLink({ to, href, children }) {
    if (href) {
        return (
            <a href={href} target="_blank" rel="noopener noreferrer" className={LINK_CLASS}>
                {children}
            </a>
        )
    }
    return (
        <Link to={to} className={LINK_CLASS}>
            {children}
        </Link>
    )
}

/** Bulleted list for the places a section enumerates rather than explains. */
export function LegalList({ items }) {
    return (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {items.map((item) => (
                <li key={item.term} className="flex gap-3 text-[15px] leading-relaxed text-text-secondary">
                    <span aria-hidden="true" className="mt-[0.65em] h-1 w-1 shrink-0 rounded-full bg-accent" />
                    <span>
                        <strong className="font-semibold text-text-primary">{item.term}</strong> {item.detail}
                    </span>
                </li>
            ))}
        </ul>
    )
}

export default LegalPage
