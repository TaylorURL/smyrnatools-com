import { useContext } from 'react'

import { AuthContext } from '../../context/auth/AuthContext'

/** Hook to access the authentication context (user, loading, error, auth methods). */
export function useAuth() {
    return useContext(AuthContext)
}
