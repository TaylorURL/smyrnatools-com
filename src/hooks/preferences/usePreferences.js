import { useContext } from 'react'

import { PreferencesContext } from '../../context/preferences/PreferencesContext'

/**
 * Returns the preferences value: the resolved `preferences` object plus the
 * update, reset, and region helpers.
 *
 * @throws If used outside PreferencesProvider.
 */
export function usePreferences() {
    const context = useContext(PreferencesContext)
    if (!context) throw new Error('usePreferences must be used within a PreferencesProvider')
    return context
}
