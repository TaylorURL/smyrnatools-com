import React from 'react'

import DetailViewSection from '../../../components/sections/DetailViewSection'
import { PASSWORD_REQUIREMENT } from '../../../utils/validations/ValidationUtility'

const PASSWORD_ERROR_ID = 'manager-password-error'

/** Sets a manager's new password, with the rule shown beside the field. ManagerDetailView decides
 *  whether to show it. */
export default function ManagerSecuritySection({
    showPasswordField,
    onShowPasswordField,
    password,
    onPasswordChange,
    onCancelPasswordChange,
    passwordError
}) {
    return (
        <DetailViewSection.Section id="security" title="Security" icon="fas fa-shield-alt" keepHalfWidth>
            <DetailViewSection.Card title="Password Management" icon="fas fa-key">
                {!showPasswordField ? (
                    <div className="flex flex-col gap-2">
                        <span className="text-xs font-medium text-text-secondary">Password</span>
                        <div className="flex items-center gap-3">
                            <span className="text-sm text-text-secondary">••••••••</span>
                            <button type="button" className="btn-secondary" onClick={onShowPasswordField}>
                                <i className="fas fa-key" aria-hidden="true"></i> Change Password
                            </button>
                        </div>
                        <p className="m-0 text-[13px] text-text-secondary">
                            Click &quot;Change Password&quot; to set a new password for this manager.
                        </p>
                    </div>
                ) : (
                    <div className="form-group">
                        <label htmlFor="manager-new-password">New Password</label>
                        <input
                            id="manager-new-password"
                            type="password"
                            value={password}
                            onChange={(e) => onPasswordChange(e.target.value)}
                            placeholder="Enter new password"
                            className="form-control"
                            autoFocus
                            {...(passwordError ? { 'aria-describedby': PASSWORD_ERROR_ID, 'aria-invalid': true } : {})}
                        />
                        {passwordError && (
                            <p id={PASSWORD_ERROR_ID} role="alert" className="text-status-danger text-[13px] mt-2 mb-0">
                                {passwordError}
                            </p>
                        )}
                        <p className="text-text-secondary text-[13px] mt-2 mb-3">{PASSWORD_REQUIREMENT}</p>
                        <button type="button" className="btn-secondary" onClick={onCancelPasswordChange}>
                            <i className="fas fa-times" aria-hidden="true"></i> Cancel
                        </button>
                    </div>
                )}
            </DetailViewSection.Card>
        </DetailViewSection.Section>
    )
}
