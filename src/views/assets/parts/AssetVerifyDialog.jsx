import React from 'react'

import VerificationRequirementsModal from '../../../components/verifications/VerificationRequirementsModal'

/** The verify dialog for the asset chosen in `useAssetVerification`. */
export default function AssetVerifyDialog({ config, onClose, onSaveAndVerify, service, verification }) {
    const settings = config.verification
    const item = verification.verifyItem
    if (!verification.showVerifyModal || !item || !settings) return null
    return (
        <VerificationRequirementsModal
            assignedOperator={item.assignedOperator}
            hours={settings.hasHours ? verification.verifyHours : undefined}
            isServiceOverdue={settings.isServiceOverdueFn}
            itemId={item.id}
            itemType={settings.itemType}
            lastChipDate={settings.hasLastChipDate ? verification.verifyLastChipDate : undefined}
            lastServiceDate={verification.verifyLastServiceDate}
            make={verification.verifyMake}
            missingFields={settings.getMissingFields(item)}
            model={verification.verifyModel}
            onClose={onClose}
            onSaveAndVerify={onSaveAndVerify}
            open
            service={service}
            setHours={settings.hasHours ? verification.setVerifyHours : undefined}
            setLastChipDate={settings.hasLastChipDate ? verification.setVerifyLastChipDate : undefined}
            setLastServiceDate={verification.setVerifyLastServiceDate}
            setMake={verification.setVerifyMake}
            setModel={verification.setVerifyModel}
            setVin={verification.setVerifyVin}
            setYear={verification.setVerifyYear}
            status={item.status}
            vin={verification.verifyVin}
            year={verification.verifyYear}
        />
    )
}
