/* eslint-disable react/forbid-dom-props */
import React, { useContext, useEffect, useState } from 'react'

import { DEFAULT_ACCENT_COLOR } from '../../constants/themes/ThemeConstants'
import { DetailViewContext } from '../../context/sections/DetailViewContext'
import { usePlantPermissions } from '../../hooks/plants/usePlantPermissions'
import { usePreferences } from '../../hooks/preferences/usePreferences'
import { useRegionTransfer } from '../../hooks/regions/useRegionTransfer'
import StarRating from '../ratings/StarRating'
import DetailViewDeleteModal from './detail-view/DetailViewDeleteModal'
import DetailViewHeader from './detail-view/DetailViewHeader'
import DetailViewMessagePortal from './detail-view/DetailViewMessagePortal'
import DetailViewMobileNav from './detail-view/DetailViewMobileNav'
import DetailViewNotFound from './detail-view/DetailViewNotFound'
import DetailViewTransferModal from './detail-view/DetailViewTransferModal'

/** The building blocks of every detail page. Keep the `dv-input` and `dv-btn` classes: the focus
 *  ring and press effect are styled on them in `src/styles/index.css`. */

const DEFAULT_ACCENT = DEFAULT_ACCENT_COLOR

const LABEL_CLASS = 'flex items-center gap-1 text-[12px] font-medium text-text-secondary'
const VALUE_BOX_CLASS = 'rounded-[4px] border border-border-light bg-bg-secondary px-3 py-2 text-[13px]'
const INPUT_CLASS =
    'dv-input h-9 w-full rounded-[4px] border border-border-medium bg-bg-primary px-3 text-[13px] text-text-primary outline-none focus-visible:outline-none transition-[border-color,box-shadow] duration-150'

/** One tab of cards. A lone card fills the width unless `keepHalfWidth` is set, which keeps it
 *  half width to match other asset types (trailer Cleanliness). */
export function Section({ id, title, icon, children, keepHalfWidth = false }) {
    const { activeSection, registerSection } = useContext(DetailViewContext)
    useEffect(() => {
        registerSection({ icon, id, title })
    }, [id, title, icon, registerSection])
    if (activeSection !== id) return null

    const childArray = React.Children.toArray(children)
    const count = childArray.length
    const gridClass = count === 1 && !keepHalfWidth ? 'flex flex-col gap-5' : 'grid grid-cols-2 gap-5'

    const renderChildren = () => {
        if (count === 3) {
            return (
                <>
                    {childArray[0]}
                    {childArray[1]}
                    <div className="col-span-full">{childArray[2]}</div>
                </>
            )
        }
        if (count === 5) {
            return (
                <>
                    {childArray[0]}
                    {childArray[1]}
                    {childArray[2]}
                    {childArray[3]}
                    <div className="col-span-full">{childArray[4]}</div>
                </>
            )
        }
        return childArray
    }

    return (
        <div className="flex flex-col gap-3">
            <div className="dv-section-header md:sr-only">
                <h2 className="m-0 font-heading text-[18px] font-semibold tracking-tight text-text-primary">{title}</h2>
            </div>
            <div className={`dv-section-grid ${gridClass}`}>{renderChildren()}</div>
        </div>
    )
}

export function Card({ title, icon: _icon, children, actions, fullWidth }) {
    return (
        <div
            className={`overflow-hidden rounded-card border border-border-light bg-bg-primary ${fullWidth ? 'col-[1_/_-1]' : ''}`}
        >
            {title && (
                <div className="flex min-h-[44px] items-center justify-between gap-2 border-b border-border-light px-4 py-2">
                    <h3 className="m-0 font-heading text-[15px] font-semibold tracking-tight text-text-primary">
                        {title}
                    </h3>
                    {actions && <div className="flex items-center gap-1.5">{actions}</div>}
                </div>
            )}
            <div className="flex flex-col gap-4 p-4">{children}</div>
        </div>
    )
}

export function Row({ children, cols = 2 }) {
    return (
        <div className="grid gap-2.5" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
            {children}
        </div>
    )
}

