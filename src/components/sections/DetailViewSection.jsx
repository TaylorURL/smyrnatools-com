/* eslint-disable react/forbid-dom-props */
import React, { useContext, useEffect, useState } from 'react'

import { DEFAULT_ACCENT_COLOR } from '../../constants/themes/ThemeConstants'
import { DetailViewContext } from '../../context/sections/DetailViewContext'
import { useIsMobile } from '../../hooks/devices/useIsMobile'
import { usePlantPermissions } from '../../hooks/plants/usePlantPermissions'
import { usePreferences } from '../../hooks/preferences/usePreferences'
import { useRegionTransfer } from '../../hooks/regions/useRegionTransfer'
import DetailViewDeleteModal from './detail-view/DetailViewDeleteModal'
import DetailViewHeader from './detail-view/DetailViewHeader'
import DetailViewMessagePortal from './detail-view/DetailViewMessagePortal'
import DetailViewMobileNav from './detail-view/DetailViewMobileNav'
import DetailViewNotFound from './detail-view/DetailViewNotFound'
import DetailViewTransferModal from './detail-view/DetailViewTransferModal'

const sectionElementId = (id) => `record-section-${id}`

/** One tab of cards, or one part of the page when the record shows all its sections at once. A tab is two across from 1024: an odd last card takes the whole row unless `keepHalfWidth`
 *  is set, which keeps it half width to match other asset types (trailer Cleanliness). */
export function Section({ id, title, icon, children, keepHalfWidth = false }) {
    const { activeSection, isOnePage, registerSection } = useContext(DetailViewContext)
    useEffect(() => {
        registerSection({ icon, id, title })
    }, [id, title, icon, registerSection])
    if (isOnePage) {
        return (
            <section
                id={sectionElementId(id)}
                aria-labelledby={`${sectionElementId(id)}-title`}
                tabIndex={-1}
                className="min-w-0 scroll-mt-4 divide-y divide-border-light overflow-hidden rounded-card border border-border-light bg-bg-primary outline-none"
            >
                <h2
                    id={`${sectionElementId(id)}-title`}
                    className="m-0 bg-bg-tertiary px-4 py-2 font-heading text-[15px] font-semibold text-text-primary"
                >
                    {title}
                </h2>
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

/** The same grid in a record that shows everything on one page: narrower columns and no padding. */
const DENSE_GRID_CLASS =
    'grid grid-cols-[repeat(auto-fill,minmax(min(100%,170px),1fr))] items-start gap-x-4 gap-y-3 [&>*]:min-w-0 [&_.form-group]:mb-0 [&_.form-group]:min-w-0 [&_.form-group]:overflow-visible [&>:has(.operator-select-container)]:col-span-full [&>:not(:has(>label))]:col-span-full [&>:only-child]:col-span-full'

export function Card({ title, children }) {
    const { isOnePage } = useContext(DetailViewContext)
    if (isOnePage) {
        return (
            <div className="min-w-0 px-4 py-3">
                {title && <h3 className="m-0 mb-2 text-[13px] font-semibold text-text-primary">{title}</h3>}
                <div className={DENSE_GRID_CLASS}>{children}</div>
            </div>
        )
    }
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
 *  limits, transfer, delete, loading overlays, and the phone's bottom bar. With `summary`, the
 *  record's state, every section shows on one page, the first in a column of its own. */
function DetailViewSection({
    title,
    subtitle,
    summary = null,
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
    const isMobile = useIsMobile()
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
    const isOnePage = Boolean(summary)
    const selectSection = (id) => {
        if (!isOnePage) {
            setActiveSection(id)
            return
        }
        const section = document.getElementById(sectionElementId(id))
        section?.scrollIntoView({ block: 'start' })
        section?.focus({ preventScroll: true })
    }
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
    // On a phone the band is too tall to stay put, so it scrolls away with the page.
    const isHeaderInPage = isOnePage && isMobile && !isLoading
    const header = (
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
            tabs={!isLoading && sections.length > 1 ? sections : null}
            activeSection={activeSection}
            summary={isLoading ? null : summary}
            setActiveSection={selectSection}
        />
    )
    return (
        <DetailViewContext.Provider value={{ activeSection, isOnePage, registerSection, sections, setActiveSection }}>
            <div
                className={`${className} fixed bottom-0 right-0 left-[var(--rail-width,0px)] top-[var(--topbar-height,0px)] z-shell flex flex-col bg-bg-secondary`}
                style={{ '--dv-accent': accent }}
            >
                {isSaving && <BusyNote className="absolute inset-0 z-nav bg-bg-primary/95">Saving changes...</BusyNote>}
                {!isHeaderInPage && header}
                <div className="flex min-h-0 w-full flex-1 flex-col overflow-hidden">
                    {isLoading ? (
                        <BusyNote className="flex-1">{loadingMessage}</BusyNote>
                    ) : (
                        <>
                            <main className="min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden bg-bg-secondary px-4 py-4 md:px-6 md:py-6">
                                {isHeaderInPage && <div className="-mx-4 -mt-4">{header}</div>}
                                <div className="w-full animate-dv-fade-in motion-reduce:animate-none">
                                    {isOnePage ? (
                                        <div className="grid grid-cols-1 items-start gap-4 max-md:mt-4 lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:[&>:first-child]:row-span-2">
                                            {children}
                                        </div>
                                    ) : (
                                        children
                                    )}
                                </div>
                            </main>
                            <DetailViewMobileNav
                                activeSection={isOnePage ? null : activeSection}
                                footerActions={footerActions}
                                sections={sections}
                                setActiveSection={selectSection}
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
