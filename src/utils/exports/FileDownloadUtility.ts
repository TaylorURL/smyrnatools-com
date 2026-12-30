/** Saves a file the browser already holds. */
export function saveBlob(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = filename
    document.body.appendChild(anchor)
    anchor.click()
    setTimeout(() => {
        URL.revokeObjectURL(url)
        anchor.remove()
    }, 0)
}
