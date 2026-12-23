/** Phone numbers as people write them. */
function formatPhone(input: string | number | null | undefined): string {
    const raw = input == null ? '' : String(input)
    const digits = raw.replace(/\D/g, '')
    if (digits.length === 11 && digits.startsWith('1')) {
        const d = digits.slice(1)
        return `(${d.slice(0, 3)})-${d.slice(3, 6)}-${d.slice(6, 10)}`
    }
    if (digits.length === 10) {
        return `(${digits.slice(0, 3)})-${digits.slice(3, 6)}-${digits.slice(6, 10)}`
    }
    return raw.trim()
}
const GrammarUtility = { formatPhone }
export default GrammarUtility
export { formatPhone, GrammarUtility }
