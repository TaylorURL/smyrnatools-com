/** Samsara's code for a plant: five-digit codes match as they are; a three-digit 4xx code is
 *  140 plus its last two digits (403 Baytown is 14003). */
function samsaraCode(plantCode: string): string | null {
    const code = String(plantCode || '').trim()
    if (/^\d{5}$/.test(code)) return code
    if (/^\d{3}$/.test(code)) return `140${code.slice(1)}`
    return null
}

/** Each plant's code in Smyrna Tools by its Samsara code, the codes it shares a yard with included. */
export function plantsBySamsaraCode(plants: any[] | null): Map<string, string> {
    const byCode = new Map<string, string>()
    for (const plant of plants ?? []) {
        for (const code of [plant.plant_code, ...(plant.colocated_alias_codes ?? [])]) {
            const sc = samsaraCode(code)
            if (sc && !byCode.has(sc)) byCode.set(sc, plant.plant_code)
        }
    }
    return byCode
}

/** The Smyrna Tools plant for a plant code as AUJS orders write it, a code it shares a yard with included. */
export function plantOfCode(code: string | undefined, bySamsaraCode: Map<string, string>): string | null {
    return bySamsaraCode.get(samsaraCode(code ?? '') ?? '') ?? null
}

export function digitsOf(value: string): string {
    return String(value || '').replace(/\D/g, '')
}

/** A truck's number without the leading 9 Samsara writes on some West Texas units (VUL95478 is 5478). */
export function truckNumber(name: string): string {
    const digits = digitsOf(name)
    return digits.length === 5 && digits.startsWith('9') ? digits.slice(1) : digits
}

/** Finds the Smyrna Tools mixer for a Samsara vehicle name. Samsara prefixes units (BAY35, TX176,
 *  MM8160) and writes some West Texas units with a leading 9 (VUL95478 for 5478). A name with
 *  letters after its number (13ARM) belongs to another fleet and never matches. */
export function matchMixer(name: string, mixersByNumber: Map<string, string>): string | null {
    if (!/^[A-Za-z-]*\d+$/.test(String(name || '').trim())) return null
    const digits = digitsOf(name)
    if (!digits) return null
    if (mixersByNumber.has(digits)) return mixersByNumber.get(digits)!
    if (digits.length === 5 && digits.startsWith('9') && mixersByNumber.has(digits.slice(1))) {
        return mixersByNumber.get(digits.slice(1))!
    }
    return null
}
