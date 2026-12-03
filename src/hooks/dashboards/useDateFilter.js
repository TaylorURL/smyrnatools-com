import { useCallback, useState } from 'react'

/**
 * Owns the date range for the status history chart.
 *
 * The range is held as two `YYYY-MM-DD` strings. Quick-select presets resolve
 * to a concrete range rather than a symbolic one, so the chart never has to
 * interpret a preset name. The `all` preset needs `oldestHistoryDate`, which
 * only the history fetch can supply; before it arrives, `all` collapses to
 * today.
 */
export function useDateFilter() {
    const [historyStartDate, setHistoryStartDate] = useState('')
    const [historyEndDate, setHistoryEndDate] = useState('')
    const [oldestHistoryDate, setOldestHistoryDate] = useState('')
    const handleQuickDateFilter = useCallback(
        (filter) => {
            const today = new Date()
            const todayStr = today.toISOString().split('T')[0]
            const filters = {
                all: () => {
                    setHistoryStartDate(oldestHistoryDate || todayStr)
                    setHistoryEndDate(todayStr)
                },
                'last-month': () => {
                    const start = new Date(today)
                    start.setMonth(today.getMonth() - 1)
                    setHistoryStartDate(start.toISOString().split('T')[0])
                    setHistoryEndDate(todayStr)
                },
                'last-quarter': () => {
                    const currentMonth = today.getMonth()
                    const lastQuarterStartMonth = Math.floor(currentMonth / 3) * 3 - 3
                    let year = today.getFullYear()
                    let month = lastQuarterStartMonth
                    if (month < 0) {
                        month = 9
                        year -= 1
                    }
                    const start = new Date(year, month, 1)
                    const end = new Date(year, month + 3, 0)
                    setHistoryStartDate(start.toISOString().split('T')[0])
                    setHistoryEndDate(end.toISOString().split('T')[0])
                },
                'last-week': () => {
                    const start = new Date(today)
                    start.setDate(today.getDate() - 7)
                    setHistoryStartDate(start.toISOString().split('T')[0])
                    setHistoryEndDate(todayStr)
                },
                'last-year': () => {
                    const start = new Date(today.getFullYear() - 1, 0, 1)
                    const end = new Date(today.getFullYear() - 1, 11, 31)
                    setHistoryStartDate(start.toISOString().split('T')[0])
                    setHistoryEndDate(end.toISOString().split('T')[0])
                },
                'this-month': () => {
                    const start = new Date(today.getFullYear(), today.getMonth(), 1)
                    setHistoryStartDate(start.toISOString().split('T')[0])
                    setHistoryEndDate(todayStr)
                },
                'this-quarter': () => {
                    const currentMonth = today.getMonth()
                    const quarterStartMonth = Math.floor(currentMonth / 3) * 3
                    const start = new Date(today.getFullYear(), quarterStartMonth, 1)
                    setHistoryStartDate(start.toISOString().split('T')[0])
                    setHistoryEndDate(todayStr)
                },
                'this-week': () => {
                    const start = new Date(today)
                    start.setDate(today.getDate() - today.getDay())
                    setHistoryStartDate(start.toISOString().split('T')[0])
                    setHistoryEndDate(todayStr)
                },
                'this-year': () => {
                    const start = new Date(today.getFullYear(), 0, 1)
                    setHistoryStartDate(start.toISOString().split('T')[0])
                    setHistoryEndDate(todayStr)
                }
            }
            filters[filter]?.()
        },
        [oldestHistoryDate]
    )
    return {
        handleQuickDateFilter,
        historyEndDate,
        historyStartDate,
        oldestHistoryDate,
        setHistoryEndDate,
        setHistoryStartDate,
        setOldestHistoryDate
    }
}
