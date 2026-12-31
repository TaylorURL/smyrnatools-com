import { useContext } from 'react'

import TutorialContext from '../../context/tutorials/TutorialContext'

export function useTutorial() {
    return useContext(TutorialContext)
}
