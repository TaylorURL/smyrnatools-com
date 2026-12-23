import { MIXER_SHOP_STATUS_OPTIONS } from '../../constants/mixers/MixerDetailConstants'
import { getStatusDays } from '../assets/AssetStatusUtility'

/** A mixer's status, or its shop stage while it is in the shop. */
export const getMixerStatus = (mixer) =>
    mixer.status === 'In Shop'
        ? (MIXER_SHOP_STATUS_OPTIONS.find(({ value }) => value === mixer.shopStatus)?.label ?? 'At Shop')
        : mixer.status

const byText = (a, b) => String(a || '').localeCompare(String(b || ''), undefined, { numeric: true })
const byPlant = (a, b) => byText(a.assignedPlant, b.assignedPlant) || byText(a.truckNumber, b.truckNumber)
const byDays = (a, b) => (getStatusDays(b) ?? 0) - (getStatusDays(a) ?? 0)

/** Splits mixers into the groups the list shows, the ones that need something first: in the shop by
 *  stage, active with no driver, not verified this week, then the rest by plant. A mixer is in the
 *  first group it fits, and a group that leaves some of its kind to an earlier one has `outOf`, how many
 *  there are in all. With `isSorted` the order of `mixers` is kept inside each group. */
export function groupMixers(mixers, { isSorted, plants }) {
    const isKept = (mixer) => mixer.status !== 'Retired'
    const isUnverified = (mixer) => isKept(mixer) && !mixer.isVerified?.()
    const groups = new Map(
        [
            ...MIXER_SHOP_STATUS_OPTIONS.map(({ label }) => ({ key: label, label, order: byDays, status: label })),
            { key: 'No Driver', label: 'No Driver', order: byPlant, status: 'Down In Yard' },
            {
                key: 'Not Verified',
                label: 'Not Verified',
                order: byPlant,
                outOf: mixers.filter(isUnverified).length,
                status: 'Waiting For Shop'
            }
        ].map((group) => [group.key, { ...group, items: [] }])
    )
    const codes = [...new Set(mixers.map((mixer) => mixer.assignedPlant || ''))].sort(byText)
    codes.forEach((code) => {
        const plant = plants.find((p) => (p.plantCode || p.plant_code) === code)
        const name = plant?.plantName || plant?.plant_name || ''
        groups.set(`plant-${code}`, {
            items: [],
            key: `plant-${code}`,
            label: `${code} ${name}`.trim() || 'No Plant',
            order: byPlant,
            outOf: mixers.filter((mixer) => isKept(mixer) && (mixer.assignedPlant || '') === code).length
        })
    })
    groups.set('Retired', { items: [], key: 'Retired', label: 'Retired', order: byPlant, status: 'Retired' })

    mixers.forEach((mixer) => {
        const key =
            mixer.status === 'Retired' || mixer.status === 'In Shop'
                ? getMixerStatus(mixer)
                : mixer.status === 'Active' && !mixer.assignedOperator
                  ? 'No Driver'
                  : mixer.isVerified?.()
                    ? `plant-${mixer.assignedPlant || ''}`
                    : 'Not Verified'
        groups.get(key).items.push(mixer)
    })
    const filled = [...groups.values()].filter(({ items }) => items.length > 0)
    if (!isSorted) filled.forEach(({ items, order }) => items.sort(order))
    return filled
}
