import React from 'react'

import CommentModalSection from '../../../components/sections/CommentModalSection'
import IssueModalSection from '../../../components/sections/IssueModalSection'
import { SIDE_PANEL } from '../../../constants/sections/TopSectionConstants'
import { OperatorService } from '../../../services/operators/OperatorService'

/** The right-hand panel for comments and issues on wide screens. Renders nothing when closed. */
export default function AssetSidePanel({ config, onClose, onNotesChanged, sidePanel }) {
    if (!sidePanel) return null

    return (
        <aside className={SIDE_PANEL}>
            {sidePanel.kind === 'comment' && (
                <CommentModalSection
                    displayMode="panel"
                    itemId={sidePanel.itemId}
                    itemNumber={sidePanel.itemNumber}
                    itemType={config.itemTypeLabel}
                    onChanged={onNotesChanged}
                    onClose={onClose}
                    service={config.service}
                />
            )}
            {sidePanel.kind === 'issue' && (
                <IssueModalSection
                    displayMode="panel"
                    itemId={sidePanel.itemId}
                    itemNumber={sidePanel.itemNumber}
                    itemType={config.itemTypeLabel}
                    onChanged={onNotesChanged}
                    onClose={onClose}
                    service={config.service}
                />
            )}
            {sidePanel.kind === 'operatorComment' && sidePanel.operator && (
                <CommentModalSection
                    displayMode="panel"
                    itemId={sidePanel.operator.employeeId}
                    itemNumber={sidePanel.operator.name}
                    itemType="Operator"
                    onClose={onClose}
                    service={OperatorService}
                />
            )}
        </aside>
    )
}
