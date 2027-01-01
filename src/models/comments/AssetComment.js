/** Builds the comment class for an asset type. Only the column linking the comment to its asset differs:
 *  `foreignKey` is its camelCase property and `foreignKeyColumn` its database name. */
export function AssetComment({ foreignKey, foreignKeyColumn }) {
    class AssetComment {
        constructor(data = {}) {
            this.id = data.id ?? null
            this[foreignKey] = data[foreignKeyColumn] ?? ''
            this.text = data.text ?? ''
            this.author = data.author ?? ''
            this.permanent = data.permanent === true
            const resolved = data.resolved_at ?? data.resolvedAt ?? null
            this.resolvedAt = typeof resolved === 'string' && !isNaN(Date.parse(resolved)) ? resolved : null
            this.autoResolved = (data.auto_resolved ?? data.autoResolved) === true
            const created = data.created_at
            this.createdAt =
                typeof created === 'string' && !isNaN(Date.parse(created)) ? created : new Date().toISOString()
        }

        static fromRow(row) {
            if (!row) return null
            return new AssetComment(row)
        }
    }

    return AssetComment
}
