import { useContext } from 'react'

import TutorialContext from '../../context/tutorials/TutorialContext'

/** Hook to access tutorial context (activeTutorial, trigger, dismiss, reset). */
export function useTutorial() {
    return useContext(TutorialContext)
}
