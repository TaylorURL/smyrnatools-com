import SplitRail from '@taylorurl/split-rail'

import { useVersion } from '../../hooks/versions/useVersion'

/** Footer colours: theme colours inside the app, and the login page's glass look over its
 *  video background. */
const TONES = {
    app: { bar: 'border-border-light bg-bg-primary text-text-tertiary' },
    dark: { bar: 'border-white/10 bg-slate-950/40 text-white/45 backdrop-blur-xl' }
}

/** Thin footer holding only Split Rail, which takes its colours from `currentColor` here and shows
 *  the version. It sits at the end of the page, not fixed, so it never covers content. */
function AppFooter({ tone = 'app' }) {
    const version = useVersion()
    const palette = TONES[tone] || TONES.app
    return (
        <footer className={`z-20 flex w-full shrink-0 flex-col border-t ${palette.bar}`}>
            <SplitRail version={version ? `v${version}` : undefined} />
        </footer>
    )
}

export default AppFooter
