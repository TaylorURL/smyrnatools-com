import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

import EmptyState from '../../components/layout/EmptyState'
import { MATERIAL_LOGISTICS_PAGES } from '../../constants/navigation/NavigationConstants'
import { isDarkLikeTheme, normalizeThemeMode } from '../../constants/themes/ThemeConstants'
import { usePreferences } from '../../hooks/preferences/usePreferences'
import { ensureFreshJwt } from '../../services/auth/SessionService'
import { Database } from '../../services/database/DatabaseService'

const DATABASE_URL = import.meta.env.REACT_APP_SUPABASE_URL
const DATABASE_KEY = import.meta.env.REACT_APP_SUPABASE_ANON_KEY
const HOOKS = {
    page: '__materialLogisticsPage',
    reload: '__materialLogisticsReload',
    token: '__materialLogisticsToken'
}
const THEME_STYLE_ID = 'smyrna-theme'

/** JSON that is safe inside a <script> element. */
const toScript = (value) => JSON.stringify(value).replace(/</g, '\\u003c')

/** "#1e3a5f" or "rgb(30, 58, 95)" as the "H S% L%" triple the page's colour tokens take. The triple holds
 *  no transparency, so a see-through colour is given as it looks over `backdrop`. */
function toHslTriple(color, backdrop) {
    const probe = document.createElement('span')
    document.body.appendChild(probe)
    const channels = (value) => {
        probe.style.color = value
        return (getComputedStyle(probe).color.match(/[\d.]+/g) || [0, 0, 0]).map(Number)
    }
    const [red, green, blue, alpha = 1] = channels(color)
    const under = channels(backdrop)
    probe.remove()
    const [r, g, b] = [red, green, blue].map((n, i) => (n * alpha + under[i] * (1 - alpha)) / 255)
    const max = Math.max(r, g, b)
    const min = Math.min(r, g, b)
    const light = (max + min) / 2
    const delta = max - min
    let hue = 0
    let sat = 0
    if (delta) {
        sat = delta / (1 - Math.abs(2 * light - 1))
        if (max === r) hue = ((g - b) / delta) % 6
        else if (max === g) hue = (b - r) / delta + 2
        else hue = (r - g) / delta + 4
        hue = Math.round(hue * 60 + 360) % 360
    }
    return `${hue} ${(sat * 100).toFixed(1)}% ${(light * 100).toFixed(1)}%`
}

