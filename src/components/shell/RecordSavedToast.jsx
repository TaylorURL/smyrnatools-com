import React, { useEffect, useState } from 'react'

import { RECORD_SAVED_EVENT } from '../../utils/records/RecordSaveUtility'
import DetailViewMessagePortal from '../sections/detail-view/DetailViewMessagePortal'

const SHOWN_MS = 5000

/** Says a record was saved when it saved itself on closing. It sits outside the record page so it
 *  is still there on the page behind. */
export default function RecordSavedToast() {
    const [saved, setSaved] = useState(null)
    useEffect(() => {
        const show = (event) => setSaved({ name: event.detail })
        window.addEventListener(RECORD_SAVED_EVENT, show)
        return () => window.removeEventListener(RECORD_SAVED_EVENT, show)
    }, [])
    useEffect(() => {
        if (!saved) return undefined
        const timer = setTimeout(() => setSaved(null), SHOWN_MS)
        return () => clearTimeout(timer)
    }, [saved])
    return <DetailViewMessagePortal message={saved && `Changes to ${saved.name} saved`} />
}
