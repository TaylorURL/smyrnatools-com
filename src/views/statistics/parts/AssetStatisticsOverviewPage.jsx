import React from 'react'

import { Panel } from '../../../components/layout/Panel'
import { fmtFloat, fmtInt, fmtPct } from '../../../utils/plans/PlanStatisticsFormatUtility'
import { AssetStatisticsEmpty } from './AssetStatisticsEmpty'
import { HighlightRow } from './HighlightRow'
import { LaunchpadTile } from './LaunchpadTile'
import { PanelRow } from './StatisticsPanels'

/** Three plants, each with a line of facts from `describe` and an optional `action` on the right. */
function PlantHealthPanel({ action, describe, dot, plants, title }) {
    return (
        <Panel title={title} innerClassName="p-0">
            {plants.length === 0 ? (
                <AssetStatisticsEmpty message="No plants in scope." />
            ) : (
                plants.map((plant) => (
                    <div
                        key={plant.code}
                        className="flex items-center gap-3 border-t border-border-light px-4 py-2 first:border-t-0"
                    >
                        <span className={`h-2 w-2 shrink-0 rounded-full ${dot}`} />
                        <div className="min-w-0 flex-1">
                            <div className="text-[13px] font-semibold text-text-primary">
                                <span className="font-mono tabular-nums">{plant.code}</span>{' '}
                                {plant.name !== plant.code && `· ${plant.name}`}
                            </div>
                            <div className="text-[12px] tabular-nums text-text-secondary">
                                {describe(plant).filter(Boolean).join(' · ')}
                            </div>
                        </div>
                        {action}
                    </div>
                ))
            )}
        </Panel>
    )
}

/** Overview: a fleet snapshot, two plant-health cards and a tile per section. It uses the same data
 *  and flags as the sections, so the numbers and tiles always match. */
