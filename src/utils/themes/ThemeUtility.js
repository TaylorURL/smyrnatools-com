import { DEFAULT_THEME_MODE } from '../../constants/themes/ThemeConstants'

/** The two themes the app ships: light and dark. */
const THEME_MODES = new Set(['light', 'dark'])

export const isDarkLikeTheme = (mode) => mode === 'dark'

/** Maps a saved theme to one that still exists: the old gray theme becomes dark, and anything
 *  unknown becomes the default. */
export const normalizeThemeMode = (mode) => {
    if (THEME_MODES.has(mode)) return mode
    if (mode === 'grayed') return 'dark'
    return DEFAULT_THEME_MODE
}

/** Below this contrast for white, `--on-accent-dark` reads better on the same colour; at it, the two
 *  are equal. Work it out again if that colour changes. */
const WHITE_DARK_CROSSOVER = 4.58

/** WCAG contrast of white text on a 6-digit hex colour. */
const getWhiteContrast = (hex) => {
    const [r, g, b] = [1, 3, 5].map((start) => {
        const channel = parseInt(hex.slice(start, start + 2), 16) / 255
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
    })
    return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05)
}

/** True when text on this colour reads better in `--on-accent-dark` than in white. */
export const needsDarkText = (hex) => getWhiteContrast(hex) < WHITE_DARK_CROSSOVER
