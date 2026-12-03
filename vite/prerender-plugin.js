import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

import Beasties from 'beasties'
import { createServer } from 'vite'

const ROOT_PLACEHOLDER = '<div id="root"></div>'
const HEAD_CLOSE_TAG = '</head>'

// Beasties stamps the element it treated as the document; the page does not
// need to carry that.
const CONTAINER_STAMP = ' data-beasties-container'

/** Puts the CSS the sign-in screen uses (plus theme, data-, aria- and font rules) in the page, so
 *  it paints without waiting; the full stylesheet loads without blocking. */
function inliner(outDir, base) {
    return new Beasties({
        allowRules: [/\[(data|aria)-/, /-mode\b/, /\.accent-/],
        inlineFonts: true,
        logLevel: 'silent',
        mergeStylesheets: false,
        path: outDir,
        preload: 'media',
        preloadFonts: false,
        pruneSource: false,
        reduceInlineStyles: false
    })
}

/** Starts the app code one frame after the first paint, so a slow phone shows the page first. It
 *  reports whether the code loaded, and skips the wait (with a timer backup) in hidden tabs. */
function paintFirst(head) {
    const entry = head.match(/<script type="module" crossorigin src="([^"]+)"><\/script>/)
    if (!entry) throw new Error('prerender: the built head carries no module entry')
    const [tag, src] = entry
    const preload = `<link rel="modulepreload" crossorigin href="${src}">`
    // A page kept open across a deploy may ask for code that is gone. If the import fails, the
    // shell's recovery reloads the page fresh.
    const source = `let started=false;
const start=()=>{if(!started){started=true;import(${JSON.stringify(src)}).then(()=>{window.__appBooted=true},()=>{window.__appLost=true;if(window.__recoverStaleShell)window.__recoverStaleShell()})}};
if(document.visibilityState==="visible")requestAnimationFrame(()=>requestAnimationFrame(start));
else start();
setTimeout(start,2000)`
    const boot = `<script type="module">${source.replace(/\n/g, '')}</script>`
    return head.replace(tag, `${preload}${boot}`)
}

/** Runs in the head: hides the pre-drawn sign-in screen unless this is a signed-out visit to `/`,
 *  and picks one of four background clips, which the app then reuses. */
function documentDecisions(clips) {
    const style = `<style>[data-front-door="off"] [data-prerendered]{display:none}</style>`
    const source = `(function(){
var signedIn=document.cookie.split(";").some(function(part){return part.trim().indexOf("smyrna_auth=1")===0});
if(location.pathname!=="/"||signedIn){document.documentElement.setAttribute("data-front-door","off");return}
var clips=${JSON.stringify(clips)};
window.__smyrnaBackgroundVideo=Math.floor(Math.random()*clips.length);
window.__smyrnaBackgroundClips=clips})()`
    return `${style}<script>${source.replace(/\n/g, '')}</script>`
}

/** Gives the video its clip one frame after the first paint, since loading it earlier delays that
 *  paint. Hidden tabs start at once, with a timer as backup, like the app code. */
const CLIP_HANDOFF = `<script>(function(){
var pick=window.__smyrnaBackgroundVideo,clips=window.__smyrnaBackgroundClips;
if(pick===undefined||!clips)return;
var el=document.querySelector("source[data-ambient-clip]");
if(!el||el.getAttribute("src"))return;
var started=false;
var start=function(){if(started)return;started=true;el.setAttribute("src",clips[pick]);if(el.parentNode&&el.parentNode.load)el.parentNode.load()};
if(document.visibilityState==="visible")requestAnimationFrame(function(){requestAnimationFrame(start)});
else start();
setTimeout(start,2000)})()</script>`.replace(/\n/g, '')

/** Drops the preload tags React adds (the head already has them) and marks the screen so the head
 *  can hide it on visits it doesn't fit. */
function prepareScreen(markup) {
    const screen = markup.replace(/^(?:<link\b[^>]*>|<meta\b[^>]*>|<title\b[\s\S]*?<\/title>)+/, '')
    const opening = screen.match(/^<([a-z]+)\b/)
    if (!opening) throw new Error('prerender: the rendered screen has no root element')
    return `${screen.slice(0, opening[0].length)} data-prerendered${screen.slice(opening[0].length)}`
}

/** Draws the sign-in screen into index.html at build time, using Vite's loader (no browser), so it
 *  runs in Vercel's build. */
export default function prerenderPlugin() {
    let outDir = 'build'
    let base = '/'
    return {
        apply: 'build',
        configResolved(config) {
            outDir = config.build.outDir
            base = config.base
        },
        name: 'smyrna-prerender',
        async closeBundle() {
            const file = join(outDir, 'index.html')
            const template = await readFile(file, 'utf8')
            const ssrServer = await createServer({
                appType: 'custom',
                logLevel: 'silent',
                server: { middlewareMode: true },
                // Use the router's ES module build, since the loader can't read its CommonJS
                // exports. The rail ships raw JSX, so Vite has to build it.
                ssr: {
                    noExternal: ['react-router', 'react-router-dom', '@taylorurl/split-rail'],
                    resolve: { conditions: ['module-sync', 'module', 'node', 'development|production'] }
                }
            })

            try {
                const { BACKGROUND_VIDEO_URLS, render } = await ssrServer.ssrLoadModule('/src/EntryServer.jsx')
                const head = paintFirst(template.slice(0, template.indexOf(HEAD_CLOSE_TAG)))
                const rendered = template
                    .replace(template.slice(0, template.indexOf(HEAD_CLOSE_TAG)), head)
                    .replace(HEAD_CLOSE_TAG, `${documentDecisions(BACKGROUND_VIDEO_URLS)}${HEAD_CLOSE_TAG}`)
                    .replace(ROOT_PLACEHOLDER, `<div id="root">${prepareScreen(render())}</div>${CLIP_HANDOFF}`)
                const document = (await inliner(outDir, base).process(rendered)).replace(CONTAINER_STAMP, '')
                await writeFile(file, document, 'utf8')
            } finally {
                await ssrServer.close()
            }
        }
    }
}