export function Field({ label, value, empty = '-', icon }) {
    const hasValue = value !== undefined && value !== null && value !== ''
    return (
        <div className="flex flex-col gap-1">
            <span className={LABEL_CLASS}>
                {icon && <i className={`${icon} text-text-secondary text-[10px]`}></i>}
                {label}
            </span>
            <span className={`${VALUE_BOX_CLASS} ${hasValue ? 'text-text-primary' : 'text-text-tertiary'}`}>
                {hasValue ? value : empty}
            </span>
        </div>
    )
}

export function Input({ label, icon, ...props }) {
    return (
        <div className="flex flex-col gap-1">
            {label && (
                <label className={LABEL_CLASS}>
                    {icon && <i className={`${icon} text-text-secondary text-[10px]`}></i>}
                    {label}
                </label>
            )}
            <input {...props} className={INPUT_CLASS} style={props.style} />
        </div>
    )
}

export function Select({ label, icon, options = [], placeholder, ...props }) {
    // --select-chevron-sm carries the caret SVG, stroke included, so the
    // dark theme swaps it the same way it swaps a colour token.
    const selectBg = 'var(--bg-primary) var(--select-chevron-sm) right 10px center/14px no-repeat'
    return (
        <div className="flex flex-col gap-1">
            {label && (
                <label className={LABEL_CLASS}>
                    {icon && <i className={`${icon} text-text-secondary text-[10px]`}></i>}
                    {label}
                </label>
            )}
            <select
                {...props}
                className="dv-input h-9 w-full cursor-pointer appearance-none rounded-[4px] border border-border-medium text-[13px] text-text-primary outline-none focus-visible:outline-none transition-[border-color,box-shadow] duration-150"
                style={{
                    background: selectBg,
                    padding: '0 32px 0 12px',
                    ...props.style
                }}
            >
                {placeholder && <option value="">{placeholder}</option>}
                {options.map((opt) => (
                    <option
                        key={typeof opt === 'string' ? opt : opt.value}
                        value={typeof opt === 'string' ? opt : opt.value}
                    >
                        {typeof opt === 'string' ? opt : opt.label}
                    </option>
                ))}
            </select>
        </div>
    )
}

export function Textarea({ label, icon, ...props }) {
    return (
        <div className="flex flex-col gap-1">
            {label && (
                <label className={LABEL_CLASS}>
                    {icon && <i className={`${icon} text-text-secondary text-[10px]`}></i>}
                    {label}
                </label>
            )}
            <textarea
                {...props}
                className="dv-input w-full min-h-[96px] resize-y rounded-md border border-border-light bg-bg-primary px-2.5 py-1.5 text-[12.5px] leading-[1.5] text-text-primary outline-none focus-visible:outline-none transition-[border-color,box-shadow] duration-150"
                style={props.style}
            />
        </div>
    )
}

export function Button({ variant = 'primary', block, children, ...props }) {
    const { preferences } = usePreferences()
    const accent = preferences.accentColor || DEFAULT_ACCENT
    const variants = {
        danger: { background: 'var(--status-danger)', color: 'var(--on-accent)' },
        ghost: { background: 'transparent', color: 'var(--text-secondary)' },
        outline: { background: 'var(--bg-primary)', border: `1px solid ${accent}`, color: accent },
        primary: { background: accent, color: 'var(--on-accent)' },
        secondary: { background: 'var(--bg-secondary)', color: 'var(--text-primary)' },
        warning: { background: 'var(--status-warning)', color: 'var(--on-accent)' }
    }
    const v = variants[variant] || variants.primary
    return (
        <button
            type="button"
            {...props}
            className={`dv-btn inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-[12px] font-semibold transition-[opacity,transform] duration-150 ${block ? 'w-full' : 'w-auto'} ${props.disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer opacity-100'}`}
            style={{
                border: v.border || '1px solid transparent',
                ...v,
                ...props.style
            }}
        >
            {children}
        </button>
    )
}

export function Divider() {
    return <div className="my-1 h-px bg-border-light"></div>
}

