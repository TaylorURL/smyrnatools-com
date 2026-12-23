/* eslint-disable react/forbid-dom-props */
import React, { useContext, useEffect, useState } from 'react'

import { DEFAULT_ACCENT_COLOR } from '../../constants/themes/ThemeConstants'
import { DetailViewContext } from '../../context/sections/DetailViewContext'
import { usePlantPermissions } from '../../hooks/plants/usePlantPermissions'
import { usePreferences } from '../../hooks/preferences/usePreferences'
import { useRegionTransfer } from '../../hooks/regions/useRegionTransfer'
import DetailViewDeleteModal from './detail-view/DetailViewDeleteModal'
import DetailViewHeader from './detail-view/DetailViewHeader'
import DetailViewMessagePortal from './detail-view/DetailViewMessagePortal'
import DetailViewMobileNav from './detail-view/DetailViewMobileNav'
import DetailViewNotFound from './detail-view/DetailViewNotFound'
import DetailViewTransferModal from './detail-view/DetailViewTransferModal'

/** One tab of cards, two across from 1024, or one column of the page when it is `stacked`. An odd last card takes the whole row unless `keepHalfWidth`
 *  is set, which keeps it half width to match other asset types (trailer Cleanliness). */
export function Section({ id, title, icon, children, keepHalfWidth = false }) {
    const { activeSection, isStacked, registerSection } = useContext(DetailViewContext)
    useEffect(() => {
        registerSection({ icon, id, title })
    }, [id, title, icon, registerSection])
    if (isStacked) {
        return (
            <section aria-label={title} className="flex min-w-0 flex-col gap-4">
                {children}
            </section>
        )
    }
    if (activeSection !== id) return null

    return (
        <div className="flex flex-col gap-3">
            <h2 className="m-0 font-heading text-[15px] font-semibold text-text-primary md:sr-only">{title}</h2>
            <div
                className={`flex flex-col gap-4 lg:flex-row lg:flex-wrap lg:[&>*]:basis-[calc(50%-0.5rem)] lg:[&>.col-span-full]:basis-full ${keepHalfWidth ? '' : 'lg:[&>*]:grow'}`}
            >
                {children}
            </div>
        </div>
    )
}

/** A child with its own label is a field and takes one column of at least 240px. Anything else, and
 *  a picker with a button beside it, takes the whole row so neither is cut short. */
const FIELD_GRID_CLASS =
    'grid grid-cols-[repeat(auto-fill,minmax(min(100%,240px),1fr))] items-start gap-4 p-4 [&>*]:min-w-0 [&_.form-group]:mb-0 [&_.form-group]:min-w-0 [&_.form-group]:overflow-visible [&>:has(.operator-select-container)]:col-span-full [&>:not(:has(>label))]:col-span-full'

export function Card({ title, children }) {
    return (
        <div className="min-w-0 overflow-hidden rounded-card border border-border-light bg-bg-primary">
            {title && (
                <h3 className="m-0 border-b border-border-light px-4 py-3 font-heading text-[15px] font-semibold text-text-primary">
                    {title}
                </h3>
            )}
            <div className={FIELD_GRID_CLASS}>{children}</div>
        </div>
    )
}

function BusyNote({ className, children }) {
    return (
        <div className={`flex flex-col items-center justify-center gap-3 ${className}`}>
            <div className="h-10 w-10 animate-dv-spin rounded-full border-[3px] border-border-light border-t-accent motion-reduce:animate-none"></div>
            <span className="text-[13px] font-medium text-text-secondary">{children}</span>
        </div>
    )
}

/** Full-screen page for editing one asset, person, plant or region: header, tabs, plant edit
 *  limits, transfer, delete, loading overlays, and the phone's bottom bar. `isStacked` puts every
 *  section on the page at once, two columns from 1024, in place of tabs. `summary` goes above them. */
function DetailViewSection({
    title,
    subtitle,
    icon,
    onClose,
    onBack,
    headerActions,
    children,
    isSaving = false,
    isStacked = false,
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
    onRegionTransfer = null,
    summary = null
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
                className={className}
                notFoundDescription={notFoundDescription}
                notFoundMessage={notFoundMessage}
                onBack={onBack}
                onClose={onClose}
            />
        )
    }
    return (
        <DetailViewContext.Provider value={{ activeSection, isStacked, registerSection, sections, setActiveSection }}>
            <div
                className={`${className} fixed bottom-[var(--bottombar-height,0px)] right-0 left-[var(--rail-width,0px)] top-[var(--topbar-height,0px)] z-shell flex flex-col bg-bg-secondary`}
                style={{ '--dv-accent': accent }}
            >
                {isSaving && <BusyNote className="absolute inset-0 z-nav bg-bg-primary/95">Saving changes...</BusyNote>}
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
                                        className="btn-secondary"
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
                    tabs={!isLoading && !isStacked && sections.length > 1 ? sections : null}
                    activeSection={activeSection}
                    setActiveSection={setActiveSection}
                />
                <div className="flex min-h-0 w-full flex-1 flex-col overflow-hidden">
                    {isLoading ? (
                        <BusyNote className="flex-1">{loadingMessage}</BusyNote>
                    ) : (
                        <>
                            <main className="min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden bg-bg-secondary px-4 py-4 md:px-6 md:py-6">
                                <div className="flex w-full animate-dv-fade-in flex-col gap-4">
                                    {summary}
                                    {isStacked ? (
                                        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
                                            {children}
                                        </div>
                                    ) : (
                                        children
                                    )}
                                </div>
                            </main>
                            {(!isStacked || footerActions) && (
                                <DetailViewMobileNav
                                    activeSection={activeSection}
                                    footerActions={footerActions}
                                    sections={isStacked ? [] : sections}
                                    setActiveSection={setActiveSection}
                                />
                            )}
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
export default DetailViewSection
