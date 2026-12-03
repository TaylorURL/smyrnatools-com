import { useCallback, useEffect } from 'react'

import { isDarkLikeTheme, normalizeThemeMode } from '../../constants/themes/ThemeConstants'
import { usePreferences } from '../../context/preferences/PreferencesContext'

/** Applies light or dark mode by toggling `dark` on `<html>` (used by Tailwind and `index.css`),
 *  with a short fade during the switch. */
export function useThemeMode() {
    const { preferences, updatePreferences } = usePreferences()
    const themeMode = normalizeThemeMode(preferences.themeMode)
    useEffect(() => {
        const root = document.documentElement
        root.classList.add('theme-transitioning')
        if (isDarkLikeTheme(themeMode)) {
            root.classList.add('dark')
        } else {
            root.classList.remove('dark')
        }
        const timer = setTimeout(() => root.classList.remove('theme-transitioning'), 450)
        return () => clearTimeout(timer)
    }, [themeMode])
    const toggleTheme = useCallback(() => {
        updatePreferences('themeMode', isDarkLikeTheme(themeMode) ? 'light' : 'dark')
    }, [themeMode, updatePreferences])
    return { themeMode, toggleTheme }
}
