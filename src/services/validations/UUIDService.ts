import APIService from '../network/APIService'

const USER_UTILITY_FUNCTION = '/user-utility'

async function generateUUID(): Promise<string> {
    const { res, json } = await APIService.post(`${USER_UTILITY_FUNCTION}/generate-uuid`)
    return res.ok && json.uuid ? (json.uuid as string) : ''
}

async function isValidUUID(uuid: string): Promise<boolean> {
    const { res, json } = await APIService.post(`${USER_UTILITY_FUNCTION}/validate-uuid`, { uuid })
    return res.ok && typeof json.isValid === 'boolean' ? json.isValid : false
}

async function safeUUID(uuid: string): Promise<string | null> {
    const { res, json } = await APIService.post(`${USER_UTILITY_FUNCTION}/safe-uuid`, { uuid })
    return res.ok ? (json.safeUuid as string) : null
}

export const UUIDService = {
    generateUUID,
    isValidUUID,
    safeUUID
}
