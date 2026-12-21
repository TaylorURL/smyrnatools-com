import React, { useState } from 'react'

import { exportDispatchReport } from '../../services/exports/DispatchReportExportService'
import { dispatchDay, shiftDay } from '../../utils/dispatch/DispatchReportUtility'
import Dialog, { DIALOG_INPUT, DialogField } from '../dialogs/Dialog'

const RANGES = [
    { days: 1, label: 'Today' },
    { days: 7, label: '7 Days' },
    { days: 30, label: '30 Days' }
]

/** Picks the days a Dispatch report covers and downloads it as a spreadsheet. */
export default function DispatchReportDialog({ limit, onClose, plants }) {
    const today = dispatchDay(Date.now())
    const [from, setFrom] = useState(today)
    const [to, setTo] = useState(today)
    const [isExporting, setIsExporting] = useState(false)
    const [error, setError] = useState('')
    const isValid = !!from && !!to && from <= to && plants.length > 0

    const download = async () => {
        setIsExporting(true)
        setError('')
        try {
            await exportDispatchReport({ from, limit, plants, to })
            onClose()
        } catch {
            setError('The report could not be exported. Try again.')
            setIsExporting(false)
        }
    }

    return (
        <Dialog
            title="Export Report"
            description="Orders, yardage, yard stays and job site stays for your plants, as a spreadsheet."
            onClose={onClose}
            footer={
                <>
                    <button type="button" onClick={onClose} className="btn-secondary">
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={download}
                        disabled={!isValid || isExporting}
                        className="btn-primary disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {isExporting ? 'Exporting' : 'Export'}
                    </button>
                </>
            }
        >
            <div className="flex flex-col gap-4">
                <div className="inline-flex self-start overflow-hidden rounded-[4px] border border-border-medium divide-x divide-border-medium">
                    {RANGES.map(({ days, label }) => {
                        const start = shiftDay(today, 1 - days)
                        const isActive = from === start && to === today
                        return (
                            <button
                                key={label}
                                type="button"
                                aria-pressed={isActive}
                                onClick={() => {
                                    setFrom(start)
                                    setTo(today)
                                }}
                                className={`h-9 cursor-pointer border-0 px-3 text-[13px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent ${
                                    isActive
                                        ? 'bg-bg-tertiary font-medium text-text-primary'
                                        : 'bg-bg-primary text-text-secondary hover:bg-bg-hover'
                                }`}
                            >
                                {label}
                            </button>
                        )
                    })}
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <DialogField label="From" htmlFor="dispatch-report-from">
                        <input
                            id="dispatch-report-from"
                            type="date"
                            value={from}
                            max={to || today}
                            onChange={(event) => setFrom(event.target.value)}
                            className={`${DIALOG_INPUT} [color-scheme:light] dark:[color-scheme:dark]`}
                        />
                    </DialogField>
                    <DialogField label="To" htmlFor="dispatch-report-to">
                        <input
                            id="dispatch-report-to"
                            type="date"
                            value={to}
                            min={from}
                            max={today}
                            onChange={(event) => setTo(event.target.value)}
                            className={`${DIALOG_INPUT} [color-scheme:light] dark:[color-scheme:dark]`}
                        />
                    </DialogField>
                </div>
                {error && (
                    <p role="alert" className="m-0 text-[13px] text-status-danger">
                        {error}
                    </p>
                )}
            </div>
        </Dialog>
    )
}
