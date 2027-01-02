export function getTractorName(tractorId, tractors) {
    if (!tractorId || tractorId === '0') return 'None'
    const tractor = tractors.find((t) => t.id === tractorId)
    return tractor && tractor.truckNumber ? `Tractor #${tractor.truckNumber}` : 'Unknown'
}