export function Banner({ type = 'info', icon, children }) {
    // Theme colours, not fixed ones, so the text stays readable in every theme.
    const types = {
        error: { bg: 'var(--tint-danger-wash)', border: 'var(--tint-danger-line)', icon: 'fa-times-circle' },
        info: { bg: 'var(--tint-info-wash)', border: 'var(--tint-info-line)', icon: 'fa-info-circle' },
        success: { bg: 'var(--tint-success-wash)', border: 'var(--tint-success-line)', icon: 'fa-check-circle' },
        warning: { bg: 'var(--notice-warning-bg)', border: 'var(--tint-warning-line)', icon: 'fa-exclamation-triangle' }
    }
    const t = types[type] || types.info
    return (
        <div
            className="flex items-center gap-2 rounded-md px-3 py-2 text-[12px] text-text-primary"
            style={{
                background: t.bg,
                border: `1px solid ${t.border}`
            }}
        >
            <i className={`fas ${icon || t.icon} text-[12px]`}></i>
            <span className="flex-1">{children}</span>
        </div>
    )
}

export function Toggle({ label, checked, onChange, disabled }) {
    const { preferences } = usePreferences()
    const accent = preferences.accentColor || DEFAULT_ACCENT
    return (
        <label className={`flex items-center gap-2 ${disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}>
            <div
                className="relative h-5 w-9 rounded-full p-1 transition-colors duration-200"
                style={{ background: checked ? accent : 'var(--border-medium)' }}
            >
                <div
                    className="h-4 w-4 rounded-full bg-bg-primary shadow-card transition-transform duration-200"
                    style={{ transform: checked ? 'translateX(16px)' : 'translateX(0)' }}
                ></div>
            </div>
            <input type="checkbox" checked={checked} onChange={onChange} disabled={disabled} className="hidden" />
            {label && <span className="text-[12.5px] font-medium text-text-primary">{label}</span>}
        </label>
    )
}

export function Rating({ value = 0, onChange, max = 5, disabled }) {
    // A step larger than the `xs` the list rows use: here the stars are a
    // control rather than a readout, so they need a target worth pressing.
    return (
        <StarRating
            value={value}
            onChange={disabled ? undefined : onChange}
            max={max}
            size="sm"
            tone="warning"
            showValue={value > 0}
            valueFormat="fraction"
        />
    )
}

/** Full-screen page for editing one asset, person, plant or region: header, tabs, plant edit
 *  limits, transfer, delete, loading overlays, and the phone's bottom bar. */
function DetailViewSection({
    title,
    subtitle,
    icon,
    onClose,
    onBack,
    headerActions,
    children,
    isSaving = false,
    message = null,
    canEdit = true,
    restrictionWarning = null,
    className = '',
    isLoading = false,
    loadingMessage = 'Loading...',
    notFound = false,
    notFoundMessage = 'Item not found',
    notFoundDescription = 'The requested item could not be found.',
    showDeleteConfirmation = false,
    onDeleteConfirm = null,
    onDeleteCancel = null,
    deleteTitle = 'Delete Item',
    deleteMessage = 'This action cannot be undone.',
    footerActions = null,
    modals = null,
    itemAssignedPlant,
    onCanEditChange,
    currentRegion = null,
    assetType = null,
    onRegionTransfer = null
}) {
    const { preferences } = usePreferences()
    const accent = preferences.accentColor || DEFAULT_ACCENT_COLOR
    const { warning } = usePlantPermissions({ canEdit, itemAssignedPlant, onCanEditChange, restrictionWarning })
    const transfer = useRegionTransfer({ assetType, onRegionTransfer })
    const [activeSection, setActiveSection] = useState('')
    const [sections, setSections] = useState([])
    const registerSection = (section) => {
        setSections((prev) => {
            if (prev.find((s) => s.id === section.id)) return prev
            return [...prev, section]
        })
    }
    useEffect(() => {
        if (sections.length > 0 && !activeSection) {
            setActiveSection(sections[0].id)
        }
    }, [sections, activeSection])
    if (notFound) {
        return (
            <DetailViewNotFound
                accent={accent}
                className={className}
                notFoundDescription={notFoundDescription}
                notFoundMessage={notFoundMessage}
                onBack={onBack}
                onClose={onClose}
            />
        )
    }
    return (
        <DetailViewContext.Provider value={{ activeSection, registerSection, sections, setActiveSection }}>
            <div
                className={`${className} fixed bottom-0 right-0 left-[var(--rail-width,0px)] top-[var(--topbar-height,0px)] z-shell flex flex-col bg-bg-secondary`}
                style={{ '--dv-accent': accent }}
            >
                {isSaving && (
                    <div className="absolute inset-0 z-nav flex flex-col items-center justify-center gap-3 bg-bg-primary/95">
                        <div
                            className="h-10 w-10 rounded-full border-[3px] border-border-light animate-dv-spin"
                            style={{ borderTopColor: accent }}
                        ></div>
                        <span className="text-[12.5px] font-medium text-text-secondary">Saving changes...</span>
                    </div>
                )}
                <DetailViewHeader
                    headerActions={headerActions}
                    icon={icon}
                    onBack={onBack}
                    onClose={onClose}
                    subtitle={subtitle}
                    title={title}
                    commitActions={
                        (footerActions || (transfer.hasTransferPerm && onRegionTransfer && currentRegion)) && (
                            <>
                                {footerActions}
                                {transfer.hasTransferPerm && onRegionTransfer && currentRegion && (
                                    <button
                                        type="button"
                                        className="global-button-secondary"
                                        onClick={transfer.openTransfer}
                                        disabled={isSaving}
                                        title="Transfer Region"
                                    >
                                        <i className="fas fa-arrow-right-arrow-left"></i>
                                        <span>Transfer</span>
                                    </button>
                                )}
                            </>
                        )
                    }
                    tabs={!isLoading && sections.length > 1 ? sections : null}
                    activeSection={activeSection}
                    setActiveSection={setActiveSection}
                />
                <div className="dv-container flex min-h-0 flex-1 overflow-hidden w-full">
                    {isLoading ? (
                        <div className="flex flex-1 flex-col items-center justify-center gap-3">
                            <div
                                className="h-10 w-10 rounded-full border-[3px] border-border-light animate-dv-spin"
                                style={{ borderTopColor: accent }}
                            ></div>
                            <span className="text-[12.5px] font-medium text-text-secondary">{loadingMessage}</span>
                        </div>
                    ) : (
                        <>
                            <main className="dv-main-content min-w-0 flex-1 overflow-x-hidden overflow-y-auto bg-bg-secondary px-4 py-6 sm:px-6 lg:px-8">
                                <div className="w-full animate-dv-fade-in">{children}</div>
                            </main>
                            <DetailViewMobileNav
                                accent={accent}
                                activeSection={activeSection}
                                footerActions={footerActions}
                                sections={sections}
                                setActiveSection={setActiveSection}
                            />
                        </>
                    )}
                </div>
                <DetailViewMessagePortal message={message} warning={warning} />
                <DetailViewDeleteModal
                    deleteMessage={deleteMessage}
                    deleteTitle={deleteTitle}
                    onDeleteCancel={onDeleteCancel}
                    onDeleteConfirm={onDeleteConfirm}
                    show={showDeleteConfirmation}
                />
                <DetailViewTransferModal
                    accent={accent}
                    assetType={assetType}
                    closeTransfer={transfer.closeTransfer}
                    currentRegion={currentRegion}
                    doTransfer={transfer.doTransfer}
                    plants={transfer.plants}
                    regions={transfer.regions}
                    setTargetPlant={transfer.setTargetPlant}
                    setTargetRegion={transfer.setTargetRegion}
                    show={transfer.showTransfer}
                    targetPlant={transfer.targetPlant}
                    targetRegion={transfer.targetRegion}
                    transferErr={transfer.transferErr}
                    transferring={transfer.transferring}
                />
                {modals}
            </div>
        </DetailViewContext.Provider>
    )
}
DetailViewSection.Section = Section
DetailViewSection.Card = Card
DetailViewSection.Row = Row
DetailViewSection.Field = Field
DetailViewSection.Input = Input
DetailViewSection.Select = Select
DetailViewSection.Textarea = Textarea
DetailViewSection.Button = Button
DetailViewSection.Divider = Divider
DetailViewSection.Banner = Banner
DetailViewSection.Toggle = Toggle
DetailViewSection.Rating = Rating
export default DetailViewSection
