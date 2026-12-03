import { useState } from 'react'

import { Database } from '../../services/database/DatabaseService'

/**
 * Loads the global plants list (full row data) used by the assignment cards
 * and the additional-plants chip strip.
 */
export function usePlants() {
    const [plants, setPlants] = useState([])
    async function fetchPlants() {
        try {
            const { data, error } = await Database.from('plants').select('*')
            if (error) throw error
            setPlants(data || [])
        } catch (error) {
            console.error('Failed to fetch plants for manager detail view:', error)
        }
    }
    return { fetchPlants, plants }
}