export function AssetStatisticsOverviewPage({ config, onSelectSection, stats }) {
    const { perPlant, summary } = stats

    // A rough score (verified rate minus shop and overdue rates) used only to sort the two cards.
    const plantHealth = perPlant
        .map((row) => {
            const verifiedRate = row.total > 0 ? row.verified / row.total : 0
            const shopRate = row.total > 0 ? row.shop / row.total : 0
            const overdueRate = row.total > 0 ? row.overdueService / row.total : 0
            const score = verifiedRate - shopRate - overdueRate
            return { ...row, overdueRate, score, shopRate, verifiedRate }
        })
        .sort((a, b) => b.score - a.score)

    const healthiest = plantHealth.slice(0, 3)
    const needsAttention = [...plantHealth].sort((a, b) => a.score - b.score).slice(0, 3)

    const sharedFacts = (plant) => [
        `${fmtInt(plant.total)} fleet`,
        config?.hasVerification && `${fmtPct(plant.verifiedRate * 100)} verified`
    ]
    const shopHint = summary.shopCount > 0 ? `${fmtInt(summary.shopCount)} in shop` : 'no shop entries'

    return (
        <div className="flex flex-col gap-4">
            <Panel title="Fleet Snapshot" innerClassName="p-0">
                <HighlightRow
                    label="Operational fleet"
                    value={`${fmtInt(summary.total)} assets`}
                    hint={`${fmtInt(summary.activeCount)} active · ${fmtInt(summary.spareCount)} spare · ${shopHint}`}
                />
                {config?.hasVerification && (
                    <HighlightRow
                        label="Verified"
                        value={summary.total > 0 ? `${fmtPct((summary.verifiedRate || 0) * 100)}` : '—'}
                        hint={`${fmtInt(summary.unverified)} unverified · ${fmtInt(summary.assetsMissingAnyField)} missing data`}
                    />
                )}
                {summary.hasService && (
                    <HighlightRow
                        label="Service health"
                        value={
                            summary.overdueService > 0 ? `${fmtInt(summary.overdueService)} overdue` : 'All caught up'
                        }
                        hint={summary.hasChip ? `${fmtInt(summary.overdueChip)} overdue chips` : 'past-due > 180 days'}
                    />
                )}
                {summary.openIssues > 0 ? (
                    <HighlightRow
                        label="Open issues"
                        value={`${fmtInt(summary.openIssues)} issues`}
                        hint={`across ${fmtInt(summary.assetsWithOpenIssues)} assets`}
                    />
                ) : (
                    <HighlightRow label="Open issues" value="None reported" />
                )}
                {summary.hasCleanliness && (
                    <HighlightRow
                        label="Cleanliness"
                        value={summary.cleanlinessAvg != null ? `${fmtFloat(summary.cleanlinessAvg)} Stars avg` : '—'}
                        hint={
                            summary.dirtyCount > 0
                                ? `${fmtInt(summary.dirtyCount)} assets below 3 Stars`
                                : 'no dirty assets'
                        }
                    />
                )}
                {config?.hasOperatorAssignment && (
                    <HighlightRow
                        label="Operator coverage"
                        value={
                            summary.unassignedActive > 0
                                ? `${fmtInt(summary.unassignedActive)} unassigned`
                                : 'Fully covered'
                        }
                        hint={`${fmtInt(summary.activeCount)} active assets`}
                    />
                )}
                {stats.hoursStats?.hasHours && (
                    <HighlightRow
                        label="Fleet hours"
                        value={
                            stats.hoursStats.avgHours != null
                                ? `${fmtInt(Math.round(stats.hoursStats.avgHours))}h avg`
                                : '—'
                        }
                        hint={
                            stats.hoursStats.hoursUnrecorded > 0
                                ? `${fmtInt(stats.hoursStats.hoursRecorded)} reporting · ${fmtInt(stats.hoursStats.hoursUnrecorded)} missing`
                                : `${fmtInt(stats.hoursStats.hoursRecorded)} reporting · all caught up`
                        }
                    />
                )}
                <HighlightRow
                    label="Avg status tenure"
                    value={summary.avgStatusTenure != null ? `${fmtInt(summary.avgStatusTenure)} days` : '—'}
                    hint={summary.avgFleetYear ? `model year ${summary.avgFleetYear}` : 'no year data'}
                />
            </Panel>

            <PanelRow>
                <PlantHealthPanel
                    title="Plants That Need Attention"
                    dot="bg-accent [html.dark_&]:bg-accent-hover"
                    plants={needsAttention}
                    describe={(plant) => [
                        ...sharedFacts(plant),
                        plant.overdueService > 0 && `${fmtInt(plant.overdueService)} overdue`,
                        plant.shop > 0 && `${fmtInt(plant.shop)} shop`
                    ]}
                    action={
                        <button
                            type="button"
                            onClick={() => onSelectSection?.('plants')}
                            className="h-9 shrink-0 cursor-pointer rounded-[4px] border-none bg-transparent px-2 text-[13px] font-medium text-text-secondary transition-colors duration-150 hover:bg-bg-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary motion-reduce:transition-none"
                        >
                            View <i className="fas fa-arrow-right text-[12px]" aria-hidden="true" />
                        </button>
                    }
                />
                <PlantHealthPanel
                    title="Healthiest Plants"
                    dot="bg-status-active"
                    plants={healthiest}
                    describe={(plant) => [
                        ...sharedFacts(plant),
                        plant.overdueService === 0 && summary.hasService && 'all service current',
                        !summary.hasService && plant.shop === 0 && 'no shop entries'
                    ]}
                />
            </PanelRow>

            <Panel title="Jump Into Details">
                <div className="grid grid-cols-2 gap-4 md:grid-cols-[repeat(auto-fill,minmax(180px,1fr))]">
                    <LaunchpadTile
                        label="Fleet Status"
                        section="fleetStatus"
                        value={fmtInt(summary.shopCount)}
                        hint={`${fmtInt(summary.shopCount)} in shop · ${fmtInt(summary.spareCount)} spare`}
                        onSelect={onSelectSection}
                    />
                    <LaunchpadTile
                        label="Plant Distribution"
                        section="plants"
                        value={fmtInt(perPlant.length)}
                        hint={`${fmtInt(perPlant.length)} plants with fleet`}
                        onSelect={onSelectSection}
                    />
                    {summary.hasService && (
                        <LaunchpadTile
                            label="Service Health"
                            section="service"
                            value={fmtInt(summary.overdueService)}
                            hint={`${fmtInt(summary.overdueService)} past-due assets`}
                            onSelect={onSelectSection}
                        />
                    )}
                    <LaunchpadTile
                        label="Shop Performance"
                        section="shopPerformance"
                        value={fmtInt(stats.shopPerformance.totalInShop)}
                        hint={
                            stats.shopPerformance.stuckCount > 0
                                ? `${fmtInt(stats.shopPerformance.stuckCount)} stuck > ${stats.shopPerformance.stuckThreshold}d`
                                : 'shop queue snapshot'
                        }
                        onSelect={onSelectSection}
                    />
                    {stats.hoursStats?.hasHours && (
                        <LaunchpadTile
                            label="Hours & Utilization"
                            section="hours"
                            value={
                                stats.hoursStats.avgHours != null
                                    ? `${fmtInt(Math.round(stats.hoursStats.avgHours))}h`
                                    : '—'
                            }
                            hint={
                                stats.hoursStats.hoursRecorded > 0
                                    ? `${fmtInt(stats.hoursStats.hoursRecorded)} reporting · ${fmtInt(stats.hoursStats.hoursUnrecorded)} missing`
                                    : 'no hours recorded'
                            }
                            onSelect={onSelectSection}
                        />
                    )}
                    {config?.hasVerification && (
                        <LaunchpadTile
                            label="Verification & Data"
                            section="verification"
                            value={fmtPct((summary.verifiedRate || 0) * 100)}
                            hint={`${fmtInt(summary.unverified)} need verifying`}
                            onSelect={onSelectSection}
                        />
                    )}
                    {summary.hasCleanliness && (
                        <LaunchpadTile
                            label="Cleanliness"
                            section="cleanliness"
                            value={summary.cleanlinessAvg != null ? `${fmtFloat(summary.cleanlinessAvg)} Stars` : '—'}
                            hint={`${fmtInt(summary.dirtyCount)} below 3 Stars`}
                            onSelect={onSelectSection}
                        />
                    )}
                    {config?.hasOperatorAssignment && (
                        <LaunchpadTile
                            label="Operator Coverage"
                            section="operators"
                            value={fmtInt(summary.unassignedActive)}
                            hint={`${fmtInt(summary.unassignedActive)} active w/o op`}
                            onSelect={onSelectSection}
                        />
                    )}
                    <LaunchpadTile
                        label="Issues"
                        section="issues"
                        value={fmtInt(summary.openIssues)}
                        hint={`${fmtInt(summary.assetsWithOpenIssues)} assets affected`}
                        onSelect={onSelectSection}
                    />
                    <LaunchpadTile
                        label="Fleet Aging"
                        section="aging"
                        value={summary.avgFleetYear || '—'}
                        hint="model year distribution"
                        onSelect={onSelectSection}
                    />
                </div>
            </Panel>
        </div>
    )
}

export default AssetStatisticsOverviewPage
