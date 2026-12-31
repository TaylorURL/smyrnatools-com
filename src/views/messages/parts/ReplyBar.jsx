import React, { useRef, useState } from 'react'

import Notice from '../../../components/layout/Notice'

/** Fixed reply bar at the bottom of the conversation. Auto-grows up to 100px,
 *  submits on plain Enter, allows Shift-Enter for newlines. */
export default function ReplyBar({ onSend, otherName }) {
    const [body, setBody] = useState('')
    const [sending, setSending] = useState(false)
    const [error, setError] = useState('')
    const textareaRef = useRef(null)

    const handleSend = async () => {
        const text = body.trim()
        if (!text || sending) return
        setSending(true)
        setError('')
        setBody('')
        if (textareaRef.current) textareaRef.current.style.height = 'auto'
        try {
            await onSend(text)
        } catch (e) {
            // Back in the box, ahead of anything typed while it was being sent.
            setBody((typed) => (typed ? `${text}\n${typed}` : text))
            setError(`Your message to ${otherName} was not sent. ${e?.message || ''}`.trim())
        }
        setSending(false)
        textareaRef.current?.focus()
    }

    const canSend = !!body.trim() && !sending

    return (
        <div className="flex shrink-0 flex-col gap-2 border-t border-border-light bg-bg-primary px-4 py-3 md:px-6">
            {error && (
                <Notice tone="danger" role="alert">
                    {error}
                </Notice>
            )}
            <div className="flex items-end gap-2">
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
        </div>
    )
}
