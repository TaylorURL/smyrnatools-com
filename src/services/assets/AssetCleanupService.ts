import { UserService } from '../users/UserService'
import { hasNoOperator } from '../../utils/assets/BaseAssetUtility'
import ValidationUtility from '../../utils/validations/ValidationUtility'
import VerifiedUtility from '../../utils/verifications/VerifiedUtility'

/** An asset row with the fields these checks read; other columns vary by type. */
interface FleetItem {
    [column: string]: unknown
    assignedOperator?: string | number | null
    equipmentMake?: string
    equipmentModel?: string
    id: string
    make?: string
    model?: string
    status?: string
    tractorMake?: string
    tractorModel?: string
    tractorYear?: string | number
    trailerMake?: string
    trailerModel?: string
    trailerYear?: string | number
    truckNumber?: string
    truck_number?: string
    updatedAt: string
    updatedBy?: string | null
    updatedLast?: string | null
    vin?: string
    year?: string | number
    yearMade?: string | number
}

/** Roster entry an asset's assigned operator is matched against. */
interface RosterOperator {
    employeeId: string
}

/** Writes one asset's changes through the caller's own service, crediting the
 *  acting user. */
type UpdateItemFn = (id: string, updates: Record<string, unknown>, userId: string) => Promise<unknown>

/** Reads make, model or year, trying each asset type's column name. */
function getFieldValue(item: FleetItem, fieldType: 'make' | 'model' | 'year') {
    switch (fieldType) {
        case 'make':
            return item.make || item.equipmentMake || item.tractorMake || item.trailerMake
        case 'model':
            return item.model || item.equipmentModel || item.tractorModel || item.trailerModel
        case 'year':
            return item.year || item.yearMade || item.tractorYear || item.trailerYear
        default:
            return null
    }
}

/** Fixes asset rows that break the app's rules, using the caller's update function so history
 *  records it. Returns how many were fixed; one failure doesn't stop the rest. */
class AssetCleanupService {
    /** Clears a "0" operator, and sets Active assets with no operator to Spare. */
    static async cleanupNullOperators(
        items: FleetItem[] | null,
        updateItemFn: UpdateItemFn,
        getAllItemsFn: (() => Promise<FleetItem[]>) | null = null
    ) {
        const allItems = items || (getAllItemsFn ? await getAllItemsFn() : [])
        const itemsWithNullOperators = allItems.filter(
            (item) => item.assignedOperator === '0' || item.assignedOperator === 0
        )
        if (itemsWithNullOperators.length === 0) {
            return { fixed: 0, total: 0 }
        }
        const user = await UserService.getCurrentUser()
        const userId = user?.id || user
        if (!userId) {
            return {
                error: 'No user ID available',
                fixed: 0,
                total: itemsWithNullOperators.length
            }
        }
        const results = await Promise.allSettled(
            itemsWithNullOperators.map((item) =>
                updateItemFn(
                    item.id,
                    {
                        // The list may be old, so the server clears only an operator that is still "0".
                        onlyIfNoOperator: true,
                        assignedOperator: null,
                        ...(item.status === 'Active' && { status: 'Spare' })
                    },
                    userId
                )
            )
        )
        const fixed = results.filter((r) => r.status === 'fulfilled').length
        return {
            fixed,
            total: itemsWithNullOperators.length
        }
    }
    /** Un-verifies verified assets that no longer qualify, by moving `updatedLast` back a week
     *  (verified means a recent `updatedLast`). */
    static async verificationCheck(
        items: FleetItem[] | null,
        updateItemFn: UpdateItemFn,
        assetType = 'mixer',
        operators: RosterOperator[] = []
    ) {
        if (!items || items.length === 0) {
            return { fixed: 0, invalidItems: [], total: 0 }
        }
        const user = await UserService.getCurrentUser()
        const userId = user?.id || user
        if (!userId) {
            return {
                error: 'No user ID available',
                fixed: 0,
                invalidItems: [],
                total: 0
            }
        }
        const invalidItems = items.filter((item) => {
            if (!VerifiedUtility.isVerified(item.updatedLast, item.updatedAt, item.updatedBy)) {
                return false
            }
            return AssetCleanupService._getVerificationIssues(item, assetType, operators).length > 0
        })
        if (invalidItems.length === 0) {
            return { fixed: 0, invalidItems: [], total: 0 }
        }
        const results = await Promise.allSettled(
            invalidItems.map((item) => {
                const oneWeekAgo = new Date()
                oneWeekAgo.setDate(oneWeekAgo.getDate() - 7)
                return updateItemFn(
                    item.id,
                    {
                        updatedLast: oneWeekAgo.toISOString()
                    },
                    userId
                )
            })
        )
        const fixed = results.filter((r) => r.status === 'fulfilled').length
        return {
            fixed,
            invalidItems: invalidItems.map((item) => ({
                id: item.id,
                issues: AssetCleanupService._getVerificationIssues(item, assetType, operators),
                number: item.truckNumber || item.truck_number || 'Unknown'
            })),
            total: invalidItems.length
        }
    }
    /** Why an asset can't be verified, as messages; empty means it can. Equipment has no VIN, and
     *  only mixers and tractors need an operator on the roster. */
    static _getVerificationIssues(item: FleetItem, assetType: string, operators: RosterOperator[] = []) {
        const issues = []
        if (item.status === 'Retired') {
            issues.push('Retired assets cannot be verified')
        }
        if (assetType !== 'equipment') {
            const hasValidVIN = item.vin && ValidationUtility.isVIN(item.vin)
            if (!hasValidVIN) {
                issues.push('Invalid or missing VIN')
            }
        }
        if (!getFieldValue(item, 'make')) {
            issues.push('Missing Make')
        }
        if (!getFieldValue(item, 'model')) {
            issues.push('Missing Model')
        }
        if (!getFieldValue(item, 'year')) {
            issues.push('Missing Year')
        }
        if ((assetType === 'mixer' || assetType === 'tractor') && item.status === 'Active') {
            if (hasNoOperator(item)) {
                issues.push(`Missing or invalid operator for active ${assetType}`)
            } else if (operators && operators.length > 0) {
                const operatorExists = operators.some((op) => op.employeeId === item.assignedOperator)
                if (!operatorExists) {
                    issues.push('Assigned operator does not exist')
                }
            }
        }
        return issues
    }
}
export default AssetCleanupService
