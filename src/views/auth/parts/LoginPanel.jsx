import React from 'react'

/** Focus ring for anything pressable over the video, where the accent colour would be lost. */
export const MEDIA_FOCUS_CLS =
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950'

export const FIELD_CLS =
    'h-10 w-full rounded-[4px] border border-white/20 bg-white/[0.06] px-3 text-[14px] text-white transition-colors duration-150 ease-out motion-reduce:transition-none ' +
    'hover:border-white/30 focus:border-white/50 focus:bg-white/[0.1] focus:outline-none field-on-media'

export const FIELD_INVALID_CLS = 'border-rose-400/70 bg-rose-400/[0.08]'

export const FIELD_LABEL_CLS = 'text-[12px] font-medium text-white/75'

export const PANEL_LINK_CLS = `relative cursor-pointer rounded-[3px] border-none bg-transparent p-0 text-[12px] text-sky-300 max-md:before:absolute max-md:before:-inset-2 max-md:before:content-[''] transition-colors duration-150 ease-out hover:text-sky-200 hover:underline active:text-sky-100 motion-reduce:transition-none ${MEDIA_FOCUS_CLS}`

const ALERT_TONES = {
    error: { box: 'border-rose-400/40 bg-rose-400/10', icon: 'fa-exclamation-circle text-rose-300', role: 'alert' },
    notice: { box: 'border-amber-400/40 bg-amber-400/10', icon: 'fa-info-circle text-amber-300', role: 'status' },
    success: {
        box: 'border-emerald-400/40 bg-emerald-400/10',
        icon: 'fa-check-circle text-emerald-300',
        role: 'status'
    }
}

/** A message inside the panel, placed under the fields it is about. */
export function LoginAlert({ children, id, tone }) {
    const { box, icon, role } = ALERT_TONES[tone]
    return (
        <div
            role={role}
            id={id}
            aria-live={role === 'status' ? 'polite' : undefined}
            className={`flex items-start gap-2 rounded-[4px] border px-3 py-2 text-[13px] leading-snug text-white animate-msg-in motion-reduce:animate-none ${box}`}
        >
            <i className={`fas mt-0.5 shrink-0 ${icon}`} aria-hidden="true" />
            <span>{children}</span>
        </div>
    )
}

/** The panel's one main button. While `busy` it is off and shows `busyLabel`. */
export function LoginSubmitButton({ busy, busyLabel, icon, label }) {
    // Slightly see-through whites, since index.css darkens the plain white background in the dark theme.
    return (
        <button
            type="submit"
            disabled={busy}
            className={`inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-[4px] border border-white/20 bg-white/[0.98] px-4 text-[13px] font-bold tracking-tight text-slate-950 transition-colors duration-150 ease-out hover:bg-white/[0.92] active:bg-white/[0.84] disabled:cursor-not-allowed disabled:opacity-70 motion-reduce:transition-none ${MEDIA_FOCUS_CLS}`}
        >
            <i className={`fas ${busy ? 'fa-circle-notch fa-spin' : icon}`} aria-hidden="true" />
            {busy ? busyLabel : label}
        </button>
    )
}

/** The glass card every sign-in step is drawn in, so sign in, sign up and password reset share one
 *  frame. The last row leads to the other step. */
export default function LoginPanel({ children, description, onSwitch, switchLabel, switchPrompt, title }) {
    return (
        <div className="w-full rounded-card border border-white/10 bg-slate-950/60 p-5 shadow-modal backdrop-blur-xl sm:p-6">
            <div className="mb-5 flex flex-col gap-2">
                <h2 className="m-0 font-heading text-[22px] font-bold leading-tight tracking-tight text-white">
                    {title}
                </h2>
                <p className="m-0 text-[13px] text-white/70">{description}</p>
            </div>
            {children}
            <div className="mt-5 flex items-center justify-center gap-2 border-t border-white/10 pt-4 text-[12px]">
                <span className="text-white/70">{switchPrompt}</span>
                <button type="button" onClick={onSwitch} className={`${PANEL_LINK_CLS} font-bold`}>
                    {switchLabel}
                </button>
            </div>
        </div>
    )
}
