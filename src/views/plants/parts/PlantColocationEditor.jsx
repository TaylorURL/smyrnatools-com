import React, { useMemo, useState } from 'react'

import Badge from '../../../components/badges/Badge'
import { DIALOG_INPUT } from '../../../components/dialogs/Dialog'
import DialogListRow from '../../../components/dialogs/DialogListRow'
import DialogSearchField from '../../../components/dialogs/DialogSearchField'
import { PlantChip, PlantRowCode, PlantRowGrid, PlantRowsEmpty } from '../../../components/plants/PlantCodeList'

/** Cleans a typed alias code: trimmed, uppercased, letters, digits, dashes and underscores only
 *  (like "14008B"). Empty input is rejected. */
const normalizeCustomCode = (raw) => {
    const trimmed = String(raw ?? '').trim()
    if (!trimmed) return ''
    if (!/^[A-Za-z0-9_-]+$/.test(trimmed)) return ''
    return trimmed.toUpperCase().replace(/[A-Z]/g, (ch) => ch)
}

/** Picks the codes that share this plant's site: current ones as removable chips, other plants,
 *  and custom codes with no plant row. The caller holds `selectedCodes` and saves. */
export default function PlantColocationEditor({ candidates = [], disabled = false, onChange, selectedCodes = [] }) {
    const [filterText, setFilterText] = useState('')
    const [customCodeInput, setCustomCodeInput] = useState('')
    const [customCodeError, setCustomCodeError] = useState('')
    const selectedSet = useMemo(() => new Set(selectedCodes), [selectedCodes])
    const candidateByCode = useMemo(() => new Map(candidates.map((c) => [c.plantCode, c])), [candidates])

    // Real plants show their name; codes with no matching plant show as custom codes.
    const selectedRows = useMemo(
        () =>
            [...selectedCodes].sort().map((code) => {
                const candidate = candidateByCode.get(code)
                return {
                    isCustom: !candidate,
                    plantCode: code,
                    plantName: candidate?.plantName || ''
                }
            }),
        [selectedCodes, candidateByCode]
    )

    const addableCandidates = useMemo(() => {
        const trimmed = filterText.trim().toLowerCase()
        const base = candidates.filter((c) => !selectedSet.has(c.plantCode))
        if (!trimmed) return base
        return base.filter((c) => {
            const code = String(c.plantCode || '').toLowerCase()
            const name = String(c.plantName || '').toLowerCase()
            return code.includes(trimmed) || name.includes(trimmed)
        })
    }, [candidates, filterText, selectedSet])

    const add = (code) => {
        if (disabled || selectedSet.has(code)) return
        onChange?.([...selectedCodes, code])
    }

    const remove = (code) => {
        if (disabled) return
        onChange?.(selectedCodes.filter((c) => c !== code))
    }

    const handleAddCustom = () => {
        if (disabled) return
        const normalized = normalizeCustomCode(customCodeInput)
        if (!normalized) {
            setCustomCodeError('Enter a plant code (letters, digits, dashes, underscores).')
            return
        }
        if (selectedSet.has(normalized)) {
            setCustomCodeError(`${normalized} is already selected.`)
            return
        }
        setCustomCodeError('')
        setCustomCodeInput('')
        onChange?.([...selectedCodes, normalized])
    }

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-2">
                <div className="text-xs font-medium text-text-secondary">Currently Co-Located With</div>
                {selectedRows.length === 0 ? (
                    <p className="m-0 max-w-prose text-[13px] text-text-secondary">
                        This plant stands alone. Add a sibling or custom code below to mark it as the same physical
                        location as another plant.
                    </p>
                ) : (
                    <div className="flex flex-wrap gap-2">
                        {selectedRows.map((row) => (
                            <PlantChip
                                key={row.plantCode}
                                code={row.plantCode}
                                name={row.plantName}
                                disabled={disabled}
                                onRemove={() => remove(row.plantCode)}
                                removeLabel={`Remove ${row.plantCode} from co-location`}
                                title={
                                    row.isCustom
                                        ? `${row.plantCode} — custom code (no plant row, treated as same physical location)`
                                        : `${row.plantCode}${row.plantName ? ` — ${row.plantName}` : ''}`
                                }
                            >
                                {row.isCustom && <Badge>Custom</Badge>}
                            </PlantChip>
                        ))}
                    </div>
                )}
            </div>

            <div className="flex flex-col gap-2">
                <div className="text-xs font-medium text-text-secondary">Add a Sibling Plant</div>
                <DialogSearchField
                    type="search"
                    className="w-full sm:w-80"
                    clearLabel="Clear filter"
                    disabled={disabled}
                    label="Filter sibling plant candidates"
                    placeholder="Filter plants by code or name…"
                    value={filterText}
                    onChange={setFilterText}
                />
                {addableCandidates.length === 0 ? (
                    <PlantRowsEmpty>
                        {candidates.length === selectedRows.filter((r) => !r.isCustom).length
                            ? 'Every other plant is already selected.'
                            : 'No plants match the filter.'}
                    </PlantRowsEmpty>
                ) : (
                    <PlantRowGrid>
                        {addableCandidates.map((candidate) => (
                            <DialogListRow
                                key={candidate.plantCode}
                                disabled={disabled}
                                onClick={() => add(candidate.plantCode)}
                                leading={
                                    <>
                                        <i className="fas fa-plus text-[12px] text-text-tertiary" aria-hidden="true" />
                                        <PlantRowCode code={candidate.plantCode} />
                                    </>
                                }
                                title={candidate.plantName || 'Unnamed plant'}
                            />
                        ))}
                    </PlantRowGrid>
                )}
            </div>

            <div className="flex flex-col gap-2">
                <label htmlFor="custom-colocation-code" className="text-xs font-medium text-text-secondary">
                    Add a Custom Code
                </label>
                <p className="m-0 max-w-prose text-[13px] text-text-secondary">
                    For dispatch codes that share this site but aren&apos;t set up as their own plant in Tools (e.g.
                    Baytown&apos;s <span className="font-mono tabular-nums">404</span>, Conroe&apos;s{' '}
                    <span className="font-mono tabular-nums">409</span>).
                </p>
                <div className="flex gap-2">
                    <input
                        id="custom-colocation-code"
                        type="text"
                        className={`${DIALOG_INPUT} min-w-0 flex-1 font-mono tabular-nums sm:max-w-80`}
                        placeholder="e.g. 404"
                        value={customCodeInput}
                        onChange={(e) => {
                            setCustomCodeInput(e.target.value)
                            if (customCodeError) setCustomCodeError('')
                        }}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                                e.preventDefault()
                                handleAddCustom()
                            }
                        }}
                        disabled={disabled}
                    />
                    <button
                        type="button"
                        className="btn-secondary"
                        onClick={handleAddCustom}
                        disabled={disabled || !customCodeInput.trim()}
                    >
                        <i className="fas fa-plus text-[12px]" aria-hidden="true" />
                        Add Code
                    </button>
                </div>
                {customCodeError && (
                    <div role="alert" className="text-xs text-status-danger">
                        {customCodeError}
                    </div>
                )}
            </div>
        </div>
    )
}
