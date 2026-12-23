import { createContext } from 'react'

/** The element in the top bar that a page draws its title into. Null outside the signed-in shell,
 *  where the title stays in the page. */
export const TopBarContext = createContext(null)
