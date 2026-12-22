import React, { useRef, useState } from 'react'

/** Fixed reply bar at the bottom of the conversation. Auto-grows up to 100px,
 *  submits on plain Enter, allows Shift-Enter for newlines. */
export default function ReplyBar({ onSend, otherName }) {
    const [body, setBody] = useState('')
    const [sending, setSending] = useState(false)
    const textareaRef = useRef(null)

    const handleSend = async () => {
        const text = body.trim()
        if (!text || sending) return
        setSending(true)
        setBody('')
        if (textareaRef.current) textareaRef.current.style.height = 'auto'
        try {
            await onSend(text)
        } catch {
            // onSend surfaces its own error; this only has to stop the throw from
            // leaving the composer stuck in the sending state.
        }
        setSending(false)
        textareaRef.current?.focus()
    }

    const canSend = !!body.trim() && !sending

    return (
        <div className="flex items-end gap-2 px-4 py-3 md:px-6 shrink-0 bg-bg-primary border-t border-border-light">
            <textarea
                ref={textareaRef}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault()
                        handleSend()
                    }
                }}
                placeholder={`Message ${otherName}…`}
                aria-label={`Message ${otherName}`}
                rows="1"
                className="max-h-[100px] min-h-9 min-w-0 flex-1 resize-none rounded-[4px] border border-border-medium bg-bg-primary px-3 py-2 text-[13px] leading-[18px] text-text-primary placeholder:truncate placeholder:text-text-tertiary transition-colors duration-150 focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                onInput={(e) => {
                    // Resizing runs in the next frame, not in the handler, so it doesn't force
                    // a layout that delays the typed character.
                    const field = e.target
                    requestAnimationFrame(() => {
                        field.style.height = 'auto'
                        // scrollHeight leaves out the border, which the set height includes.
                        const border = field.offsetHeight - field.clientHeight
                        field.style.height = Math.min(field.scrollHeight + border, 100) + 'px'
                    })
                }}
            />
            <button
                type="button"
                onClick={handleSend}
                disabled={!canSend}
                className="btn-primary w-9 justify-center px-0"
                aria-label="Send message"
            >
                <i
                    className={`fas ${sending ? 'fa-spinner animate-dv-spin' : 'fa-paper-plane'} text-[12px]`}
                    aria-hidden="true"
                />
            </button>
        </div>
    )
}