/** The page's colour tokens set from the Smyrna Tools theme in use, and its fonts swapped for IBM Plex. */
function smyrnaThemeCss() {
    const root = getComputedStyle(document.documentElement)
    const value = (name) => root.getPropertyValue(name).trim()
    const token = (name) => toHslTriple(value(name), value('--bg-primary'))
    const tokens = {
        accent: token('--bg-hover'),
        background: token('--bg-secondary'),
        border: token('--border-light'),
        card: token('--bg-primary'),
        'card-foreground': token('--text-primary'),
        foreground: token('--text-primary'),
        glass: token('--bg-primary'),
        input: token('--border-medium'),
        muted: token('--bg-tertiary'),
        'muted-foreground': token('--text-secondary'),
        popover: token('--bg-primary'),
        primary: token('--accent'),
        'primary-foreground': '0 0% 100%',
        ring: token('--accent'),
        sidebar: token('--bg-primary')
    }
    const vars = Object.entries(tokens)
        .map(([name, value]) => `--${name}:${value}`)
        .join(';')
    // The page asks for Geist; the same faces are declared again under that name, pointing at Smyrna Tools' Plex files.
    const faces = []
    for (const sheet of Array.from(document.styleSheets)) {
        let rules = []
        try {
            rules = Array.from(sheet.cssRules || [])
        } catch {
            continue
        }
        for (const rule of rules) {
            if (rule.type !== CSSRule.FONT_FACE_RULE) continue
            const text = rule.cssText
            if (/'IBM Plex Sans'|"IBM Plex Sans"/.test(text))
                faces.push(text.replace(/(['"])IBM Plex Sans\1/, "'Geist'"))
            if (/'IBM Plex Mono'|"IBM Plex Mono"/.test(text))
                faces.push(text.replace(/(['"])IBM Plex Mono\1/, "'Geist Mono'"))
        }
    }
    return `${faces.join('')}:root,:root[data-theme]{${vars}}`
}

/** The release page with this session's database access, its map files and the Smyrna Tools theme. */
function buildPage(html, files, page, dark) {
    const boot =
        '<script>' +
        `window.ML_CONFIG={url:${toScript(DATABASE_URL)},anon:${toScript(DATABASE_KEY)},hosted:true,page:${toScript(page)},` +
        `token:()=>window.parent.${HOOKS.token}(),reload:()=>window.parent.${HOOKS.reload}(),onPage:(key)=>window.parent.${HOOKS.page}(key)};` +
        `(()=>{const files=${toScript(files)},send=window.fetch.bind(window);` +
        "window.fetch=(url,options)=>typeof url==='string'&&files[url]?Promise.resolve(new Response(JSON.stringify(files[url]),{headers:{'Content-Type':'application/json'}})):send(url,options)})()" +
        '</script>'
    // Last in the document, so it wins over the page's own token rules.
    const theme = `<style id="${THEME_STYLE_ID}">${smyrnaThemeCss()}</style>`
    const out = html
        .replace(/<link[^>]+fonts\.googleapis\.com[^>]*>/gi, '')
        .replace(/<html([^>]*)>/i, `<html$1 data-theme="${dark ? 'dark' : 'light'}">`)
        .replace(/<head>/i, `<head>${boot}`)
    const end = out.toLowerCase().lastIndexOf('</html>')
    return end < 0 ? out + theme : out.slice(0, end) + theme + out.slice(end)
}

/** Material Logistics: the logistics app for plant materials, in Smyrna Tools' own sidebar and theme. Its page lives
 *  in ml_release, the same release the artifact and the desktop apps run. */
export default function MaterialLogisticsView({ page = 'overview', onPageChange }) {
    const { preferences } = usePreferences()
    const dark = isDarkLikeTheme(normalizeThemeMode(preferences.themeMode))
    const [doc, setDoc] = useState(null)
    const [failed, setFailed] = useState(false)
    const boxRef = useRef(null)
    const frameRef = useRef(null)
    const stateRef = useRef({ dark, onPageChange, page })
    stateRef.current = { dark, onPageChange, page }

    const load = useCallback(async () => {
        setFailed(false)
        // The page asks for its map outlines and road routes by file name; they are kept in ml_files.
        const [release, stored] = await Promise.all([
            Database.from('ml_release').select('version, html').eq('id', 'current').single(),
            Database.from('ml_files').select('name, data')
        ])
        if (release.error || !release.data?.html || stored.error) {
            setFailed(true)
            return
        }
        const files = Object.fromEntries((stored.data || []).map((file) => [file.name, file.data]))
        const { dark: isDark, page: current } = stateRef.current
        setDoc({ html: buildPage(release.data.html, files, current, isDark), version: release.data.version })
    }, [])

    useEffect(() => {
        window[HOOKS.token] = ensureFreshJwt
        window[HOOKS.reload] = load
        window[HOOKS.page] = (key) => {
            const id = Object.keys(MATERIAL_LOGISTICS_PAGES).find((name) => MATERIAL_LOGISTICS_PAGES[name] === key)
            if (id && key !== stateRef.current.page) stateRef.current.onPageChange?.(id)
        }
        load()
        return () => Object.values(HOOKS).forEach((hook) => delete window[hook])
    }, [load])

    // A page picked in the Smyrna Tools sidebar opens inside the running app.
    useEffect(() => {
        frameRef.current?.contentWindow?.mlGo?.(page)
    }, [page])

    // A theme change reaches the page without a reload, once the new theme's colours apply here.
    useEffect(() => {
        const frame = requestAnimationFrame(() => {
            const pageDoc = frameRef.current?.contentDocument
            if (!pageDoc?.documentElement) return
            pageDoc.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light')
            const style = pageDoc.getElementById(THEME_STYLE_ID)
            if (style) style.textContent = smyrnaThemeCss()
        })
        return () => cancelAnimationFrame(frame)
    }, [dark])

    // The frame fills the content area down to the footer, so nothing scrolls behind it.
    useLayoutEffect(() => {
        const box = boxRef.current
        const area = box?.closest('[data-content-scroll]')
        if (!box) return undefined
        const fit = () => {
            const bottom = area ? area.getBoundingClientRect().bottom : window.innerHeight
            box.style.height = `${Math.max(360, Math.floor(bottom - box.getBoundingClientRect().top))}px`
        }
        fit()
        const observer = new ResizeObserver(fit)
        if (area) observer.observe(area)
        window.addEventListener('resize', fit)
        return () => {
            observer.disconnect()
            window.removeEventListener('resize', fit)
        }
    }, [])

    return (
        <div ref={boxRef} className="h-[80vh] w-full overflow-hidden">
            {failed ? (
                <div className="flex h-full items-center justify-center">
                    <EmptyState
                        icon="fa-triangle-exclamation"
                        title="Material Logistics could not load."
                        action={
                            <button type="button" onClick={load} className="btn-primary">
                                Try Again
                            </button>
                        }
                    />
                </div>
            ) : (
                doc && (
                    <iframe
                        key={doc.version}
                        ref={frameRef}
                        title="Material Logistics"
                        srcDoc={doc.html}
                        className="block h-full w-full border-0"
                    />
                )
            )}
        </div>
    )
}
