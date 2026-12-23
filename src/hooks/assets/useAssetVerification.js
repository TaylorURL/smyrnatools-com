import { useCallback, useState } from 'react'

/** The verify dialog's state and save. Saving writes any corrected fields, then marks the asset
 *  verified. Retired assets can't be verified. */
export default function useAssetVerification({ config, items, setItems, allItems: _allItems, setAllItems }) {
    const [showVerifyModal, setShowVerifyModal] = useState(false)
    const [verifyItem, setVerifyItem] = useState(null)
    const [verifyVin, setVerifyVin] = useState('')
    const [verifyMake, setVerifyMake] = useState('')
    const [verifyModel, setVerifyModel] = useState('')
    const [verifyYear, setVerifyYear] = useState('')
    const [verifyHours, setVerifyHours] = useState('')
    const [verifyLastServiceDate, setVerifyLastServiceDate] = useState(null)
    const [verifyLastChipDate, setVerifyLastChipDate] = useState(null)

    const handleVerify = useCallback(
        (itemId) => {
            if (!config.verification) return
            const item = items.find((m) => m.id === itemId)
            if (!item || item.status === 'Retired') return

            setVerifyItem(item)
            const fieldValues = config.verification.getFieldValues(item)
            setVerifyVin(fieldValues.vin)
            setVerifyMake(fieldValues.make)
            setVerifyModel(fieldValues.model)
            setVerifyYear(fieldValues.year)
            setVerifyHours(fieldValues.hours ?? '')
            setVerifyLastServiceDate(fieldValues.lastServiceDate)
            setVerifyLastChipDate(fieldValues.lastChipDate ?? null)
            setShowVerifyModal(true)
        },
        [items, config.verification]
    )

    // Write only fields that changed, so an unchanged confirm adds nothing to the history.
    const handleSaveAndVerify = useCallback(async () => {
        if (!verifyItem || !config.verification) return
        try {
            const updates = {}
            const fieldValues = config.verification.getFieldValues(verifyItem)

            if (verifyVin?.trim() && verifyVin !== fieldValues.vin) updates.vin = verifyVin
            if (verifyMake?.trim() && verifyMake !== fieldValues.make) updates.make = verifyMake
            if (verifyModel?.trim() && verifyModel !== fieldValues.model) updates.model = verifyModel
            if (verifyYear && String(verifyYear).trim() && verifyYear !== fieldValues.year) updates.year = verifyYear
            if (config.verification.hasHours) {
                const trimmedHours = String(verifyHours ?? '').trim()
                if (trimmedHours && trimmedHours !== String(fieldValues.hours ?? '')) {
                    const parsed = Number(trimmedHours)
                    if (Number.isFinite(parsed) && parsed >= 0) updates.hours = parsed
                }
            }
            if (verifyLastServiceDate && verifyLastServiceDate !== fieldValues.lastServiceDate) {
                updates.lastServiceDate = verifyLastServiceDate
            }
            if (
                config.verification.hasLastChipDate &&
                verifyLastChipDate &&
                verifyLastChipDate !== fieldValues.lastChipDate
            ) {
                updates.lastChipDate = verifyLastChipDate
            }

            if (Object.keys(updates).length > 0) {
                await config.verification.updateFn(verifyItem.id, updates)
            }

            const verified = await config.verification.verifyFn(verifyItem.id)
            // The verified record comes back without the counts the list adds.
            const updateList = (prev) =>
                prev.map((m) =>
                    m.id === verifyItem.id
                        ? Object.assign(verified, {
                              commentsCount: m.commentsCount,
                              openIssuesCount: m.openIssuesCount
                          })
                        : m
                )
            setItems(updateList)
            if (config.hasVinSearch) setAllItems(updateList)
            setShowVerifyModal(false)
            setVerifyItem(null)
        } catch (error) {
            console.error(`Failed to verify ${config.singularLabel}:`, error)
            // Rethrow so the dialog shows the real reason.
            if (error instanceof Error) throw error
            throw new Error(String(error) || `Failed to verify ${config.singularLabel}. Please try again.`)
        }
    }, [
        verifyItem,
        verifyVin,
        verifyMake,
        verifyModel,
        verifyYear,
        verifyHours,
        verifyLastServiceDate,
        verifyLastChipDate,
        config,
        setAllItems,
        setItems
    ])

    return {
        handleSaveAndVerify,
        handleVerify,
        setShowVerifyModal,
        setVerifyHours,
        setVerifyItem,
        setVerifyLastChipDate,
        setVerifyLastServiceDate,
        setVerifyMake,
        setVerifyModel,
        setVerifyVin,
        setVerifyYear,
        showVerifyModal,
        verifyHours,
        verifyItem,
        verifyLastChipDate,
        verifyLastServiceDate,
        verifyMake,
        verifyModel,
        verifyVin,
        verifyYear
    }
}
