import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

import { isDarkLikeTheme, normalizeThemeMode } from '../../constants/themes/ThemeConstants'
import { usePreferences } from '../../hooks/preferences/usePreferences'
import { ensureFreshJwt } from '../../services/auth/SessionService'
import { Database } from '../../services/database/DatabaseService'

const DATABASE_URL = import.meta.env.REACT_APP_SUPABASE_URL
const DATABASE_KEY = import.meta.env.REACT_APP_SUPABASE_ANON_KEY
const TOKEN_HOOK = '__materialLogisticsToken'
const RELOAD_HOOK = '__materialLogisticsReload'

/** JSON that is safe inside a <script> element. */
const toScript = (value) => JSON.stringify(value).replace(/</g, '\\u003c')

/** The release page with this session's database access and the two data files placed before its own scripts. */
function buildPage(html, files, dark) {
    const boot =
        '<script>' +
        `window.ML_CONFIG={url:${toScript(DATABASE_URL)},anon:${toScript(DATABASE_KEY)},hosted:true,` +
        `token:()=>window.parent.${TOKEN_HOOK}(),reload:()=>window.parent.${RELOAD_HOOK}()};` +
        `(()=>{const files=${toScript(files)},send=window.fetch.bind(window);` +
        "window.fetch=(url,options)=>typeof url==='string'&&files[url]?Promise.resolve(new Response(JSON.stringify(files[url]),{headers:{'Content-Type':'application/json'}})):send(url,options)})()" +
        '</script>'
    const theme = dark ? 'dark' : 'light'
    return html.replace(/<html([^>]*)>/i, `<html$1 data-theme="${theme}">`).replace(/<head>/i, `<head>${boot}`)
}

/** Material Logistics: the logistics app for plant materials. Its page lives in ml_release, the same release the
 *  artifact and the desktop apps run, so a change there reaches this view the next time it opens or goes idle. */
export default function MaterialLogisticsView() {
    const { preferences } = usePreferences()
    const dark = isDarkLikeTheme(normalizeThemeMode(preferences.themeMode))
    const [page, setPage] = useState(null)
    const [failed, setFailed] = useState(false)
    const boxRef = useRef(null)
    const frameRef = useRef(null)
    const darkRef = useRef(dark)
    darkRef.current = dark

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
        setPage({ html: buildPage(release.data.html, files, darkRef.current), version: release.data.version })
    }, [])

    useEffect(() => {
        window[TOKEN_HOOK] = ensureFreshJwt
        window[RELOAD_HOOK] = load
        load()
        return () => {
            delete window[TOKEN_HOOK]
            delete window[RELOAD_HOOK]
        }
    }, [load])

    // The page reads the theme from its root element, so a theme change reaches it without a reload.
    useEffect(() => {
        frameRef.current?.contentDocument?.documentElement?.setAttribute('data-theme', dark ? 'dark' : 'light')
    }, [dark])

    // The frame fills the space under the navigation down to the bottom of the window.
    useLayoutEffect(() => {
        const fit = () => {
            const top = boxRef.current?.getBoundingClientRect().top ?? 0
            if (boxRef.current) boxRef.current.style.height = `${Math.max(480, window.innerHeight - top)}px`
        }
        fit()
        window.addEventListener('resize', fit)
        return () => window.removeEventListener('resize', fit)
    }, [])

    return (
        <div ref={boxRef} className="h-[80vh] w-full">
            {failed ? (
                <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
                    <p className="text-sm text-text-secondary">Material Logistics could not load.</p>
                    <button
                        type="button"
                        onClick={load}
                        className="rounded border border-border-light bg-bg-secondary px-3 py-1.5 text-[12px] font-medium text-text-primary hover:border-border-medium"
                    >
                        Try Again
                    </button>
                </div>
            ) : (
                page && (
                    <iframe
                        key={page.version}
                        ref={frameRef}
                        title="Material Logistics"
                        srcDoc={page.html}
                        className="block h-full w-full border-0"
                    />
                )
            )}
        </div>
    )
}
