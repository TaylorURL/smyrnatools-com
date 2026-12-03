import React, { useState } from 'react'

import AssetView from '../../views/assets/AssetView'
import AssetStatisticsView from '../../views/statistics/AssetStatisticsView'
import PageHeader from '../layout/PageHeader'
import TabFadeIn from '../layout/TabFadeIn'

const BASE_TABS = [
    { id: 'list', label: 'List' },
    { id: 'statistics', label: 'Statistics' }
]

/** Header and tabs around an asset type's list and statistics views. Only the active tab is
 *  mounted, so switching loses unsaved view state. Embedded callers get the bare list. */
export default function AssetViewShell({
    config,
    embedded = false,
    exactMatch = false,
    initialSearch = '',
    onSelectItem,
    setSelectedView,
    title
}) {
    const [activeTab, setActiveTab] = useState('list')

    const tabs = BASE_TABS

    if (embedded) {
        return (
            <AssetView
                config={config}
                embedded
                hideSectionTitle
                exactMatch={exactMatch}
                initialSearch={initialSearch}
                onSelectItem={onSelectItem}
                setSelectedView={setSelectedView}
                title={title}
            />
        )
    }

    return (
        <div className={`flex flex-col h-full ${config.viewClassName}-shell`}>
            <PageHeader
                title={title || config.pluralLabel}
                tabs={tabs}
                activeTab={activeTab}
                onTabChange={setActiveTab}
            />
            <TabFadeIn animationKey={activeTab} className="flex-1 min-h-0 flex flex-col">
                {activeTab === 'list' && (
                    <AssetView
                        config={config}
                        embedded={false}
                        hideSectionTitle
                        exactMatch={exactMatch}
                        initialSearch={initialSearch}
                        onSelectItem={onSelectItem}
                        setSelectedView={setSelectedView}
                        title={title}
                    />
                )}
                {activeTab === 'statistics' && (
                    <AssetStatisticsView
                        config={config}
                        onSelectAsset={(row) => row?.id && onSelectItem?.(row.id)}
                        title={title || config.pluralLabel}
                    />
                )}
            </TabFadeIn>
        </div>
    )
}
