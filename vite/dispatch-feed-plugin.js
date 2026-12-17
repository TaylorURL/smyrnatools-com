import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import JSZip from 'jszip'

const SOURCE_DIR = 'extensions/dispatch-feed'
const FOLDER_NAME = 'Smyrna Dispatch Feed'

/** Zips the Dispatch Feed Chrome extension into the build as `dispatch-feed.zip`, so the dispatch
 *  desk downloads it from the Dispatch page and loads the unzipped folder into Chrome. */
export default function dispatchFeedPlugin() {
    return {
        name: 'dispatch-feed-extension',
        apply: 'build',
        async generateBundle() {
            const zip = new JSZip()
            const folder = zip.folder(FOLDER_NAME)
            for (const name of readdirSync(SOURCE_DIR).sort()) {
                folder.file(name, readFileSync(join(SOURCE_DIR, name)), { date: new Date('2026-01-01T00:00:00Z') })
            }
            const source = await zip.generateAsync({ compression: 'DEFLATE', type: 'uint8array' })
            this.emitFile({ fileName: 'dispatch-feed.zip', source, type: 'asset' })
        }
    }
}
