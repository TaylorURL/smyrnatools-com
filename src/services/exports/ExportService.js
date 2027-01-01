import {
    applySubtleBackground,
    createWorkbook,
    downloadWorkbook,
    getDefaultColumnWidths,
    loadLogo,
    setDefaultPageSetup
} from '../../utils/exports/ExportUtility'

/** Creates a workbook with the shared export defaults and loads the company logo unless `skipLogo` is set.
 *  Resolves to `{ wb, ExcelLib, logoBase64 }`, with a null logo when it could not be loaded. */
export async function initExport(options = {}) {
    const { wb, ExcelLib } = await createWorkbook()
    if (options.subject) {
        wb.properties.subject = options.subject
    }
    const logoBase64 = options.skipLogo ? null : await loadLogo(options.logoPath)
    return { ExcelLib, logoBase64, wb }
}
/** Adds a worksheet with gridlines hidden and the default column widths. `options` takes `columns` and
 *  `defaultRowHeight`. */
export function createSheet(wb, sheetName, options = {}) {
    const ws = wb.addWorksheet(sheetName, {
        properties: { defaultRowHeight: options.defaultRowHeight || 18 },
        views: [{ showGridLines: false }]
    })
    ws.columns = options.columns || getDefaultColumnWidths()
    return ws
}
/** Applies page setup and optional subtle background fill to a completed worksheet. */
export function finalizeSheet(ws, options = {}) {
    setDefaultPageSetup(ws)
    if (options.applyBackground !== false) {
        applySubtleBackground(ws, options.maxRow, options.maxCol)
    }
}
/** Downloads the completed workbook as an .xlsx file. */
export async function exportWorkbook(wb, filename) {
    return downloadWorkbook(wb, filename)
}
