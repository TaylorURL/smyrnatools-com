/** Re-exports the asset Statistics page totals, one module per page section. Each is a plain
 *  function over a filtered asset list, with no React or fetching. */

export * from './AssetStatisticsFleetUtility'
export * from './AssetStatisticsOperationsUtility'
export * from './AssetStatisticsScopeUtility'
export * from '../../services/statistics/AssetStatisticsService'
