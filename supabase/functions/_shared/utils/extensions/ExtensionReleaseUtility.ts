export interface ReleaseFile {
    created_at?: string
    metadata?: { size?: number }
    name: string
}

const RELEASE_NAME = /^Smyrna Tools (\d+)\.(\d+)\.(\d+)\.zip$/

function versionParts(name: string): number[] | null {
    const match = RELEASE_NAME.exec(name)
    return match ? match.slice(1).map(Number) : null
}

/** The file with the highest version number, compared as numbers so 4.129.10 beats 4.129.9. Files
 *  not named like a release are ignored. */
export function pickLatestRelease(files: ReleaseFile[]): ReleaseFile | null {
    let latest: { file: ReleaseFile; parts: number[] } | null = null
    for (const file of files) {
        const parts = versionParts(file.name)
        if (!parts) continue
        const gap = latest ? (parts.map((part, i) => part - latest!.parts[i]).find((diff) => diff !== 0) ?? 0) : 1
        if (gap > 0) latest = { file, parts }
    }
    return latest?.file ?? null
}

export function releaseVersion(name: string): string | null {
    return versionParts(name)?.join('.') ?? null
}

/** Whether these roles open the app. Anyone can sign up and lands on Guest, so a Guest, an account
 *  with no role and a terminated user are all refused. */
export function canDownloadExtension(roleNames: string[]): boolean {
    const names = roleNames.map((name) => name.trim().toLowerCase()).filter(Boolean)
    return !names.includes('terminated') && names.some((name) => name !== 'guest')
}
