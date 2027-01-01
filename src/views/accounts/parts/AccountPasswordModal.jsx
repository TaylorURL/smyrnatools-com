import React, { useId } from 'react'

import Dialog, { DIALOG_INPUT, DialogField } from '../../../components/dialogs/Dialog'
import Notice from '../../../components/layout/Notice'

/** Collects the current, new and confirmed password and hands them to `onSubmit`. The parent
 *  validates them; this modal only shows the fields. */
export default function AccountPasswordModal({
    confirmPassword,
    currentPassword,
    loading,
    newPassword,
    onClose,
    onSubmit,
    passwordError,
    setConfirmPassword,
    setCurrentPassword,
    setNewPassword
}) {
    const formId = useId()
    const currentId = useId()
    const newId = useId()
    const confirmId = useId()

    const canSubmit =
        !loading && currentPassword && newPassword && newPassword === confirmPassword && newPassword.length >= 8
    return (
        <Dialog
            open
            onClose={onClose}
            size="sm"
            title="Change password"
            description="You'll be signed out and asked to sign in again with the new password."
            footer={
                <>
                    <button type="button" onClick={onClose} className="btn-secondary">
                        Cancel
                    </button>
                    <button type="submit" form={formId} disabled={!canSubmit} className="btn-primary">
                        {loading && <i className="fas fa-spinner fa-spin text-[12px]" aria-hidden="true" />}
                        {loading ? 'Updating…' : 'Update password'}
                    </button>
                </>
            }
        >
            <form id={formId} onSubmit={onSubmit} className="flex flex-col gap-4">
                {passwordError && (
                    <Notice tone="danger" role="alert" aria-live="assertive">
                        {passwordError}
                    </Notice>
                )}
                <DialogField label="Current password" htmlFor={currentId}>
                    <input
                        id={currentId}
                        type="password"
                        autoComplete="current-password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        required
                        data-autofocus
                        className={DIALOG_INPUT}
                    />
                </DialogField>
                <DialogField label="New password" htmlFor={newId} hint="At least 8 characters.">
                    <input
                        id={newId}
                        type="password"
                        autoComplete="new-password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        required
                        className={DIALOG_INPUT}
                    />
                </DialogField>
                <DialogField label="Confirm new password" htmlFor={confirmId}>
                    <input
                        id={confirmId}
                        type="password"
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                        className={DIALOG_INPUT}
                    />
                </DialogField>
            </form>
        </Dialog>
    )
}
