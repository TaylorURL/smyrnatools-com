import React, { useId } from 'react'

import { DIALOG_INPUT, DialogField } from '../dialogs/Dialog'

/** A labelled input. `children` go between the input and its hint; the rest is passed to the input. */
export function SimpleField({
    children,
    className = '',
    hint,
    invalid = false,
    label,
    required = false,
    ...inputProps
}) {
    const id = useId()
    return (
        <DialogField
            htmlFor={id}
            hint={hint}
            label={
                <>
                    {label}
                    {required && <span aria-hidden="true"> *</span>}
                </>
            }
        >
            <input
                type="text"
                {...inputProps}
                id={id}
                aria-invalid={invalid}
                aria-required={required}
                className={`${DIALOG_INPUT} aria-[invalid=true]:border-status-danger max-md:h-11 ${className}`}
            />
            {children}
        </DialogField>
    )
}
