import React from 'react'

import { Panel } from '../../../components/layout/Panel'

/** One section of the account page: a titled card whose first line says what the section is for.
 *  `id` must match the section's entry in `TAB_SECTIONS`, so the side menu can jump to it. */
export default function AccountCard({ children, description, id, right, title }) {
    return (
        <Panel id={id} title={title} right={right}>
            <p className="m-0 mb-4 text-[13px] text-text-secondary">{description}</p>
            {children}
        </Panel>
    )
}
