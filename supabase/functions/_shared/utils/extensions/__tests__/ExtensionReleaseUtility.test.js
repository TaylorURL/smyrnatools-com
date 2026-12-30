import { describe, expect, it } from 'vitest'

import { canDownloadExtension, pickLatestRelease } from '../ExtensionReleaseUtility.ts'

describe('canDownloadExtension', () => {
    it('refuses accounts that signed themselves up or were terminated', () => {
        expect(canDownloadExtension([])).toBe(false)
        expect(canDownloadExtension([''])).toBe(false)
        expect(canDownloadExtension(['Guest'])).toBe(false)
        expect(canDownloadExtension(['Plant Manager', 'Terminated'])).toBe(false)
    })

    it('lets in anyone with a working role', () => {
        expect(canDownloadExtension(['Dispatcher'])).toBe(true)
        expect(canDownloadExtension(['Guest', 'Plant Manager'])).toBe(true)
    })
})

describe('pickLatestRelease', () => {
    it('compares versions as numbers and ignores other files', () => {
        const names = ['Smyrna Tools 4.129.9.zip', 'Smyrna Tools 4.129.10.zip', 'Smyrna Tools 4.99.0.zip', 'zzz.zip']
        expect(pickLatestRelease(names.map((name) => ({ name })))?.name).toBe('Smyrna Tools 4.129.10.zip')
        expect(pickLatestRelease([{ name: '.emptyFolderPlaceholder' }])).toBeNull()
    })
})
