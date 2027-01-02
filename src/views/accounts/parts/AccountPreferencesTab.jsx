/* eslint-disable react/forbid-dom-props */
import React from 'react'

import Switcher from '../../../components/layout/Switcher'
import Toggle from '../../../components/layout/Toggle'
import { ACCENT_PRESETS, MAX_BRIGHTNESS_HEX, START_PAGE_OPTIONS } from '../../../constants/accounts/MyAccountConstants'
import { DETAIL_SELECT_CLS } from '../../../constants/sections/DetailFormConstants'
import { clampColorToMaxBrightness } from '../../../utils/accounts/AccountDisplayUtility'
import AccountCard from './AccountCard'

const DEFAULT_ACCENT = ACCENT_PRESETS[0].color
const FIELD_LABEL = 'mb-2 text-xs font-medium text-text-secondary'

/** Preferences tab: start page, appearance, nav style, tutorials and cache reset. The cards stack in two
 *  columns of their own, because their heights differ too much to sit in rows. */
export default function AccountPreferencesTab({
    accentColor,
    cacheClearing,
    isMobile,
    onClearCache,
    onResetTutorials,
    preferences,
    themeMode,
    updatePreferences
}) {
    const savedAccent = preferences.accentColor || DEFAULT_ACCENT
    return (
        <>
            <div className="flex flex-col gap-4">
                <AccountCard
                    id="startpage"
                    title="Start page"
                    description="Choose which page loads when you open the app"
                >
                    <select
                        aria-label="Start page"
                        value={preferences.startPage || 'Dashboard'}
                        onChange={(e) => updatePreferences('startPage', e.target.value)}
                        className={`${DETAIL_SELECT_CLS} md:max-w-xs`}
                    >
                        {START_PAGE_OPTIONS.map(({ id }) => (
                            <option key={id} value={id}>
                                {id}
                            </option>
                        ))}
                    </select>
                </AccountCard>

                <AccountCard id="appearance" title="Appearance" description="Customize the look of the application">
                    <div className={FIELD_LABEL}>Accent color</div>
                    <div className="flex flex-wrap items-center gap-3">
                        {ACCENT_PRESETS.map(({ color, name }) => {
                            const isActive = savedAccent === color
                            return (
                                <button
                                    type="button"
                                    key={color}
                                    onClick={() => updatePreferences('accentColor', color)}
                                    className={`h-9 w-9 cursor-pointer rounded-[4px] border-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary ${
                                        isActive ? 'ring-2 ring-text-primary ring-offset-2 ring-offset-bg-primary' : ''
                                    }`}
                                    style={{ background: color }}
                                    title={name}
                                    aria-label={`Set accent color to ${name}`}
                                    aria-pressed={isActive}
                                />
                            )
                        })}
                        <div className="relative h-9 w-9">
                            <input
                                type="color"
                                value={savedAccent}
                                onChange={(e) =>
                                    updatePreferences('accentColor', clampColorToMaxBrightness(e.target.value))
                                }
                                className="block h-9 w-9 cursor-pointer rounded-[4px] border border-border-medium bg-bg-primary p-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary"
                                aria-label="Custom accent color"
                            />
                            <div className="pointer-events-none absolute inset-px flex items-center justify-center rounded-[3px] bg-bg-primary text-text-secondary">
                                <i className="fas fa-eyedropper text-[13px]" aria-hidden="true" />
                            </div>
                        </div>
                    </div>
                    <p className="m-0 mt-3 text-[12px] text-text-secondary">
                        Very light colors will be clamped for readability (max {MAX_BRIGHTNESS_HEX})
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                        <div className="flex h-9 items-center gap-2 rounded-[4px] border border-border-medium px-3">
                            <div className="h-4 w-4 rounded-[3px]" style={{ background: accentColor }} />
                            <span className="font-mono text-[13px] tabular-nums text-text-primary">
                                {savedAccent.toUpperCase()}
                            </span>
                        </div>
                        {savedAccent !== DEFAULT_ACCENT && (
                            <button
                                type="button"
                                onClick={() => updatePreferences('accentColor', DEFAULT_ACCENT)}
                                className="btn-secondary"
                            >
                                <i className="fas fa-undo text-[12px]" aria-hidden="true" />
                                Reset
                            </button>
                        )}
                    </div>
                    <div className={`mt-6 ${FIELD_LABEL}`}>Theme</div>
                    <Switcher
                        ariaLabel="Theme"
                        options={[
                            { icon: 'fa-sun', label: 'Light', value: 'light' },
                            { icon: 'fa-moon', label: 'Dark', value: 'dark' }
                        ]}
                        value={themeMode}
                        onChange={(mode) => updatePreferences('themeMode', mode)}
                    />
                </AccountCard>
            </div>

            <div className="flex flex-col gap-4">
                <AccountCard
                    id="navigation"
                    title="Navigation"
                    description="Show the sidebar with labels, or as a narrow strip of icons"
                >
                    <Switcher
                        ariaLabel="Navigation"
                        options={[
                            { icon: 'fa-table-columns', label: 'Full sidebar', value: 'top_bar_basic' },
                            { icon: 'fa-grip-lines-vertical', label: 'Compact sidebar', value: 'two_level_tabs' }
                        ]}
                        value={preferences.navStyle || 'top_bar_basic'}
                        onChange={(style) => updatePreferences('navStyle', style)}
                    />
                </AccountCard>

                {!isMobile && (
                    <AccountCard id="tutorials" title="Tutorials" description="Manage tutorial hints and guides">
                        <div className="mb-4 flex items-start justify-between gap-4">
                            <div className="min-w-0">
                                <div className="text-sm font-medium text-text-primary">Show tutorials</div>
                                <div className="mt-1 text-[13px] text-text-secondary">
                                    Show helpful tips and guides throughout the app
                                </div>
                            </div>
                            <Toggle
                                label="Toggle tutorials"
                                checked={!!preferences.tutorials}
                                onChange={(show) => updatePreferences('tutorials', show)}
                            />
                        </div>
                        <button type="button" onClick={onResetTutorials} className="btn-secondary">
                            <i className="fas fa-redo text-[12px]" aria-hidden="true" />
                            Reset tutorials
                        </button>
                    </AccountCard>
                )}

                <AccountCard
                    id="cache"
                    title="Cache"
                    description="Clear cached data to free up space and fix stale content"
                >
                    <button type="button" onClick={onClearCache} disabled={cacheClearing} className="btn-secondary">
                        <i
                            className={`fas ${cacheClearing ? 'fa-spinner fa-spin' : 'fa-broom'} text-[12px]`}
                            aria-hidden="true"
                        />
                        {cacheClearing ? 'Clearing…' : 'Clear all caches'}
                    </button>
                </AccountCard>
            </div>
        </>
    )
}
