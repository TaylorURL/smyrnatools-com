import React, { useCallback, useRef, useState } from 'react'

import VideoBackground from '../../components/shell/VideoBackground'
import { SRM_LOGO_URL } from '../../constants/media/MediaURLConstants'
import LoginForm from './parts/LoginForm'
import PortalDestinationCard from './parts/PortalDestinationCard'

const READY_MIX_URL = 'https://smyrnareadymix.com'
const SAMSARA_URL = 'https://samsara.com'
const FOCUS_AFTER_REVEAL_MS = 480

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
            {/* Fixed to the screen so the video covers it however far the page scrolls. The
                gradient keeps the see-through panels readable over the video. */}
            <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 bg-slate-950">
                <VideoBackground />
                <div className="absolute inset-0 bg-gradient-to-b from-slate-950/75 via-slate-950/55 to-slate-950/90" />
            </div>
            <header className="relative z-10 flex shrink-0 items-center gap-3 border-b border-white/10 bg-slate-950/40 px-4 py-2.5 backdrop-blur-xl sm:px-5">
                <button
                    type="button"
                    onClick={handleBrandClick}
                    aria-expanded={isRevealed}
                    aria-controls="portal-landing"
                    aria-label={isRevealed ? 'Hide sign-in portal' : 'Reveal sign-in portal'}
                    className="group flex min-w-0 cursor-pointer items-center gap-3 rounded-md border-none bg-transparent p-0 text-left transition-opacity duration-150 ease-out hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 motion-reduce:transition-none"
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
                        </span>
                        <span className="hidden text-[12px] text-white/60 sm:inline">
                            Operations, fleet and concrete
                        </span>
                    </span>
                </button>
            </header>
            <main className="relative z-10 flex flex-1 flex-col">
                {isRevealed ? (
                    <div
                        id="portal-landing"
                        className="mx-auto my-auto w-full max-w-[1080px] px-4 py-8 sm:px-6 sm:py-10 lg:py-14 animate-fade-in-up motion-reduce:animate-none"
                    >
                        <section aria-labelledby="portal-heading" className="mb-7 flex flex-col gap-2">
                            <h1
                                id="portal-heading"
                                className="m-0 font-heading text-[28px] font-bold leading-[1.05] tracking-tight text-white sm:text-[34px]"
                            >
                                Smyrna at a glance.
                            </h1>
                            <p className="m-0 max-w-xl text-[13.5px] leading-relaxed text-white/70">
                                Visit the company site, hop into the fleet platform, or sign in to the operations tool.
                            </p>
                        </section>
                        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,400px)] lg:gap-6">
                            <nav aria-label="Destinations" className="flex flex-col gap-2.5">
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
                            className="group flex w-full cursor-pointer flex-col items-center gap-5 rounded-card border border-transparent bg-transparent px-6 py-8 text-center transition-[transform,border-color,background-color] duration-200 ease-out hover:-translate-y-0.5 hover:border-white/15 hover:bg-white/[0.04] focus-visible:outline-none focus-visible:border-white/40 focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                        >
                            <span className="relative inline-flex h-16 w-16 items-center justify-center animate-fade-in motion-reduce:animate-none">
                                <span
                                    aria-hidden="true"
                                    className="absolute inset-0 rounded-full bg-white/10 transition-[transform,background-color] duration-300 ease-out group-hover:scale-110 group-hover:bg-white/15 motion-reduce:transition-none"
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
                            <span className="flex flex-col items-center gap-3">
                                <span className="font-heading text-[40px] font-bold leading-none tracking-tight text-white sm:text-[48px]">
                                    Smyrna Tools
                                </span>
                                <span className="inline-flex items-center gap-1.5 text-[13px] text-white/70 transition-colors duration-200 ease-out group-hover:text-white animate-fade-in motion-reduce:transition-none motion-reduce:animate-none">
                                    Sign in
                                    <i
                                        className="fas fa-arrow-right text-[10px] transition-transform duration-200 ease-out group-hover:translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
                                        aria-hidden="true"
                                    />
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
