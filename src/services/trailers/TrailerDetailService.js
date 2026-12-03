import { PlantService } from '../plants/PlantService'
import { TractorService } from '../tractors/TractorService'
import { TrailerService } from './TrailerService'

/**
 * Initial bulk loader for the trailer detail view: fetches the target
 * trailer (when not provided) plus the global tractors / plants / trailers
 * lists.
 */
export async function loadInitialTrailerDetailData(initialTrailer, trailerId) {
    let trailerData = initialTrailer
    if (!trailerData && trailerId) {
        trailerData = await TrailerService.fetchTrailerById(trailerId)
    }
    const [tractorsData, plantsData, allTrailers] = await Promise.all([
        TractorService.fetchTractors(),
        PlantService.fetchPlants(),
        TrailerService.fetchTrailers()
    ])
    return { allTrailers, plantsData, tractorsData, trailerData }
}
