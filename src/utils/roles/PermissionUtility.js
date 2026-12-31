/** Returns the namespace prefix of a permission node (e.g. "reports.qc" → "reports"). */
export const getNamespace = (perm) => {
    const dot = perm.indexOf('.')
    return dot > 0 ? perm.substring(0, dot) : perm
}
