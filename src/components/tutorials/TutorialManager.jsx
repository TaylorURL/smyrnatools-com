/* eslint-disable react/forbid-dom-props */
import React, { useEffect, useId, useRef, useState } from 'react'
import ReactDOM from 'react-dom'

import { useAccentColor } from '../../hooks/themes/useAccentColor'
import { useTutorial } from '../../hooks/tutorials/useTutorial'

/**
 * Registry of all available tutorial definitions.
 * Each key maps to a target selector and the popup's content. `beside` puts the popup to the right
 * of its target where there is room; every other popup goes under it.
 */
const TUTORIALS = {
    'account-nav-hint': {
        beside: true,
        message: 'Click on your profile to access account settings and customize your preferences.',
        targetSelector: '[data-tutorial-target="account-nav"]',
        title: 'Customize your experience'
    },
    'preferences-tab-hint': {
        message: 'Check out the Preferences tab to customize your accent color and other settings.',
        targetSelector: '[data-tutorial-target="preferences-tab"]',
        title: 'Preferences tab'
    }
}
/** The bubble's pointer: a square turned 45 degrees, half outside the bubble, with a border only
 *  on its two outer sides. Keyed by the bubble's side of the target. */
const ARROWS = {
    // Sits over the footer, so it takes the footer's fill.
    above: '-bottom-[6px] -translate-x-1/2 border-b border-r bg-bg-secondary',
    below: '-top-[6px] -translate-x-1/2 border-l border-t bg-bg-primary',
    beside: '-left-[6px] -translate-y-1/2 border-b border-l bg-bg-primary'
}
/** Room between the halo and the bubble, and between the bubble and the window's edge. */
const GAP = 16
const EDGE = 12

const clamp = (value, min, max) => Math.max(min, Math.min(value, max))

/** Where the bubble goes for a target: its side, its corner, and how far along that side the pointer
 *  sits, so the pointer still meets the target when the window's edge has moved the bubble. */
function placeBubble(target, { width, height }, beside) {
    const midX = target.left + target.width / 2
    const midY = target.top + target.height / 2
    const maxLeft = window.innerWidth - width - EDGE
    const maxTop = window.innerHeight - height - EDGE
    if (beside && target.right + GAP <= maxLeft) {
        const top = clamp(midY - height / 2, EDGE, maxTop)
        return { arrow: { top: clamp(midY - top, 16, height - 16) }, left: target.right + GAP, side: 'beside', top }
    }
    const left = clamp(midX - width / 2, EDGE, maxLeft)
    const arrow = { left: clamp(midX - left, 16, width - 16) }
    return target.bottom + GAP <= maxTop
        ? { arrow, left, side: 'below', top: target.bottom + GAP }
        : { arrow, left, side: 'above', top: Math.max(EDGE, target.top - height - GAP) }
}

/**
 * @param {Object} props
 * @param {string} props.tutorialId - Key into the TUTORIALS registry.
 * @param {Function} props.onDismiss - Callback invoked when the user clicks "Got it".
 */
function TutorialPopup({ tutorialId, onDismiss }) {
    const accentColor = useAccentColor()
    const [placement, setPlacement] = useState(null)
    const popupRef = useRef(null)
    const titleId = useId()
    const messageId = useId()
    const tutorial = TUTORIALS[tutorialId]
    useEffect(() => {
        if (!tutorial) return
        const place = () => {
            const targetRect = document.querySelector(tutorial.targetSelector)?.getBoundingClientRect()
            const popupEl = popupRef.current
            if (!popupEl || !targetRect?.width || !targetRect.height) return false
            const bubble = placeBubble(targetRect, popupEl.getBoundingClientRect(), tutorial.beside)
            setPlacement({ ...bubble, targetRect })
            return true
        }
        let attempts = 0
        const maxAttempts = 20
        let timer
        // The target may not exist yet, so keep checking until it has a size, then place the popup.
        const tryPlace = () => {
            if (!place() && ++attempts < maxAttempts) timer = setTimeout(tryPlace, 100)
        }
        timer = setTimeout(tryPlace, 200)
        window.addEventListener('resize', place)
        window.addEventListener('scroll', place, { capture: true, passive: true })
        return () => {
            clearTimeout(timer)
            window.removeEventListener('resize', place)
            window.removeEventListener('scroll', place, { capture: true })
        }
    }, [tutorial])
    if (!tutorial) return null
    const targetRect = placement?.targetRect
    return ReactDOM.createPortal(
        <>
            {placement && (
                <>
                    <svg aria-hidden="true" className="pointer-events-none fixed inset-0 z-tour-cutout h-full w-full">
                        <defs>
                            <mask id="tutorial-mask">
                                <rect fill="white" height="100%" width="100%" x="0" y="0" />
                                <rect
                                    fill="black"
                                    height={targetRect.height + 16}
                                    rx="6"
                                    width={targetRect.width + 16}
                                    x={targetRect.left - 8}
                                    y={targetRect.top - 8}
                                />
                            </mask>
                        </defs>
                        <rect
                            height="100%"
                            mask="url(#tutorial-mask)"
                            style={{ fill: 'var(--scrim-cutout)' }}
                            width="100%"
                            x="0"
                            y="0"
                        />
                    </svg>
                    <div
                        className="pointer-events-none fixed z-tour-halo box-border rounded-card animate-tutorial-pulse motion-reduce:animate-none"
                        style={{
                            '--tutorial-accent': accentColor,
                            border: `2px solid ${accentColor}`,
                            height: targetRect.height + 16,
                            left: targetRect.left - 8,
                            top: targetRect.top - 8,
                            width: targetRect.width + 16
                        }}
                    />
                </>
            )}
            <div
                ref={popupRef}
                role="dialog"
                aria-modal="false"
                aria-labelledby={titleId}
                aria-describedby={messageId}
                className={`fixed z-app-state w-[280px] max-w-[calc(100vw-24px)] rounded-card border border-border-light bg-bg-primary shadow-modal transition-opacity duration-200 ease-out motion-reduce:transition-none ${placement ? 'visible opacity-100' : 'invisible opacity-0'}`}
                style={{
                    left: placement ? placement.left : -9999,
                    top: placement ? placement.top : -9999
                }}
            >
                {placement && (
                    <span
                        aria-hidden="true"
                        className={`absolute h-3 w-3 rotate-45 border-border-light ${ARROWS[placement.side]}`}
                        style={placement.arrow}
                    />
                )}
                <div className="p-4">
                    <h2
                        id={titleId}
                        className="m-0 font-heading text-[15px] font-semibold leading-snug text-text-primary"
                    >
                        {tutorial.title}
                    </h2>
                    <p id={messageId} className="m-0 mt-1 text-[13px] leading-relaxed text-text-secondary">
                        {tutorial.message}
                    </p>
                </div>
                <div className="flex justify-end gap-2 rounded-b-card border-t border-border-light bg-bg-secondary px-4 py-3">
                    <button type="button" onClick={onDismiss} className="btn-primary">
                        Got it
                    </button>
                </div>
            </div>
        </>,
        document.body
    )
}
/**
 * Context-driven manager that renders the currently active tutorial popup.
 * Consumes TutorialContext to determine which tutorial (if any) to display.
 */
function TutorialManager() {
    const { activeTutorial, dismissTutorial } = useTutorial()
    if (!activeTutorial) return null
    return <TutorialPopup tutorialId={activeTutorial} onDismiss={() => dismissTutorial(activeTutorial)} />
}
export { TutorialManager, TutorialPopup }
export default TutorialManager
