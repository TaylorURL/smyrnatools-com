/** sessionStorage keys for cached values. Login details stay in SessionService and are never
 *  stored here. */
export const SESSION_STORAGE_KEYS = {
    CACHED_PLANTS: 'cachedPlants',
    /** Set when an expired session sends the user to LoginView, which reads and clears it to show
     *  "Your session expired". Also cleared on sign-out and sign-in. */
    SESSION_EXPIRED_BANNER: 'sessionExpiredBanner',
    USER_ROLE: 'userRole'
}
