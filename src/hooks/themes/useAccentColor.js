import { useEffect } from 'react'

import { DEFAULT_ACCENT_COLOR } from '../../constants/themes/ThemeConstants'
import { usePreferences } from '../../hooks/preferences/usePreferences'
import { needsDarkText } from '../../utils/themes/ThemeUtility'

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
