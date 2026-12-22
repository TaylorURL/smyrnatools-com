import React, { useId } from 'react'

import { NOTE_EXPIRY_MONTHS } from '../../../utils/notes/StaleNoteUtility'
import Toggle from '../../layout/Toggle'

/** The "keep this one" switch on the new-note form. It resets after each post; posted notes have
 *  none. `noun` is "comment" or "issue". On a phone it takes its own line above the button. */
export default function KeepPermanentSwitch({ checked, disabled = false, noun, onChange }) {
    const hintId = useId()
    const label = `Keep this ${noun} permanently`
    return (
        <label
            className={`flex min-w-0 flex-1 items-start gap-3 max-md:basis-full ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}
        >
            <Toggle
                aria-describedby={hintId}
                checked={checked}
                disabled={disabled}
                label={label}
                onChange={onChange}
                size="small"
            />
            <span className="flex min-w-0 flex-col">
                <span className="text-[13px] font-medium leading-[18px] text-text-primary">{label}</span>
                <span id={hintId} className="text-[12px] text-text-secondary">
                    {checked
                        ? `On: this ${noun} is never auto-resolved`
                        : `Off: marked resolved automatically after ${NOTE_EXPIRY_MONTHS} months`}
                </span>
            </span>
        </label>
    )
}
