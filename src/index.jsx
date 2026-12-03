import './styles/index.css'

import * as Sentry from '@sentry/react'
import React, { Suspense } from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'

import packageJson from '../package.json'
import App from './App'
import { AuthProvider } from './context/auth/AuthContext'
import { ConfirmProvider } from './context/dialogs/ConfirmContext'
import { PreferencesProvider } from './context/preferences/PreferencesContext'
import { TutorialProvider } from './context/tutorials/TutorialContext'
import { getSessionUserId } from './services/auth/SessionService'
import { importChunk, lazyWithRecovery } from './utils/network/ChunkRecoveryUtility'

// The three public pages are the only routes; every other path is the app, which picks its screen
// from state. They load on demand to keep the main bundle small.
const ContactView = lazyWithRecovery(() => import('./views/legal/ContactView'))
const PrivacyView = lazyWithRecovery(() => import('./views/legal/PrivacyView'))
const TermsView = lazyWithRecovery(() => import('./views/legal/TermsView'))

const SENTRY_DSN = import.meta.env.REACT_APP_SENTRY_DSN

if (SENTRY_DSN) {
    Sentry.init({
        beforeSend(event) {
            if (event.user) {
                delete event.user.email
                delete event.user.ip_address
                delete event.user.username
            }
            return event
        },
        dsn: SENTRY_DSN,
        environment: import.meta.env.MODE,
        integrations: [Sentry.browserTracingIntegration()],
        release: `smyrnatools@${packageJson.version}`,
        sendDefaultPii: false
    })
}

/** Minimal full-screen error fallback shown when the root ErrorBoundary catches. */
function ErrorFallback() {
    return (
        <div className="flex min-h-screen items-center justify-center bg-gray-100 p-6 dark:bg-gray-900">
            <div className="max-w-md rounded-lg bg-white p-8 text-center shadow-lg dark:bg-gray-800">
                <h1 className="mb-2 text-xl font-bold text-gray-900 dark:text-gray-100">Something went wrong</h1>
                <p className="mb-6 text-sm text-gray-600 dark:text-gray-400">
                    An unexpected error occurred. Please reload the page to try again.
                </p>
                <button
                    type="button"
                    className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                    onClick={() => window.location.reload()}
                >
                    Reload Page
                </button>
            </div>
        </div>
    )
}

/** Keeps Sentry's user and region current from the sign-in, sign-out and region events. Only the
 *  user ID is sent; `beforeSend` strips email, username and IP. */
function configureSentryUserScope() {
    if (!SENTRY_DSN) return

    const attachUser = () => {
        const userId = getSessionUserId()
        if (userId) Sentry.setUser({ id: userId })
    }

    const detachUser = () => {
        Sentry.setUser(null)
    }

    const attachRegion = (event) => {
        const region = event?.detail
        if (region?.code) {
            Sentry.setTag('region.code', region.code)
            Sentry.setTag('region.name', region.name)
            Sentry.setTag('region.type', region.type)
        }
    }

    window.addEventListener('authSuccess', attachUser)
    window.addEventListener('authSignOut', detachUser)
    window.addEventListener('region-changed', attachRegion)

    attachUser()
}

configureSentryUserScope()

ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <BrowserRouter>
            <AuthProvider>
                <PreferencesProvider>
                    <TutorialProvider>
                        <ConfirmProvider>
                            <Sentry.ErrorBoundary fallback={<ErrorFallback />}>
                                <Suspense fallback={null}>
                                    <Routes>
                                        <Route path="/privacy" element={<PrivacyView />} />
                                        <Route path="/terms" element={<TermsView />} />
                                        <Route path="/contact" element={<ContactView />} />
                                        <Route path="*" element={<App />} />
                                    </Routes>
                                </Suspense>
                            </Sentry.ErrorBoundary>
                        </ConfirmProvider>
                    </TutorialProvider>
                </PreferencesProvider>
            </AuthProvider>
        </BrowserRouter>
    </React.StrictMode>
)
const runWhenIdle = (callback) => {
    if ('requestIdleCallback' in window) {
        window.requestIdleCallback(callback, { timeout: 2000 })
    } else {
        setTimeout(callback, 1)
    }
}
// Nothing waits on this import, so if its file is gone after a deploy, the error is caught here
// instead of reported. Errors thrown by the module itself still go through.
runWhenIdle(() => {
    importChunk(() => import('./utils/monitoring/VitalsUtility')).then(
        (module) => {
            module.default()
        },
        () => {}
    )
})
// The site has no service worker. Remove any old one and its caches, since it would keep
// intercepting requests, including the video's.
if ('serviceWorker' in navigator) {
    runWhenIdle(() => {
        navigator.serviceWorker
            .getRegistrations()
            .then((registrations) => Promise.all(registrations.map((registration) => registration.unregister())))
            .then((results) => {
                if (results.some(Boolean) && 'caches' in window) {
                    return caches.keys().then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
                }
                return null
            })
            .catch(() => {})
    })
}
