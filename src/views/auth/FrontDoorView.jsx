import React from 'react'

import AppFooter from '../../components/shell/AppFooter'
import LoginView from './LoginView'

/** The signed-out sign-in screen and footer. The build draws it into index.html and the browser
 *  mounts the same component, so it lives apart from App.jsx and its imports. */
export default function FrontDoorView() {
    return (
        <div className="relative z-base flex h-screen w-full supports-[height:1dvh]:h-[100dvh] flex-col overflow-hidden bg-transparent font-sans">
            <LoginView />
            <AppFooter tone="dark" />
        </div>
    )
}
