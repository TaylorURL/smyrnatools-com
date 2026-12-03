import React, { useState } from 'react'

import BlockingStateCard from './BlockingStateCard'

/** Full-screen notice when offline; the caller removes it when back online. The retry button stays
 *  off until `onRetry` finishes, so it can't run twice. */
function OfflineOverlay({ onRetry }) {
    const [isRetrying, setIsRetrying] = useState(false)
    const handleRetry = async () => {
        setIsRetrying(true)
        try {
            await onRetry()
        } finally {
            setIsRetrying(false)
        }
    }
    return (
        <BlockingStateCard
            titleId="offline-overlay-title"
            title="Connection lost"
            actions={
                <button
                    type="button"
                    className="btn-primary flex-1 justify-center sm:flex-none"
                    onClick={handleRetry}
                    disabled={isRetrying}
                >
                    <i
                        className={`fas fa-redo text-[12px] ${isRetrying ? 'animate-spin motion-reduce:animate-none' : ''}`}
                        aria-hidden="true"
                    />
                    {isRetrying ? 'Checking connection…' : 'Retry connection'}
                </button>
            }
        >
            Your connection appears to be offline or unstable. Please check your network and try again.
        </BlockingStateCard>
    )
}
export default OfflineOverlay
