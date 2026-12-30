import React from 'react'

import { GrammarUtility } from '../../utils/text/GrammarUtility'

const MIN_DIALABLE_DIGITS = 7
const stripToDigits = (phone) => String(phone || '').replace(/\D/g, '')

/** A phone number as a `tel:` link that opens the dialer (a plain span when it has too few
 *  digits). The click doesn't reach the row's own click handler.
 * @param {object} props
 * @param {string} props.phone     - Raw phone string (any format).
 * @param {string} [props.display] - Label to show instead of `GrammarUtility.formatPhone`.
 * @param {string} [props.className]
 * @param {object} [props.style]
 * @param {string} [props.title]
 */
function PhoneLink({ className = '', display, phone, style, title }) {
    if (!phone) return null
    const digits = stripToDigits(phone)
    const label = display ?? GrammarUtility.formatPhone(phone)
    if (digits.length < MIN_DIALABLE_DIGITS) {
        return (
            <span className={className} style={style} title={title}>
                {label}
            </span>
        )
    }
    return (
        <a
            href={`tel:${digits}`}
            className={`relative text-current underline-offset-2 max-md:before:absolute max-md:before:-inset-2 max-md:before:content-[''] transition-colors duration-150 hover:text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary rounded-[3px] ${className}`.trim()}
            style={style}
            title={title || `Call ${label}`}
            aria-label={`Call ${label}`}
            onClick={(event) => event.stopPropagation()}
        >
            {label}
        </a>
    )
}

export default PhoneLink
