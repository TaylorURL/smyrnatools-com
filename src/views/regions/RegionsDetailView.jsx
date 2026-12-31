import React, { useEffect, useState } from 'react'

import DialogListRow from '../../components/dialogs/DialogListRow'
import DialogSearchField from '../../components/dialogs/DialogSearchField'
import { PlantChip, PlantRowCode, PlantRowGrid, PlantRowsEmpty } from '../../components/plants/PlantCodeList'
import RecordFooterActions from '../../components/sections/detail-view/RecordFooterActions'
import DetailViewSection from '../../components/sections/DetailViewSection'
import { DETAIL_SELECT_CLS } from '../../constants/sections/DetailFormConstants'
import { PlantService } from '../../services/plants/PlantService'
import { mergeListEdits } from '../../utils/lists/ListEditsUtility'

/** One district: its plants as chips, and a select that adds another of the region's plants. */
function DistrictBox({ name, onAdd, onRemove, otherCodes, plantCodes, plantNameOf }) {
    return (
        <div className="rounded-card border border-border-light">
            <div className="flex items-center justify-between gap-3 border-b border-border-light px-4 py-3">
                <span className="min-w-0 break-words text-[13px] font-medium text-text-primary">{name}</span>
                <span className="shrink-0 text-xs tabular-nums text-text-secondary">
                    {plantCodes.length} plant{plantCodes.length !== 1 ? 's' : ''}
                </span>
            </div>
            <div className="flex flex-col gap-3 p-4">
                {plantCodes.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                        {plantCodes.map((code) => (
                            <PlantChip
                                key={code}
                                code={code}
                                name={plantNameOf(code)}
                                onRemove={() => onRemove(code)}
                                removeLabel={`Remove ${code} from ${name}`}
                            />
                        ))}
                    </div>
                )}
                {otherCodes.length > 0 && (
                    <select
                        className={DETAIL_SELECT_CLS}
                        aria-label={`Add plant to ${name}`}
                        value=""
                        onChange={(e) => {
                            if (e.target.value) onAdd(e.target.value)
                        }}
                    >
                        <option value="">Add plant to {name}...</option>
                        {otherCodes.map((code) => (
                            <option key={code} value={code}>
                                ({code}) {plantNameOf(code) || ''}
                            </option>
                        ))}
                    </select>
                )}
            </div>
        </div>
    )
}

const getDistrictsByPlant = (plants) =>
    Object.fromEntries(
        plants
            .filter((p) => Array.isArray(p.districts) && p.districts.length)
            .map((p) => [p.plant_code || p.plantCode, p.districts])
    )

