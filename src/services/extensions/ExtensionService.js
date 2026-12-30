import APIUtility from '../../utils/network/APIUtility'

const DOWNLOAD_TIMEOUT_MS = 120_000

/** The browser extension's newest release. The server checks the session on both calls, so the zip
 *  has no address that works signed out. */
export const ExtensionService = {
    async download() {
        const { blob, res } = await APIUtility.post(
            '/extension-service/download',
            {},
            { asBlob: true, timeout: DOWNLOAD_TIMEOUT_MS }
        )
        if (!res.ok || !blob) throw new Error('The extension could not be downloaded.')
        return blob
    },
    async fetchLatest() {
        const { json, res } = await APIUtility.post('/extension-service/latest')
        if (!res.ok || !json?.version) throw new Error('The latest extension could not be loaded.')
        return json
    }
}
