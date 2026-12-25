import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const SCRIPT_DIR = 'scripts/vite/page'
const MARKER = /^ *\/\* page script: (\w+\.js) \*\//gm

/** Puts the page's own scripts back in index.html where its markers name them. They stay inline,
 *  since they must run before any file loads. A marker whose file is missing fails the build. */
export default function pageScriptPlugin() {
    return {
        name: 'page-scripts',
        transformIndexHtml: {
            order: 'pre',
            handler: (html) =>
                html.replace(MARKER, (_marker, name) => readFileSync(join(SCRIPT_DIR, name), 'utf8').trimEnd())
        }
    }
}
