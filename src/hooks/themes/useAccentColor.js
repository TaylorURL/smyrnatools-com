import { useEffect } from 'react'

import { DEFAULT_ACCENT_COLOR } from '../../constants/themes/ThemeConstants'
import { usePreferences } from '../../hooks/preferences/usePreferences'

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

/** Applies the user's accent color as a CSS custom property on the document root, and turns the
 *  text drawn on it dark when that reads better than white. */
export function useAccentColor() {
    const { preferences } = usePreferences()
    const accentColor = preferences.accentColor || DEFAULT_ACCENT_COLOR
    useEffect(() => {
        const { style } = document.documentElement
        style.setProperty('--accent', accentColor)
        if (needsDarkText(accentColor)) {
            style.setProperty('--on-accent', 'var(--on-accent-dark)')
        } else {
            style.removeProperty('--on-accent')
        }
    }, [accentColor])
    return accentColor
}
