/**
 * Shared constants for the Excel export pipeline — color palette, font name,
 * and workbook metadata.
 */

export const FONT_CALIBRI = 'Calibri'
export const WORKBOOK_CREATOR = 'Smyrna Ready Mix'
export const SITE_URL = 'https://smyrnatools.com'

/** ARGB hex, the format ExcelJS expects — the leading FF byte is full opacity. */
export const COLORS = {
    accent: 'FF4B7BA8',
    brand: 'FF2C4A6B',
    danger: 'FFB93A3A',
    slate100: 'FFD0D4D8',
    slate300: 'FFB5BBC2',
    slate500: 'FF8B949E',
    slate700: 'FF5A6672',
    snow: 'FFE0E3E6',
    subtleGray: 'FFE8EAED',
    success: 'FF2D7A5F',
    warning: 'FFCA8A2B',
    white: 'FFFFFFFF'
}
