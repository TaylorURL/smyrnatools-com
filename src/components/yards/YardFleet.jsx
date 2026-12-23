import React, { useCallback, useEffect, useState } from 'react'

import YardBoard from './YardBoard'
import YardTruckPanel from './YardTruckPanel'

/** The yard board with the panel for the chosen truck. `items` are the full records behind the
 *  tags, `modalsRef` is the page's `AssetModals`, and `issueTextsOf` gives a truck's open issues in
 *  words when the page has them. */
export default function YardFleet({
    fleet,
    isPartial,
    issueTextsOf,
    items,
    modalsRef,
    onOpenPlant,
    onOpenRecord,
    onVerify,
    operators,
    plants,
    tags
}) {
    const [selectedId, setSelectedId] = useState(null)
    useEffect(() => setSelectedId(null), [fleet, plants])
    const close = useCallback(() => setSelectedId(null), [])

    const tag = tags.find(({ id }) => id === selectedId)
    const item = items.find(({ id }) => id === selectedId)
    const driver = tag?.hasDriver && operators.find(({ employeeId }) => employeeId === item?.assignedOperator)
    const plant = plants.find(({ code }) => code === tag?.plantCode)
    const actions =
        tag && item
            ? [
                  {
                      count: tag.issues,
                      icon: 'fa-tools',
                      label: 'Issues',
                      onClick: () => modalsRef.current?.openIssueModal(tag.id, tag.number)
                  },
                  {
                      count: tag.comments,
                      icon: 'fa-comments',
                      label: 'Comments',
                      onClick: () => modalsRef.current?.openCommentModal(tag.id, tag.number)
                  },
                  {
                      icon: 'fa-history',
                      label: 'History',
                      onClick: () => modalsRef.current?.openHistoryModal(item)
                  },
                  {
                      icon: 'fa-paper-plane',
                      label: 'Send as Message',
                      onClick: () => modalsRef.current?.openSendMessageModal(item, tag.number)
                  },
                  ...(driver
                      ? [
                            {
                                count: driver.commentsCount,
                                icon: 'fa-comment',
                                label: 'Driver Comments',
                                onClick: () => modalsRef.current?.openOperatorCommentModal(driver)
                            },
                            {
                                icon: 'fa-id-card',
                                label: 'Driver History',
                                onClick: () => modalsRef.current?.openOperatorHistoryModal(driver)
                            }
                        ]
                      : [])
              ]
            : []

    return (
        <>
            <YardBoard
                fleet={fleet}
                isPartial={isPartial}
                onOpenPlant={onOpenPlant}
                onSelect={setSelectedId}
                plants={plants}
                selectedId={selectedId}
                tags={tags}
            />
            {tag && (
                <YardTruckPanel
                    actions={actions}
                    issueTexts={issueTextsOf?.(tag.id)}
                    item={item}
                    onClose={close}
                    onOpenRecord={() => {
                        close()
                        onOpenRecord(tag.id)
                    }}
                    onVerify={fleet.verified && item ? () => onVerify(tag.id) : undefined}
                    plantLabel={[plant?.code, plant?.name].filter(Boolean).join(' ')}
                    tag={tag}
                />
            )}
        </>
    )
}
