import React, { useId } from 'react'

import Badge from '../../../components/badges/Badge'
import { DIALOG_INPUT, DialogField } from '../../../components/dialogs/Dialog'
import UserAvatar from '../../../components/users/UserAvatar'
import { DETAIL_SELECT_CLS } from '../../../constants/sections/DetailFormConstants'
import AccountCard from './AccountCard'
import { AccountDetailRow } from './AccountDetailRow'

/** Profile tab body — identity card (name + email + role + form to update
 *  first/last name) and scope card (region picker + plant codes). */
export default function AccountProfileTab({
    accentColor,
    additionalPlants,
    email,
    firstName,
    getInitials,
    lastName,
    loading,
    onChangeRegion,
    onSubmit,
    permittedRegions,
    plantCode,
    preferences,
    regionsLoaded,
    setFirstName,
    setLastName,
    userRole
}) {
    const fieldId = useId()
    const nameFields = [
        { label: 'First name', placeholder: 'Enter first name', setValue: setFirstName, value: firstName },
        { label: 'Last name', placeholder: 'Enter last name', setValue: setLastName, value: lastName }
    ]
    return (
        <>
            <section id="identity" className="scroll-mt-4 rounded-card border border-border-light bg-bg-primary">
                <div className="flex items-center gap-4 border-b border-border-light p-4">
                    <UserAvatar accentColor={accentColor} initials={getInitials?.()} size="xl" />
                    <div className="min-w-0 flex-1">
                        <h2 className="m-0 truncate font-heading text-[15px] font-semibold text-text-primary">
                            {firstName || lastName ? `${firstName || ''} ${lastName || ''}`.trim() : 'My Account'}
                        </h2>
                        <div className="truncate text-[13px] text-text-secondary max-md:whitespace-normal max-md:[overflow-wrap:anywhere]">
                            {email || 'No email'}
                        </div>
                        {userRole && (
                            <Badge size="md" className="mt-2">
                                {userRole}
                            </Badge>
                        )}
                    </div>
                </div>
                <form onSubmit={onSubmit} className="flex flex-col items-start gap-4 p-4">
                    <div className="grid w-full gap-4 md:grid-cols-2">
                        {nameFields.map(({ label, placeholder, setValue, value }, index) => (
                            <DialogField key={label} label={label} htmlFor={`${fieldId}-${index}`}>
                                <input
                                    id={`${fieldId}-${index}`}
                                    type="text"
                                    value={value}
                                    onChange={(e) => setValue(e.target.value)}
                                    placeholder={placeholder}
                                    required
                                    className={DIALOG_INPUT}
                                />
                            </DialogField>
                        ))}
                    </div>
                    <button type="submit" disabled={loading} className="btn-primary">
                        <i className="fas fa-save text-[12px]" aria-hidden="true" />
                        Save changes
                    </button>
                </form>
            </section>

            <AccountCard id="scope" title="Scope" description="Region and plant assignments">
                <AccountDetailRow label="Email">{email || 'Not set'}</AccountDetailRow>
                {userRole && <AccountDetailRow label="Role">{userRole}</AccountDetailRow>}
                <AccountDetailRow label="Region">
                    <select
                        aria-label="Region"
                        value={preferences.selectedRegion?.code || ''}
                        onChange={onChangeRegion}
                        disabled={!regionsLoaded}
                        className={DETAIL_SELECT_CLS}
                    >
                        {permittedRegions.map((r) => (
                            <option key={r.regionCode || r.region_code} value={r.regionCode || r.region_code}>
                                {r.regionName || r.region_name || ''}
                            </option>
                        ))}
                    </select>
                </AccountDetailRow>
                {plantCode && (
                    <AccountDetailRow label="Plant code" mono>
                        {plantCode}
                    </AccountDetailRow>
                )}
                {additionalPlants.length > 0 && (
                    <AccountDetailRow label="Additional plants" mono>
                        {additionalPlants.join(', ')}
                    </AccountDetailRow>
                )}
            </AccountCard>
        </>
    )
}
