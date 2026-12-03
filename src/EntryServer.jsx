import React from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'

import { PreferencesProvider } from './context/preferences/PreferencesContext'
import FrontDoorView from './views/auth/FrontDoorView'

export { BACKGROUND_VIDEO_URLS } from './constants/media/MediaURLConstants'

/** Draws the sign-in screen at build time for index.html, so it shows before the code loads. It
 *  uses the same defaults as the browser, so React draws the same markup. */
export function render() {
    return renderToString(
        <MemoryRouter initialEntries={['/']}>
            <PreferencesProvider>
                <FrontDoorView />
            </PreferencesProvider>
        </MemoryRouter>
    )
}
