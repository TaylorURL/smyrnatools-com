/* eslint-disable react/forbid-dom-props */
import React from 'react'

import { FIELD_LABEL_CLASS } from '../../constants/verifications/VerificationModalConstants'

export function FieldLabel({ children, required }) {
    return (
        <label className={FIELD_LABEL_CLASS} style={{ color: 'var(--text-secondary)' }}>
            {children}
            {required && (
                <span className="text-text-primary" aria-label="required">
                    *
                </span>
            )}
        </label>
    )
}
