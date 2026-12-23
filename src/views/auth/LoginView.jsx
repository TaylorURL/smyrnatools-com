import React, { useCallback, useRef, useState } from 'react'

import VideoBackground from '../../components/shell/VideoBackground'
import { SRM_LOGO_URL } from '../../constants/media/MediaURLConstants'
import LoginForm from './parts/LoginForm'
import { MEDIA_FOCUS_CLS } from './parts/LoginPanel'
import PortalDestinationCard from './parts/PortalDestinationCard'

const READY_MIX_URL = 'https://smyrnareadymix.com'
const SAMSARA_URL = 'https://samsara.com'
const FOCUS_AFTER_REVEAL_MS = 480

/** Soft dark patch behind text that sits straight on the video, so the video itself keeps its light. */
const TextScrim = () => (
    <span aria-hidden="true" className="pointer-events-none absolute -inset-6 -z-10 bg-slate-950/60 blur-2xl" />
)

/** The public sign-in page, always light on dark over the video. Clicking the title shows or hides
 *  the cards and sign-in panel; hiding them moves focus back to the title. */
function LoginView() {
    const loginPanelRef = useRef(null)
    const gateButtonRef = useRef(null)
    const [isRevealed, setIsRevealed] = useState(false)

    const focusEmailField = useCallback(() => {
        const node = loginPanelRef.current
        if (!node) return
        const emailInput = node.querySelector('input[type="email"]')
        if (emailInput) emailInput.focus({ preventScroll: true })
    }, [])

    const focusLoginPanel = useCallback(() => {
        const node = loginPanelRef.current
        if (!node) return
        node.scrollIntoView({ behavior: 'smooth', block: 'center' })
        window.setTimeout(focusEmailField, 350)
    }, [focusEmailField])

    const reveal = useCallback(() => {
        setIsRevealed(true)
        window.setTimeout(focusEmailField, FOCUS_AFTER_REVEAL_MS)
    }, [focusEmailField])

    const conceal = useCallback(() => {
        setIsRevealed(false)
        window.setTimeout(() => gateButtonRef.current?.focus({ preventScroll: true }), 0)
    }, [])

    const handleBrandClick = useCallback(() => {
        if (isRevealed) conceal()
        else reveal()
    }, [isRevealed, reveal, conceal])

    return (
        <div className="relative flex min-h-0 w-full flex-1 flex-col overflow-y-auto overflow-x-hidden text-white">
            {/* Fixed to the screen so the video covers it however far the page scrolls. */}
            <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 bg-slate-950">
                <VideoBackground />
            </div>
            <header className="relative z-10 flex shrink-0 items-center gap-3 border-b border-white/10 bg-slate-950/60 px-4 py-3 backdrop-blur-xl md:px-6">
                <button
                    type="button"
                    onClick={handleBrandClick}
                    aria-expanded={isRevealed}
                    aria-controls="portal-landing"
                    aria-label={`Smyrna Portal Operations, fleet and concrete, ${isRevealed ? 'hide' : 'reveal'} sign-in portal`}
                    className={`group flex min-w-0 cursor-pointer items-center gap-3 rounded-[4px] border-none bg-transparent p-0 text-left transition-opacity duration-150 ease-out hover:opacity-90 active:opacity-80 motion-reduce:transition-none ${MEDIA_FOCUS_CLS}`}
                >
                    <img
                        src={SRM_LOGO_URL}
                        alt="Smyrna Ready Mix"
                        width={28}
                        height={28}
                        className="h-7 w-7 shrink-0"
                        loading="eager"
                        fetchPriority="high"
                    />
                    <span className="flex min-w-0 flex-col leading-tight">
                        <span className="font-heading text-[15px] font-bold tracking-tight text-white">
                            Smyrna Portal
                        </span>{' '}
                        <span className="hidden text-[12px] text-white/70 sm:inline">
                            Operations, fleet and concrete
                        </span>
                    </span>
                </button>
            </header>
            <main className="relative z-10 flex flex-1 flex-col">
                {isRevealed ? (
                    <div
                        id="portal-landing"
                        className="mx-auto w-full max-w-xl px-4 py-8 md:px-6 lg:max-w-[1080px] lg:pt-20 animate-fade-in-up motion-reduce:animate-none"
                    >
                        <section
                            aria-labelledby="portal-heading"
                            className="relative isolate mb-6 flex w-fit flex-col gap-2"
                        >
                            <TextScrim />
                            <h1
                                id="portal-heading"
                                className="m-0 font-heading text-[28px] font-bold leading-[1.05] tracking-tight text-white sm:text-[34px]"
                            >
                                Smyrna at a glance.
                            </h1>
                            <p className="m-0 max-w-xl text-[14px] leading-relaxed text-white/90">
                                Visit the company site, hop into the fleet platform, or sign in to the operations tool.
                            </p>
                        </section>
                        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,400px)]">
                            <nav aria-label="Destinations" className="flex flex-col gap-3">
                                <PortalDestinationCard
                                    title="Smyrna Ready Mix"
                                    description="Company site — services, plants, and ways to request concrete."
                                    href={READY_MIX_URL}
                                    icon="industry"
                                    meta="Corporate"
                                    tone="info"
                                />
                                <PortalDestinationCard
                                    title="Samsara"
                                    description="Fleet telematics, dash cams, and routing for drivers and dispatchers."
                                    href={SAMSARA_URL}
                                    icon="satellite-dish"
                                    meta="Fleet platform"
                                    tone="success"
                                />
                                <PortalDestinationCard
                                    title="Smyrna Tools"
                                    description="Internal operations — plants, fleet, people, and reporting."
                                    onClick={focusLoginPanel}
                                    icon="toolbox"
                                    meta="Internal, sign-in required"
                                    tone="accent"
                                />
                            </nav>
                            <section ref={loginPanelRef} aria-label="Smyrna Tools sign in" className="w-full">
                                <LoginForm />
                            </section>
                        </div>
                    </div>
                ) : (
                    <div className="m-auto flex w-full max-w-md flex-col items-center px-6 py-12">
                        {/* Only the pieces around the title fade in. The title shows in the first
                            frame, since fading it would delay the page's main paint. */}
                        <button
                            type="button"
                            ref={gateButtonRef}
                            onClick={reveal}
                            aria-expanded={isRevealed}
                            aria-controls="portal-landing"
                            className={`group flex w-full cursor-pointer flex-col items-center gap-5 rounded-card border border-transparent bg-transparent px-6 py-8 text-center transition-colors duration-200 ease-out hover:border-white/20 hover:bg-white/[0.04] active:bg-white/[0.08] motion-reduce:transition-none ${MEDIA_FOCUS_CLS}`}
                        >
                            <span className="relative inline-flex h-16 w-16 items-center justify-center animate-fade-in motion-reduce:animate-none">
                                <span
                                    aria-hidden="true"
                                    className="absolute inset-0 rounded-full bg-white/10 transition-colors duration-200 ease-out group-hover:bg-white/15 motion-reduce:transition-none"
                                />
                                <img
                                    src={SRM_LOGO_URL}
                                    alt=""
                                    aria-hidden="true"
                                    width={48}
                                    height={48}
                                    className="relative h-12 w-12"
                                    loading="eager"
                                    fetchPriority="high"
                                />
                            </span>
                            <span className="relative isolate flex flex-col items-center gap-3">
                                <TextScrim />
                                <span className="font-heading text-[40px] font-bold leading-none tracking-tight text-white sm:text-[48px]">
                                    Smyrna Tools
                                </span>
                                <span className="inline-flex items-center gap-2 text-[13px] text-white/90 transition-colors duration-200 ease-out group-hover:text-white animate-fade-in motion-reduce:transition-none motion-reduce:animate-none">
                                    Sign In
                                    <i className="fas fa-arrow-right text-[10px]" aria-hidden="true" />
                                </span>
                            </span>
                        </button>
                    </div>
                )}
            </main>
        </div>
    )
}

export default LoginView
