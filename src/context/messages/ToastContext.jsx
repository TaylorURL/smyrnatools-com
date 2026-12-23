import React, { createContext, useCallback, useEffect, useRef, useState } from 'react'

import DetailViewMessagePortal from '../../components/sections/detail-view/DetailViewMessagePortal'

const SHOWN_MS = 4000

export const ToastContext = createContext(() => {})

/** Shows one short message at the bottom of the page. It stays up when the page that asked for it
 *  closes. */
export function ToastProvider({ children }) {
    const [message, setMessage] = useState('')
    const timerRef = useRef(null)
    const showToast = useCallback((text) => {
        clearTimeout(timerRef.current)
        setMessage(text)
        timerRef.current = setTimeout(() => setMessage(''), SHOWN_MS)
    }, [])
    useEffect(() => () => clearTimeout(timerRef.current), [])
    return (
        <ToastContext.Provider value={showToast}>
            {children}
            <DetailViewMessagePortal message={message} />
        </ToastContext.Provider>
    )
}
