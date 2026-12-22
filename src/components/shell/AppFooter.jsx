import SplitRail from '@taylorurl/split-rail'

import { useVersion } from '../../hooks/versions/useVersion'

/** Footer colours: theme colours inside the app, and the login page's glass look over its
 *  video background. */
const TONES = {
    app: { bar: 'border-border-light bg-bg-primary text-text-secondary' },
    dark: { bar: 'border-white/10 bg-slate-950/60 text-white/90 backdrop-blur-xl' }
}

/** Thin footer holding only Split Rail, which takes its colours from `currentColor` here and shows
 *  the version. The rail draws its own top rule, side padding, 11px text and fading, which are set
 *  here to the footer's one border, the page gutter, the type scale and a readable grey. It sits at
 *  the end of the page, not fixed, so it never covers content. */
function AppFooter({ tone = 'app' }) {
    const version = useVersion()
    const palette = TONES[tone] || TONES.app
    return (
        <footer
            className={`z-20 flex w-full shrink-0 flex-col border-t ${palette.bar} [&>div]:border-t-0 [&>div]:text-xs md:[&>div]:px-6 [&_[data-tu-right]]:!opacity-100 [&_a:hover]:underline [&_a]:!opacity-100 [&_a]:whitespace-pre`}
        >
            <SplitRail version={version ? `v${version}` : undefined} />
        </footer>
    )
}

export default AppFooter
