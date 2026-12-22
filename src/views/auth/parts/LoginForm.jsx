import React, { memo, Suspense, useCallback, useEffect, useRef, useState } from 'react'

import { SESSION_STORAGE_KEYS } from '../../../constants/auth/AuthConstants'
import { useAuth } from '../../../hooks/auth/useAuth'
import { lazyWithRecovery } from '../../../utils/network/ChunkRecoveryUtility'
import ValidationUtility from '../../../utils/validations/ValidationUtility'
import LoginPanel, {
    FIELD_CLS,
    FIELD_INVALID_CLS,
    FIELD_LABEL_CLS,
    LoginAlert,
    LoginSubmitButton,
    MEDIA_FOCUS_CLS,
    PANEL_LINK_CLS
} from './LoginPanel'

const PasswordRecoveryView = lazyWithRecovery(() => import('../PasswordRecoveryView'))

const STRENGTH_DEBOUNCE_MS = 300
const SUBMIT_TIMEOUT_MS = 10000

const STRENGTH_TONE_CLS = {
    Medium: 'text-amber-300',
    Strong: 'text-emerald-300',
    Weak: 'text-rose-300'
}

const STRENGTH_FILL_CLS = {
    Medium: 'bg-amber-300',
    Strong: 'bg-emerald-300',
    Weak: 'bg-rose-300'
}

const STRENGTH_WIDTH_CLS = {
    Medium: 'w-2/3',
    Strong: 'w-full',
    Weak: 'w-1/3'
}

/** Drawn for as long as sign-up is open, so the fields below it stay put once a password is scored. */
const PasswordStrengthBar = memo(function PasswordStrengthBar({ strength }) {
    return (
        <div className="flex h-4 items-center gap-2">
            <div className="h-1 flex-1 rounded-full bg-white/10">
                <div
                    className={`h-full rounded-full transition-[width] duration-300 ease-out motion-reduce:transition-none ${STRENGTH_FILL_CLS[strength] || ''} ${STRENGTH_WIDTH_CLS[strength] || 'w-0'}`}
                />
            </div>
            {strength && (
                <span className={`text-[12px] font-semibold ${STRENGTH_TONE_CLS[strength] || 'text-white/70'}`}>
                    {strength}
                </span>
            )}
        </div>
    )
})

/** Constant-time string comparison to prevent timing attacks on password matching. */
const constantTimeEqual = (a, b) => {
    if (a.length !== b.length) return false
    let mismatch = 0
    for (let i = 0; i < a.length; i++) {
        mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i)
    }
    return mismatch === 0
}

const ERROR_ALERT_ID = 'login-error'

/** Sign-in and sign-up in one panel, always light on dark over the video. Password reset loads
 *  only when opened. */
