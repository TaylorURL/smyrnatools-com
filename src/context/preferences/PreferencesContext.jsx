import React, { createContext, useCallback, useEffect, useRef, useState } from 'react'

import { DEFAULT_ACCENT_COLOR } from '../../constants/themes/ThemeConstants'
import { getSessionUserId } from '../../services/auth/SessionService'
import APIService from '../../services/network/APIService'
import { UserPreferencesService } from '../../services/preferences/UserPreferencesService'
import { logDatabaseError } from '../../utils/database/DatabaseErrorUtility'
import { importChunk } from '../../utils/network/ChunkRecoveryUtility'
import { normalizeThemeMode } from '../../utils/themes/ThemeUtility'

const PREFS_FUNCTION = '/user-preferences-service'
// Loaded only when a region must be worked out, so signed-out visitors skip the heavy database
// client.
const loadPlantService = () =>
    importChunk(() => import('../../services/plants/PlantService')).then((module) => module.PlantService)
const loadUserService = () =>
    importChunk(() => import('../../services/users/UserService')).then((module) => module.UserService)
/** User preferences: filters, region, view modes, accent and tutorials, saved on change. The first
 *  region comes from the user's plant. */
export const PreferencesContext = createContext()
/** Every preference with its default. Loading maps the snake_case row onto these and keeps the
 *  default for anything missing. */
const defaultPreferences = {
    accentColor: DEFAULT_ACCENT_COLOR,
    acceptCommentEmails: true,
    acceptReportSubmittedEmails: true,
    defaultViewMode: null,
    equipmentFilters: {
        searchText: '',
        selectedPlant: '',
        statusFilter: '',
        viewMode: 'list'
    },
    lastViewedFilters: null,
    managerFilters: {
        roleFilter: '',
        searchText: '',
        selectedPlant: '',
        viewMode: 'list'
    },
    mixerFilters: {
        searchText: '',
        selectedPlant: '',
        statusFilter: '',
        viewMode: 'list'
    },
    navStyle: 'top_bar_basic',
    operatorFilters: {
        positionFilter: '',
        searchText: '',
        selectedPlant: '',
        statusFilter: '',
        viewMode: 'list'
    },
    regionOverlayMinimized: true,
    selectedRegion: { code: '', name: '', type: '' },
    startPage: 'Dashboard',
    themeMode: 'light',
    tractorFilters: {
        searchText: '',
        selectedPlant: '',
        statusFilter: '',
        viewMode: 'list'
    },
    trailerFilters: {
        searchText: '',
        selectedPlant: '',
        typeFilter: '',
        viewMode: 'list'
    },
    tutorials: true
}
/** The saved column of each preference. */
const PREFERENCE_COLUMNS = {
    accentColor: 'accent_color',
    acceptCommentEmails: 'accept_comment_emails',
    acceptReportSubmittedEmails: 'accept_report_submitted_emails',
    defaultViewMode: 'default_view_mode',
    equipmentFilters: 'equipment_filters',
    lastViewedFilters: 'last_viewed_filters',
    managerFilters: 'manager_filters',
    mixerFilters: 'mixer_filters',
    navStyle: 'nav_style',
    operatorFilters: 'operator_filters',
    selectedRegion: 'selected_region',
    startPage: 'start_page',
    themeMode: 'theme_mode',
    tractorFilters: 'tractor_filters',
    trailerFilters: 'trailer_filters',
    tutorials: 'tutorials'
}
const toColumns = (values) =>
    Object.fromEntries(
        Object.entries(PREFERENCE_COLUMNS)
            .filter(([key]) => values[key] !== undefined)
            .map(([key, column]) => [column, values[key]])
    )
/** Loads and saves preferences. Children wait for the first load so they never see half-loaded
 *  values; signed-out visitors don't wait, since they just get the defaults. */
