import { useState } from 'react'

import APIService from '../../services/network/APIService'
import LoginPanel, {
    FIELD_CLS,
    FIELD_INVALID_CLS,
    FIELD_LABEL_CLS,
    LoginAlert,
    LoginSubmitButton
} from './parts/LoginPanel'

const RECOVERY_ERROR_ID = 'recovery-error'

/** The password reset form. The server emails a new password if the account exists; the success
 *  message is vague so it doesn't reveal whether an account exists. */
function PasswordRecoveryView({ onBackToLogin }) {
    const [email, setEmail] = useState('')
    const [submitting, setSubmitting] = useState(false)
    const [message, setMessage] = useState('')
    const [error, setError] = useState('')
    async function handleSubmit(e) {
        e.preventDefault()
        if (submitting) return
        setMessage('')
        setError('')
        if (!email) {
            setError('Enter your email.')
            return
        }
        setSubmitting(true)
        try {
            const { res } = await APIService.post('/auth-service/reset-password', { email })
            if (res.ok) {
                setMessage('If an account exists for this email, a new password has been sent.')
            } else {
                setError('An error occurred. Please try again.')
            }
        } catch (err) {
            setError('An error occurred. Please try again.')
        } finally {
            setSubmitting(false)
        }
    }
    return (
        <LoginPanel
            title="Reset your password"
            description="Enter your work email and a new password will be sent to it."
            switchPrompt="Remembered it?"
            switchLabel="Back to sign in"
            onSwitch={onBackToLogin}
        >
            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                    <label htmlFor="recovery-email" className={FIELD_LABEL_CLS}>
                        Email address
                    </label>
                    <input
                        id="recovery-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        autoComplete="email"
                        autoFocus
                        aria-invalid={error ? true : undefined}
                        aria-describedby={error ? RECOVERY_ERROR_ID : undefined}
                        className={`${FIELD_CLS} ${error ? FIELD_INVALID_CLS : ''}`}
                        required
                    />
                </div>
                {error && (
                    <LoginAlert tone="error" id={RECOVERY_ERROR_ID}>
                        {error}
                    </LoginAlert>
                )}
                {message && <LoginAlert tone="success">{message}</LoginAlert>}
                <LoginSubmitButton
                    busy={submitting}
                    busyLabel="Sending…"
                    icon="fa-paper-plane"
                    label="Send new password"
                />
            </form>
        </LoginPanel>
    )
}
export default PasswordRecoveryView
