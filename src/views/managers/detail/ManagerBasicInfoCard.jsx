import React from 'react'

import DetailViewSection from '../../../components/sections/DetailViewSection'

/**
 * "Basic Information" card for the manager detail view — first name, last
 * name, and email. Pure presentational, state lives in the parent.
 */
export default function ManagerBasicInfoCard({
    firstName,
    onFirstNameChange,
    lastName,
    onLastNameChange,
    email,
    onEmailChange,
    isReadOnly,
    canEditManager
}) {
    const readOnly = isReadOnly || !canEditManager
    return (
        <DetailViewSection.Card title="Basic Information" icon="fas fa-id-card">
            <div className="form-group">
                <label htmlFor="manager-first-name">First Name</label>
                <input
                    id="manager-first-name"
                    type="text"
                    value={firstName}
                    onChange={(e) => onFirstNameChange(e.target.value)}
                    className="form-control"
                    readOnly={readOnly}
                />
            </div>
            <div className="form-group">
                <label htmlFor="manager-last-name">Last Name</label>
                <input
                    id="manager-last-name"
                    type="text"
                    value={lastName}
                    onChange={(e) => onLastNameChange(e.target.value)}
                    className="form-control"
                    readOnly={readOnly}
                />
            </div>
            <div className="form-group">
                <label htmlFor="manager-email">Email</label>
                <input
                    id="manager-email"
                    type="email"
                    value={email}
                    onChange={(e) => onEmailChange(e.target.value)}
                    className="form-control"
                    readOnly={readOnly}
                />
            </div>
        </DetailViewSection.Card>
    )
}
