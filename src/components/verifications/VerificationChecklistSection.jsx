import React from 'react'

import DateUtility from '../../utils/dates/DateUtility'
import Notice from '../layout/Notice'
import { RequiredHint } from './RequiredHint'
import { Section } from './Section'
import { SimpleField } from './SimpleField'
import { StatusMarker } from './StatusMarker'

function checklistStatus({ requiredFieldsOk, serviceOverdue }) {
    if (!requiredFieldsOk) return <StatusMarker tone="attention" />
    if (serviceOverdue) return <StatusMarker tone="warn" />
    return <StatusMarker tone="done" />
}

function buildSubtitle({ missingLabels, requiredFieldsOk, serviceOverdue }) {
    if (!requiredFieldsOk && missingLabels.length > 0) {
        return `Needs ${missingLabels.join(', ')}`
    }
    if (serviceOverdue) return 'Service is overdue'
    return 'All required details are present'
}

function dateInputValue(value) {
    if (!value) return ''
    if (value instanceof Date) return value.toISOString().split('T')[0]
    return String(value).split('T')[0]
}

/** Hours are valid only as a number 0 or more. The trimmed text is returned too, so an empty
 *  field can be told apart from a bad one. */
export function parseHoursValue(value) {
    if (value === null || value === undefined) return { raw: '', valid: false }
    const raw = String(value).trim()
    if (!raw) return { raw, valid: false }
    const num = Number(raw)
    return { raw, valid: Number.isFinite(num) && num >= 0 }
}

const DATE_FIELD_CLASS = '[color-scheme:light] dark:[color-scheme:dark]'

/** The details an asset needs before it can be verified. It shows only the fields this type needs,
 *  and the date fields only when missing or out of date. */
export default function VerificationChecklistSection({
    expanded,
    hours,
    hoursOk,
    lastChipDate,
    lastServiceDate,
    make,
    makeOk,
    model,
    modelOk,
    needsHours,
    needsMake,
    needsModel,
    needsVin,
    needsYear,
    onToggle,
    requiredFieldsOk,
    serviceOverdue,
    setHours,
    setLastChipDate,
    setLastServiceDate,
    setMake,
    setModel,
    setVin,
    setYear,
    vin,
    vinInfo,
    vinOk,
    year,
    yearOk
}) {
    const missingLabels = [
        needsVin && !vinOk && 'VIN',
        needsMake && !makeOk && 'Make',
        needsModel && !modelOk && 'Model',
        needsYear && !yearOk && 'Year',
        needsHours && !hoursOk && 'Hours'
    ].filter(Boolean)
    const hoursInvalid = !hoursOk && Boolean(String(hours ?? '').trim())

    return (
        <Section
            title="Asset Details"
            subtitle={buildSubtitle({ missingLabels, requiredFieldsOk, serviceOverdue })}
            status={checklistStatus({ requiredFieldsOk, serviceOverdue })}
            expanded={expanded}
            onToggle={onToggle}
        >
            <div className="flex flex-col gap-4">
                {needsVin && (
                    <SimpleField
                        label="VIN"
                        required={!vinOk}
                        invalid={Boolean(vin) && !vinOk}
                        placeholder="17 characters (no I, O, Q)"
                        value={vin}
                        onChange={(e) => setVin(e.target.value.toUpperCase().replace(/[IOQ]/g, ''))}
                        className="font-mono tabular-nums"
                        hint="17 characters. Letters I, O, and Q are not used."
                    >
                        {vin &&
                            !vinOk &&
                            vinInfo.reasons.map((reason) => <RequiredHint key={reason}>{reason}</RequiredHint>)}
                    </SimpleField>
                )}
                {needsMake && (
                    <SimpleField
                        label="Make"
                        required={!makeOk}
                        value={make}
                        onChange={(e) => setMake(e.target.value)}
                        placeholder="Make"
                    />
                )}
                {needsModel && (
                    <SimpleField
                        label="Model"
                        required={!modelOk}
                        value={model}
                        onChange={(e) => setModel(e.target.value)}
                        placeholder="Model"
                    />
                )}
                {needsYear && (
                    <SimpleField
                        label="Year"
                        required={!yearOk}
                        value={year}
                        onChange={(e) => setYear(e.target.value)}
                        placeholder="Year"
                    />
                )}
                {needsHours && (
                    <SimpleField
                        label="Engine Hours"
                        required={!hoursOk}
                        invalid={hoursInvalid}
                        type="number"
                        inputMode="numeric"
                        min="0"
                        step="1"
                        placeholder="Current reading"
                        value={hours ?? ''}
                        onChange={(e) => setHours(e.target.value)}
                        className="font-mono tabular-nums"
                        hint="Read the meter on the asset and confirm the current hours."
                    >
                        {hoursInvalid && <RequiredHint>Enter a valid number (0 or greater).</RequiredHint>}
                    </SimpleField>
                )}
                {(!lastServiceDate || serviceOverdue) && (
                    <SimpleField
                        label="Last Service Date"
                        type="date"
                        value={dateInputValue(lastServiceDate)}
                        onChange={(e) =>
                            setLastServiceDate(e.target.value ? DateUtility.parseLocalDate(e.target.value) : null)
                        }
                        className={DATE_FIELD_CLASS}
                        hint="Service is overdue after six months. Verify by checking hours of service on the asset."
                    >
                        {lastServiceDate && serviceOverdue && (
                            <Notice icon="fa-clock">Service is overdue. Schedule service for this asset.</Notice>
                        )}
                    </SimpleField>
                )}
                {typeof lastChipDate !== 'undefined' && !lastChipDate && (
                    <SimpleField
                        label="Last Chip Date"
                        type="date"
                        value={dateInputValue(lastChipDate)}
                        onChange={(e) =>
                            setLastChipDate(e.target.value ? DateUtility.parseLocalDate(e.target.value) : null)
                        }
                        className={DATE_FIELD_CLASS}
                    />
                )}
            </div>
        </Section>
    )
}
