// @ts-ignore
import { envOrDefault } from './AuthUtility.ts'

/** Builds the themed color config for transactional emails. */
export function buildThemeConfig(): Record<string, string> {
    return {
        white: envOrDefault('THEME_COLOR_WHITE', ''),
        bgDark: envOrDefault('THEME_COLOR_BG_DARK', ''),
        bgLight: envOrDefault('THEME_COLOR_BG_LIGHT', ''),
        text: envOrDefault('THEME_COLOR_TEXT', ''),
        textMuted: envOrDefault('THEME_COLOR_TEXT_MUTED', ''),
        brand: envOrDefault('THEME_COLOR_PRIMARY', ''),
        border: envOrDefault('THEME_COLOR_BORDER', ''),
        onBrand: envOrDefault('THEME_COLOR_ON_PRIMARY', '')
    }
}