/** `onDelete` gets the region code after deletion; `onUpdate` gets the code and the new name after a save. */
function RegionsDetailView({ region, onClose, onDelete, onUpdate }) {
    const [regionName, setRegionName] = useState(region.region_name || region.regionName || '')
    const [regionType, setRegionType] = useState(region.type || region.region_type || '')
    const [loadedDetails, setLoadedDetails] = useState({ name: regionName, type: regionType })
    // Null until the region's plants have loaded, and still null when that failed.
    const [loadedPlants, setLoadedPlants] = useState(null)
    const [plantCodes, setPlantCodes] = useState([])
    const [plantDistricts, setPlantDistricts] = useState({})
    const [allPlants, setAllPlants] = useState([])
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [message, setMessage] = useState('')
    const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false)
    const [plantQuery, setPlantQuery] = useState('')
    const [newDistrictName, setNewDistrictName] = useState('')
    const [districtNames, setDistrictNames] = useState([])
    const regionCode = region.region_code || region.regionCode
    useEffect(() => {
        setLoading(true)
        async function fetchPlants() {
            let normalizedAll = []
            let regionPlants
            try {
                const rawPlants = await PlantService.fetchAllPlants()
                const arr = Array.isArray(rawPlants) ? rawPlants : []
                const tmp = arr
                    .map((p) => {
                        const code = String(p.plant_code ?? p.plantCode ?? '').trim()
                        const name = String(p.plant_name ?? p.plantName ?? '').trim()
                        return code && name ? { plant_code: code, plant_name: name } : null
                    })
                    .filter(Boolean)
                const seen = new Set()
                normalizedAll = tmp.filter((p) => {
                    if (seen.has(p.plant_code)) return false
                    seen.add(p.plant_code)
                    return true
                })
            } catch {
                normalizedAll = []
            }
            try {
                regionPlants = await PlantService.loadRegionPlants(regionCode)
            } catch {
                regionPlants = null
            }
            setAllPlants(normalizedAll)
            const validPlants = Array.isArray(regionPlants) ? regionPlants : []
            const codes = validPlants
                .map((p) => p.plant_code || p.plantCode)
                .filter((code) => !!code && normalizedAll.some((ap) => ap.plant_code === code))
            const districts = getDistrictsByPlant(validPlants)
            setLoadedPlants(regionPlants ? { codes, districts } : null)
            setPlantCodes(codes)
            setPlantDistricts(districts)
            setDistrictNames([...new Set(Object.values(districts).flat())])
            setPlantQuery('')
            setLoading(false)
        }
        fetchPlants()
    }, [region, regionCode])
    /** The region as it is now with this page's edits on top. The update replaces the whole region, so the page's own
     *  copy would undo newer changes. Throws when the region's plants never loaded, since saving would remove them all. */
    const getRegionToSave = async () => {
        const [regions, currentPlants] = await Promise.all([
            PlantService.fetchRegions().catch(() => []),
            PlantService.loadRegionPlants(regionCode).catch(() => null)
        ])
        const current = regions.find((r) => r.regionCode === regionCode)
        if (!currentPlants && !loadedPlants) throw new Error('The plants in this region could not be loaded')
        const loaded = loadedPlants ?? { codes: [], districts: {} }
        const saved = currentPlants
            ? { codes: currentPlants.map((p) => p.plantCode), districts: getDistrictsByPlant(currentPlants) }
            : loaded
        const codes = mergeListEdits(saved.codes, loaded.codes, plantCodes)
        const districts = {}
        codes.forEach((code) => {
            const names = mergeListEdits(
                saved.districts[code] || [],
                loaded.districts[code] || [],
                plantDistricts[code] || []
            )
            if (names.length) districts[code] = names
        })
        return {
            codes,
            districts,
            name: regionName === loadedDetails.name && current ? current.regionName : regionName,
            type: regionType === loadedDetails.type && current ? current.type || '' : regionType
        }
    }
    const handleSave = async () => {
        setSaving(true)
        setMessage('')
        try {
            const next = await getRegionToSave()
            await PlantService.updateRegion(regionCode, next.name, next.codes, next.type, next.districts)
            setLoadedDetails({ name: next.name, type: next.type })
            setLoadedPlants({ codes: next.codes, districts: next.districts })
            // Something changed while the save ran stays, and counts as a new edit.
            const unlessEdited = (sent, saved) => (shown) => (shown === sent ? saved : shown)
            setRegionName(unlessEdited(regionName, next.name))
            setRegionType(unlessEdited(regionType, next.type))
            setPlantCodes(unlessEdited(plantCodes, next.codes))
            setPlantDistricts(unlessEdited(plantDistricts, next.districts))
            setDistrictNames((prev) => [...new Set([...prev, ...Object.values(next.districts).flat()])])
            setMessage('Changes saved')
            if (onUpdate) onUpdate(regionCode, next.name)
            setTimeout(() => setMessage(''), 2000)
        } catch {
            setMessage('Error saving changes')
            setTimeout(() => setMessage(''), 2000)
        } finally {
            setSaving(false)
        }
    }
    const handleDelete = async () => {
        try {
            await PlantService.deleteRegion(regionCode)
            if (onDelete) onDelete(regionCode)
            else onClose()
        } catch {
            setMessage('Failed to delete region')
            setTimeout(() => setMessage(''), 2000)
        }
    }
    const visiblePlants = Array.isArray(allPlants) ? allPlants : []
    const filteredPlants = visiblePlants.filter((p) => {
        const q = plantQuery.trim().toLowerCase()
        if (!q) return true
        return p.plant_code.toLowerCase().includes(q) || (p.plant_name || '').toLowerCase().includes(q)
    })
    const togglePlant = (code) => {
        setPlantCodes((prev) => (prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]))
    }
    const selectAllFiltered = () => {
        if (!filteredPlants.length) return
        const codes = filteredPlants.map((p) => p.plant_code)
        setPlantCodes((prev) => Array.from(new Set([...prev, ...codes])))
    }
    const clearAllSelected = () => {
        setPlantCodes([])
        setPlantDistricts({})
        setDistrictNames([])
    }
    const removeChip = (code) => {
        setPlantCodes((prev) => prev.filter((c) => c !== code))
        setPlantDistricts((prev) => {
            const next = { ...prev }
            delete next[code]
            return next
        })
    }
    const allDistrictNames = [...new Set([...districtNames, ...Object.values(plantDistricts).flat()])]
    const addDistrictToPlant = (plantCode, districtName) => {
        if (!districtName?.trim()) return
        setPlantDistricts((prev) => {
            const current = prev[plantCode] || []
            if (current.includes(districtName.trim())) return prev
            return { ...prev, [plantCode]: [...current, districtName.trim()] }
        })
    }
    const removeDistrictFromPlant = (plantCode, districtName) => {
        setPlantDistricts((prev) => {
            const current = (prev[plantCode] || []).filter((d) => d !== districtName)
            if (!current.length) {
                const next = { ...prev }
                delete next[plantCode]
                return next
            }
            return { ...prev, [plantCode]: current }
        })
    }
    const addNewDistrict = () => {
        const name = newDistrictName.trim()
        if (!name || allDistrictNames.includes(name)) return
        setDistrictNames((prev) => [...prev, name])
        setNewDistrictName('')
    }
    const plantNameOf = (code) => visiblePlants.find((p) => p.plant_code === code)?.plant_name
    const noPlantsAvailable = !loading && visiblePlants.length === 0
    return (
        <DetailViewSection
            title={regionName || 'Region Details'}
            subtitle={regionCode}
            icon="fas fa-map-marker-alt"
            onClose={onClose}
            onBack={onClose}
            isSaving={saving}
            message={message}
            isLoading={loading}
            loadingMessage="Loading region details..."
            footerActions={
                <RecordFooterActions
                    canDelete
                    canSave
                    disabled={saving || loading}
                    isSaving={saving}
                    onDelete={() => setShowDeleteConfirmation(true)}
                    onSave={handleSave}
                />
            }
            showDeleteConfirmation={showDeleteConfirmation}
            onDeleteConfirm={handleDelete}
            onDeleteCancel={() => setShowDeleteConfirmation(false)}
            deleteTitle="Delete Region"
            deleteMessage={`Are you sure you want to delete region ${regionCode}? This action cannot be undone.`}
        >
            <DetailViewSection.Section id="info" title="Region Information" icon="fas fa-map-marker-alt">
                <DetailViewSection.Card title="Basic Information" icon="fas fa-id-card">
                    <div className="form-group">
                        <label htmlFor="region-code">Region Code</label>
                        <input id="region-code" type="text" className="form-control" value={regionCode} disabled />
                    </div>
                    <div className="form-group">
                        <label htmlFor="region-name">Region Name</label>
                        <input
                            id="region-name"
                            type="text"
                            className="form-control"
                            value={regionName}
                            onChange={(e) => setRegionName(e.target.value)}
                        />
                    </div>
                    <div className="form-group">
                        <label htmlFor="region-type">Type</label>
                        <select
                            id="region-type"
                            className={DETAIL_SELECT_CLS}
                            value={regionType}
                            onChange={(e) => setRegionType(e.target.value)}
                        >
                            <option value="" disabled>
                                Select Type
                            </option>
                            <option value="Concrete">Concrete</option>
                            <option value="Aggregate">Aggregate</option>
                            <option value="Office">Office</option>
                        </select>
                    </div>
                </DetailViewSection.Card>
            </DetailViewSection.Section>
            <DetailViewSection.Section id="plants" title="Assigned Plants" icon="fas fa-industry">
                <DetailViewSection.Card title={`Plants (${plantCodes.length} selected)`} icon="fas fa-sitemap">
                    {noPlantsAvailable ? (
                        <p className="m-0 py-4 text-center text-sm text-text-secondary">
                            No plants available. Please add plants to the system.
                        </p>
                    ) : (
                        <div className="flex flex-col gap-4">
                            {plantCodes.length > 0 && (
                                <div className="flex flex-wrap gap-2">
                                    {plantCodes.map((code) => (
                                        <PlantChip
                                            key={code}
                                            code={code}
                                            name={plantNameOf(code)}
                                            onRemove={() => removeChip(code)}
                                            removeLabel={`Remove ${code}`}
                                        />
                                    ))}
                                    <button type="button" className="btn-secondary" onClick={clearAllSelected}>
                                        Clear All
                                    </button>
                                </div>
                            )}
                            <div className="flex flex-wrap items-center gap-2">
                                <DialogSearchField
                                    type="search"
                                    className="w-full sm:w-80"
                                    clearLabel="Clear plant search"
                                    label="Search plants"
                                    placeholder="Search by code or name"
                                    value={plantQuery}
                                    onChange={setPlantQuery}
                                />
                                <button
                                    type="button"
                                    className="btn-secondary"
                                    onClick={selectAllFiltered}
                                    disabled={!filteredPlants.length}
                                >
                                    Select All
                                </button>
                                <span className="whitespace-nowrap text-xs tabular-nums text-text-secondary">
                                    {filteredPlants.length} results
                                </span>
                            </div>
                            {filteredPlants.length ? (
                                <PlantRowGrid role="listbox" aria-label="All plants" aria-multiselectable="true">
                                    {filteredPlants.map((p) => {
                                        const isSelected = plantCodes.includes(p.plant_code)
                                        return (
                                            <DialogListRow
                                                key={p.plant_code}
                                                role="option"
                                                current={isSelected}
                                                onClick={() => togglePlant(p.plant_code)}
                                                leading={
                                                    <>
                                                        <input
                                                            type="checkbox"
                                                            checked={isSelected}
                                                            readOnly
                                                            tabIndex={-1}
                                                            aria-hidden="true"
                                                            className="pointer-events-none h-4 w-4 shrink-0 accent-accent"
                                                        />
                                                        <PlantRowCode code={p.plant_code} />
                                                    </>
                                                }
                                                title={p.plant_name}
                                            />
                                        )
                                    })}
                                </PlantRowGrid>
                            ) : (
                                <PlantRowsEmpty>No matches</PlantRowsEmpty>
                            )}
                        </div>
                    )}
                </DetailViewSection.Card>
            </DetailViewSection.Section>
            {plantCodes.length > 0 && (
                <DetailViewSection.Section id="districts" title="Districts" icon="fas fa-layer-group">
                    <DetailViewSection.Card title={`Districts (${allDistrictNames.length})`} icon="fas fa-object-group">
                        <div className="flex gap-2">
                            <input
                                type="text"
                                className="form-control min-w-0 flex-1 sm:max-w-80"
                                placeholder="New district name..."
                                aria-label="New district name"
                                value={newDistrictName}
                                onChange={(e) => setNewDistrictName(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault()
                                        addNewDistrict()
                                    }
                                }}
                            />
                            <button
                                type="button"
                                className="btn-secondary"
                                onClick={addNewDistrict}
                                disabled={!newDistrictName.trim() || allDistrictNames.includes(newDistrictName.trim())}
                            >
                                <i className="fas fa-plus text-[12px]" aria-hidden="true" />
                                Add District
                            </button>
                        </div>
                        {allDistrictNames.length === 0 ? (
                            <p className="m-0 py-4 text-center text-sm text-text-secondary">
                                No districts defined. Add a district to group plants.
                            </p>
                        ) : (
                            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,360px),1fr))] gap-4">
                                {allDistrictNames.sort().map((districtName) => (
                                    <DistrictBox
                                        key={districtName}
                                        name={districtName}
                                        plantCodes={plantCodes.filter((code) =>
                                            plantDistricts[code]?.includes(districtName)
                                        )}
                                        otherCodes={plantCodes.filter(
                                            (code) => !plantDistricts[code]?.includes(districtName)
                                        )}
                                        plantNameOf={plantNameOf}
                                        onAdd={(code) => addDistrictToPlant(code, districtName)}
                                        onRemove={(code) => removeDistrictFromPlant(code, districtName)}
                                    />
                                ))}
                            </div>
                        )}
                    </DetailViewSection.Card>
                </DetailViewSection.Section>
            )}
        </DetailViewSection>
    )
}
export default RegionsDetailView
