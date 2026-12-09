/* eslint-disable react/forbid-dom-props */
import React from 'react'

import { FIELD_STYLE } from '../../constants/verifications/VerificationModalConstants'
import { FieldLabel } from './FieldLabel'

export function SimpleField({ label, onChange, placeholder, required, value }) {
    return (
        <div>
            <FieldLabel required={required}>{label}</FieldLabel>
            <input
                type="text"
                placeholder={placeholder}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className="w-full rounded-md px-3 py-2 text-[13px] outline-none focus-visible:outline-none focus:ring-2 focus:ring-offset-0 transition-shadow"
                style={FIELD_STYLE}
            />
        </div>
    )
}
