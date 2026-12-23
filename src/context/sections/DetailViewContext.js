import { createContext } from 'react'

/** Lets each card in a DetailViewSection register itself so the page can list sections and track
 *  the active one. The defaults apply only outside a provider. */
export const DetailViewContext = createContext({
    activeSection: '',
    isStacked: false,
    registerSection: () => {},
    sections: [],
    setActiveSection: () => {}
})
