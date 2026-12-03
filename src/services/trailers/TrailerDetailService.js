import { PlantService } from '../plants/PlantService'
import { TractorService } from '../tractors/TractorService'
import { TrailerService } from './TrailerService'

/** First load for the trailer page: the trailer (if not given) and all tractors, plants and
 *  trailers. */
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
