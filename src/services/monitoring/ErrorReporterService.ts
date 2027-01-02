import * as Sentry from '@sentry/react'

/** Thin facade over Sentry — call `ErrorReporterService.reportError(error, metadata)` from feature code. */
const ErrorReporterService = {
    reportError(error: unknown, metadata?: Record<string, unknown>) {
        Sentry.captureException(error, { extra: metadata })
    }
}

export default ErrorReporterService