export const PreferencesProvider = ({ children }) => {
    const [preferences, setPreferences] = useState(defaultPreferences)
    const [loading, setLoading] = useState(() => Boolean(getSessionUserId()))
    const [userId, setUserId] = useState(null)
    const [_authTrigger, setAuthTrigger] = useState(0)
    const updatePreferencesRef = useRef(null)
    // True only when a load found no saved row; the first save then writes every default too.
    const hasNoRowRef = useRef(false)
    // Saves only the columns that changed, so a tab left open can't put back an older value of
    // another setting.
    const updatePreferences = useCallback(
        async (keyOrObject, value) => {
            const changes = typeof keyOrObject === 'string' ? { [keyOrObject]: value } : keyOrObject
            if (typeof keyOrObject === 'string' ? keyOrObject === 'tutorials' : changes.tutorials !== undefined) {
                window.dispatchEvent(
                    new CustomEvent('preferences-updated', { detail: { key: 'tutorials', value: changes.tutorials } })
                )
            }
            setPreferences((prev) => ({ ...prev, ...changes }))
            if (!userId) return
            const columns = toColumns(hasNoRowRef.current ? { ...preferences, ...changes } : changes)
            if (!Object.keys(columns).length) return
            const now = new Date().toISOString()
            try {
                const { res } = await APIService.post(`${PREFS_FUNCTION}/save-all`, {
                    data: { ...columns, created_at: now, updated_at: now, user_id: userId },
                    userId
                })
                if (res?.ok) hasNoRowRef.current = false
            } catch (e) {
                logDatabaseError('upserting preferences', e)
            }
        },
        [preferences, userId]
    )
    useEffect(() => {
        updatePreferencesRef.current = updatePreferences
    }, [updatePreferences])
    // Sign-in comes after this has loaded the defaults, so load again for the signed-in user.
    useEffect(() => {
        const handleAuthSuccess = () => {
            setAuthTrigger((prev) => prev + 1)
        }
        window.addEventListener('authSuccess', handleAuthSuccess)
        return () => {
            window.removeEventListener('authSuccess', handleAuthSuccess)
        }
    }, [])
    useEffect(() => {
        let cancelled = false
        const initialize = async () => {
            setLoading(true)
            const sessionUserId = getSessionUserId()
            const user = sessionUserId ? { id: sessionUserId } : null
            if (cancelled) return
            if (user && user.id) {
                setUserId(user.id)
                let prefs = { ...defaultPreferences }
                let hasLoaded = false
                try {
                    const data = await UserPreferencesService.getUserPreferences(user.id)
                    hasLoaded = true
                    if (!cancelled) hasNoRowRef.current = !data
                    if (data) {
                        prefs = {
                            accentColor: data.accent_color || defaultPreferences.accentColor,
                            acceptCommentEmails:
                                data.accept_comment_emails === undefined ? true : data.accept_comment_emails,
                            accept_report_submitted_emails:
                                data.accept_report_submitted_emails === undefined
                                    ? true
                                    : data.accept_report_submitted_emails,
                            defaultViewMode: data.default_view_mode === undefined ? null : data.default_view_mode,
                            equipmentFilters: data.equipment_filters
                                ? {
                                      ...data.equipment_filters,
                                      viewMode: data.equipment_filters.viewMode || 'list'
                                  }
                                : { ...defaultPreferences.equipmentFilters },
                            lastViewedFilters: data.last_viewed_filters,
                            managerFilters: data.manager_filters
                                ? {
                                      ...data.manager_filters,
                                      viewMode: data.manager_filters.viewMode || 'list'
                                  }
                                : { ...defaultPreferences.managerFilters },
                            mixerFilters: data.mixer_filters
                                ? {
                                      ...data.mixer_filters,
                                      viewMode: data.mixer_filters.viewMode || 'list'
                                  }
                                : { ...defaultPreferences.mixerFilters },
                            navStyle: data.nav_style || defaultPreferences.navStyle,
                            operatorFilters: data.operator_filters
                                ? {
                                      ...data.operator_filters,
                                      positionFilter:
                                          data.operator_filters.positionFilter === undefined
                                              ? ''
                                              : data.operator_filters.positionFilter,
                                      viewMode: data.operator_filters.viewMode || 'list'
                                  }
                                : { ...defaultPreferences.operatorFilters },
                            regionOverlayMinimized:
                                data.region_overlay_minimized === undefined
                                    ? defaultPreferences.regionOverlayMinimized
                                    : data.region_overlay_minimized,
                            selectedRegion: data.selected_region
                                ? { ...defaultPreferences.selectedRegion, ...data.selected_region }
                                : defaultPreferences.selectedRegion,
                            startPage: data.start_page || defaultPreferences.startPage,
                            themeMode: normalizeThemeMode(data.theme_mode),
                            tractorFilters: data.tractor_filters
                                ? {
                                      ...data.tractor_filters,
                                      viewMode: data.tractor_filters.viewMode || 'list'
                                  }
                                : { ...defaultPreferences.tractorFilters },
                            trailerFilters: data.trailer_filters
                                ? {
                                      ...data.trailer_filters,
                                      viewMode: data.trailer_filters.viewMode || 'list'
                                  }
                                : { ...defaultPreferences.trailerFilters },
                            tutorials: data.tutorials === undefined ? true : data.tutorials
                        }
                    }
                } catch {
                    prefs = { ...defaultPreferences }
                    if (!cancelled) hasNoRowRef.current = false
                }
                if (cancelled) return
                // With no region picked, use the plant's region. Keep the old value so the new
                // one is saved once, not on every load.
                const originalSelectedRegion = prefs.selectedRegion
                if (!prefs.selectedRegion.code) {
                    try {
                        const userService = await loadUserService()
                        const plant = await userService.getUserPlant(user.id)
                        if (cancelled) return
                        const plantCode = (
                            typeof plant === 'string' ? plant : plant?.plant_code || plant?.plantCode || ''
                        ).trim()
                        if (plantCode) {
                            const plantService = await loadPlantService()
                            const regions = await plantService.fetchRegionsByPlantCode(plantCode)
                            if (cancelled) return
                            if (regions && regions.length > 0) {
                                const region = regions[0]
                                prefs.selectedRegion = {
                                    code: region.regionCode || region.region_code,
                                    name: region.regionName || region.region_name,
                                    type: region.type
                                }
                            }
                        }
                    } catch (e) {
                        // Region derivation is best-effort; a failure just
                        // leaves the region unset for the user to pick.
                    }
                }
                if (cancelled) return
                setPreferences(prefs)
                // After a failed load the saved region is unknown, so the derived one is not saved.
                if (hasLoaded && !originalSelectedRegion.code && prefs.selectedRegion.code) {
                    if (updatePreferencesRef.current) {
                        updatePreferencesRef.current('selectedRegion', prefs.selectedRegion)
                    }
                }
            } else {
                setUserId(null)
                setPreferences(defaultPreferences)
            }
            setLoading(false)
        }
        initialize()
        return () => {
            cancelled = true
        }
    }, [userId, _authTrigger])
    const updateManagerFilter = (key, value) => {
        const newFilters = { ...preferences.managerFilters, [key]: value }
        updatePreferences('managerFilters', newFilters)
    }
    const resetManagerFilters = (options = {}) => {
        let newFilters = { ...defaultPreferences.managerFilters }
        if (options.keepViewMode && options.currentViewMode !== undefined) {
            newFilters.viewMode = options.currentViewMode
        }
        updatePreferences('managerFilters', newFilters)
    }
    const updateTractorFilter = (key, value) => {
        const newFilters = { ...preferences.tractorFilters, [key]: value }
        updatePreferences('tractorFilters', newFilters)
    }
    const resetTractorFilters = (options = {}) => {
        let newFilters = { ...defaultPreferences.tractorFilters }
        if (options.keepViewMode && options.currentViewMode !== undefined) {
            newFilters.viewMode = options.currentViewMode
        }
        updatePreferences('tractorFilters', newFilters)
    }
    const updateTrailerFilter = (key, value) => {
        const newFilters = { ...preferences.trailerFilters, [key]: value }
        updatePreferences('trailerFilters', newFilters)
    }
    const resetTrailerFilters = (options = {}) => {
        let newFilters = { ...defaultPreferences.trailerFilters }
        if (options.keepViewMode && options.currentViewMode !== undefined) {
            newFilters.viewMode = options.currentViewMode
        }
        updatePreferences('trailerFilters', newFilters)
    }
    const updateEquipmentFilter = (key, value) => {
        const newFilters = { ...preferences.equipmentFilters, [key]: value }
        updatePreferences('equipmentFilters', newFilters)
    }
    const resetEquipmentFilters = (options = {}) => {
        let newFilters = { ...defaultPreferences.equipmentFilters }
        if (options.keepViewMode && options.currentViewMode !== undefined) {
            newFilters.viewMode = options.currentViewMode
        }
        updatePreferences('equipmentFilters', newFilters)
    }
    const updateMixerFilter = (key, value) => {
        const newFilters = { ...preferences.mixerFilters, [key]: value }
        updatePreferences('mixerFilters', newFilters)
    }
    const resetMixerFilters = (options = {}) => {
        let newFilters = { ...defaultPreferences.mixerFilters }
        if (options.keepViewMode && options.currentViewMode !== undefined) {
            newFilters.viewMode = options.currentViewMode
        }
        updatePreferences('mixerFilters', newFilters)
    }
    const updateOperatorFilter = (key, value) => {
        const newFilters = { ...preferences.operatorFilters, [key]: value }
        updatePreferences('operatorFilters', newFilters)
    }
    const resetOperatorFilters = (options = {}) => {
        let newFilters = { ...defaultPreferences.operatorFilters }
        if (options.keepViewMode && options.currentViewMode !== undefined) {
            newFilters.viewMode = options.currentViewMode
        }
        updatePreferences('operatorFilters', newFilters)
    }
    const setSelectedRegion = (code, name = '', type = '') => {
        updatePreferences('selectedRegion', { code: code || '', name: name || '', type: type || '' })
    }
    const saveLastViewedFilters = async (filters) => {
        try {
            if (!userId) return
            const finalFilters = filters || {
                equipment: preferences.equipmentFilters,
                mixer: preferences.mixerFilters,
                tractor: preferences.tractorFilters,
                trailer: preferences.trailerFilters
            }
            await UserPreferencesService.saveLastViewedFilters(userId, finalFilters)
            setPreferences((prev) => ({
                ...prev,
                lastViewedFilters: finalFilters
            }))
        } catch (error) {
            logDatabaseError('saving last viewed filters', error)
        }
    }
    const contextValue = {
        loading,
        preferences,
        resetEquipmentFilters,
        resetManagerFilters,
        resetMixerFilters,
        resetOperatorFilters,
        resetTractorFilters,
        resetTrailerFilters,
        saveLastViewedFilters,
        setSelectedRegion,
        updateEquipmentFilter,
        updateManagerFilter,
        updateMixerFilter,
        updateOperatorFilter,
        updatePreferences,
        updateTractorFilter,
        updateTrailerFilter
    }
    return <PreferencesContext.Provider value={contextValue}>{!loading && children}</PreferencesContext.Provider>
}