function LoginForm() {
    const [isSignUp, setIsSignUp] = useState(false)
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [firstName, setFirstName] = useState('')
    const [lastName, setLastName] = useState('')
    const [errorMessage, setErrorMessage] = useState('')
    const [invalidFields, setInvalidFields] = useState([])
    const [successMessage, setSuccessMessage] = useState('')
    const [passwordStrength, setPasswordStrength] = useState('')
    const { signIn, signUp, loading, error, errorReachedServer } = useAuth()
    const timeoutRef = useRef(null)
    const [showRecovery, setShowRecovery] = useState(false)
    const [showPassword, setShowPassword] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)
    // Shown once when the session ran out (not on Sign Out). `useAuthSession` sets the flag.
    const [sessionExpiredNotice, setSessionExpiredNotice] = useState(false)

    /** Classes and ARIA for a field. A field named in the error is marked invalid and linked to the
     *  message, so screen readers announce it. */
    const fieldProps = (field, extra = '') => {
        const isInvalid = invalidFields.includes(field)
        return {
            className: `${FIELD_CLS}${extra ? ` ${extra}` : ''}${isInvalid ? ` ${FIELD_INVALID_CLS}` : ''}`,
            ...(isInvalid ? { 'aria-describedby': ERROR_ALERT_ID, 'aria-invalid': true } : {})
        }
    }

    useEffect(() => {
        try {
            if (sessionStorage.getItem(SESSION_STORAGE_KEYS.SESSION_EXPIRED_BANNER) === '1') {
                setSessionExpiredNotice(true)
                sessionStorage.removeItem(SESSION_STORAGE_KEYS.SESSION_EXPIRED_BANNER)
            }
        } catch {}
    }, [])

    useEffect(() => {
        return () => {
            if (timeoutRef.current) clearTimeout(timeoutRef.current)
        }
    }, [])

    useEffect(() => {
        if (!password || !isSignUp) {
            setPasswordStrength('')
            return
        }
        // `cancelled` covers the window the timer alone cannot: the scoring
        // call is async, so it can still resolve after the effect is torn down.
        let cancelled = false
        const timer = setTimeout(async () => {
            const strengthValue = await ValidationUtility.passwordStrength(password)
            if (cancelled) return
            setPasswordStrength(strengthValue ? strengthValue.charAt(0).toUpperCase() + strengthValue.slice(1) : '')
        }, STRENGTH_DEBOUNCE_MS)
        return () => {
            cancelled = true
            clearTimeout(timer)
        }
    }, [password, isSignUp])

    useEffect(() => {
        if (error) {
            setErrorMessage(error)
            // Only a server that answered has judged the credentials; marking them invalid after a request
            // that never arrived would tell the reader their details are wrong when the connection is the problem.
            setInvalidFields(errorReachedServer === false ? [] : ['email', 'password'])
            setSuccessMessage('')
        }
    }, [error, errorReachedServer])

    /** Handles sign-in or sign-up with a 10s safety timeout to prevent infinite loading state. */
    const handleSubmit = useCallback(
        async (e) => {
            e.preventDefault()
            if (isSubmitting || loading) return
            setErrorMessage('')
            setInvalidFields([])
            setSuccessMessage('')
            setIsSubmitting(true)
            if (timeoutRef.current) clearTimeout(timeoutRef.current)
            timeoutRef.current = setTimeout(() => {
                setIsSubmitting(false)
                setErrorMessage('The operation timed out. Please try again.')
            }, SUBMIT_TIMEOUT_MS)
            try {
                if (isSignUp) {
                    if (!email || !password || !confirmPassword || !firstName || !lastName) {
                        setErrorMessage('Please complete all fields.')
                        setInvalidFields(
                            [
                                !firstName && 'firstName',
                                !lastName && 'lastName',
                                !email && 'email',
                                !password && 'password',
                                !confirmPassword && 'confirmPassword'
                            ].filter(Boolean)
                        )
                        if (timeoutRef.current) clearTimeout(timeoutRef.current)
                        setIsSubmitting(false)
                        return
                    }
                    if (!constantTimeEqual(password, confirmPassword)) {
                        setErrorMessage('Passwords do not match.')
                        setInvalidFields(['password', 'confirmPassword'])
                        if (timeoutRef.current) clearTimeout(timeoutRef.current)
                        setIsSubmitting(false)
                        return
                    }
                    const normFirst = await ValidationUtility.normalizeName(firstName)
                    const normLast = await ValidationUtility.normalizeName(lastName)
                    await signUp(email, password, normFirst, normLast)
                    if (timeoutRef.current) clearTimeout(timeoutRef.current)
                    setSuccessMessage('Account created successfully.')
                } else {
                    if (!email || !password) {
                        setErrorMessage('Please enter your email and password.')
                        setInvalidFields([!email && 'email', !password && 'password'].filter(Boolean))
                        if (timeoutRef.current) clearTimeout(timeoutRef.current)
                        setIsSubmitting(false)
                        return
                    }
                    const result = await signIn(email, password)
                    if (!result?.id) throw new Error('Sign in failed - no user data returned')
                    if (timeoutRef.current) clearTimeout(timeoutRef.current)
                    setSuccessMessage('Signed in successfully.')
                }
            } catch (err) {
                if (timeoutRef.current) clearTimeout(timeoutRef.current)
                setErrorMessage(err?.message || 'An authentication error occurred. Please try again.')
                setInvalidFields(err?.reachedServer === false ? [] : ['email', 'password'])
                setIsSubmitting(false)
            }
        },
        [isSubmitting, loading, isSignUp, email, password, confirmPassword, firstName, lastName, signIn, signUp]
    )

    const toggleSignUp = useCallback(() => setIsSignUp((prev) => !prev), [])
    const togglePassword = useCallback(() => setShowPassword((prev) => !prev), [])
    const openRecovery = useCallback(() => setShowRecovery(true), [])
    const closeRecovery = useCallback(() => setShowRecovery(false), [])

    if (showRecovery) {
        return (
            <Suspense
                fallback={
                    <div className="flex min-h-[302px] w-full items-center justify-center rounded-card border border-white/10 bg-slate-950/60 backdrop-blur-xl">
                        <i className="fas fa-circle-notch fa-spin text-xl text-white/80" aria-hidden="true" />
                    </div>
                }
            >
                <PasswordRecoveryView onBackToLogin={closeRecovery} />
            </Suspense>
        )
    }

    return (
        <LoginPanel
            title={isSignUp ? 'Create account' : 'Sign in to Smyrna Tools'}
            description={
                isSignUp
                    ? 'Fill in your details to request access to Smyrna Tools.'
                    : 'Enter your credentials to continue.'
            }
            switchPrompt={isSignUp ? 'Already have an account?' : "Don't have an account?"}
            switchLabel={isSignUp ? 'Sign in' : 'Sign up'}
            onSwitch={toggleSignUp}
        >
            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
                {isSignUp && (
                    <div className="grid grid-cols-2 gap-4">
                        <div className="flex min-w-0 flex-col gap-2">
                            <label htmlFor="login-first-name" className={FIELD_LABEL_CLS}>
                                First name
                            </label>
                            <input
                                id="login-first-name"
                                type="text"
                                value={firstName}
                                onChange={(e) => setFirstName(e.target.value)}
                                {...fieldProps('firstName')}
                                autoComplete="given-name"
                                required
                            />
                        </div>
                        <div className="flex min-w-0 flex-col gap-2">
                            <label htmlFor="login-last-name" className={FIELD_LABEL_CLS}>
                                Last name
                            </label>
                            <input
                                id="login-last-name"
                                type="text"
                                value={lastName}
                                onChange={(e) => setLastName(e.target.value)}
                                {...fieldProps('lastName')}
                                autoComplete="family-name"
                                required
                            />
                        </div>
                    </div>
                )}
                <div className="flex flex-col gap-2">
                    <label htmlFor="login-email" className={FIELD_LABEL_CLS}>
                        Email address
                    </label>
                    <input
                        id="login-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        autoComplete="username"
                        {...fieldProps('email')}
                        required
                    />
                </div>
                <div className="flex flex-col gap-2">
                    <div className="flex items-baseline justify-between gap-2">
                        <label htmlFor="login-password" className={FIELD_LABEL_CLS}>
                            Password
                        </label>
                        {!isSignUp && (
                            <button type="button" onClick={openRecovery} className={`${PANEL_LINK_CLS} font-medium`}>
                                Forgot password?
                            </button>
                        )}
                    </div>
                    <div className="relative">
                        <input
                            id="login-password"
                            type={showPassword ? 'text' : 'password'}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            autoComplete={isSignUp ? 'new-password' : 'current-password'}
                            {...fieldProps('password', 'pr-10')}
                            required
                        />
                        <button
                            type="button"
                            onClick={togglePassword}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            aria-pressed={showPassword}
                            className={`absolute right-0 top-0 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-[4px] border-none bg-transparent text-sm text-white/60 transition-colors duration-150 ease-out hover:text-white active:text-white/80 motion-reduce:transition-none ${MEDIA_FOCUS_CLS}`}
                        >
                            <i className={`fas ${showPassword ? 'fa-eye-slash' : 'fa-eye'}`} aria-hidden="true" />
                        </button>
                    </div>
                    {isSignUp && <PasswordStrengthBar strength={passwordStrength} />}
                </div>
                {isSignUp && (
                    <div className="flex flex-col gap-2">
                        <label htmlFor="login-confirm-password" className={FIELD_LABEL_CLS}>
                            Confirm password
                        </label>
                        <div className="relative">
                            <input
                                id="login-confirm-password"
                                type={showPassword ? 'text' : 'password'}
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                autoComplete="new-password"
                                {...fieldProps('confirmPassword', 'pr-10')}
                                required
                            />
                            {confirmPassword && password === confirmPassword && (
                                <i
                                    className="fas fa-check absolute right-3 top-1/2 -translate-y-1/2 text-emerald-300"
                                    aria-hidden="true"
                                />
                            )}
                        </div>
                    </div>
                )}
                {sessionExpiredNotice && !errorMessage && !successMessage && (
                    <LoginAlert tone="notice">Your session expired. Please sign in again.</LoginAlert>
                )}
                {errorMessage && (
                    <LoginAlert tone="error" id={ERROR_ALERT_ID}>
                        {errorMessage}
                    </LoginAlert>
                )}
                {successMessage && <LoginAlert tone="success">{successMessage}</LoginAlert>}
                <LoginSubmitButton
                    busy={isSubmitting || loading}
                    busyLabel="Processing…"
                    icon={isSignUp ? 'fa-user-plus' : 'fa-arrow-right-to-bracket'}
                    label={isSignUp ? 'Create account' : 'Sign in'}
                />
            </form>
        </LoginPanel>
    )
}

export default LoginForm
