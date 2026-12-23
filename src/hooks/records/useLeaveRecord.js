import { useEffect, useRef } from 'react'

import { setLeavingRecord } from '../../utils/records/RecordSaveUtility'

/** While a record page is open, runs `saveBeforeLeaving` before the app moves to another page. It
 *  resolves to false to stay on the record. */
export default function useLeaveRecord(saveBeforeLeaving) {
    const saveRef = useRef(saveBeforeLeaving)
    useEffect(() => {
        saveRef.current = saveBeforeLeaving
    })
    useEffect(() => {
        setLeavingRecord(() => saveRef.current())
        return () => setLeavingRecord(null)
    }, [])
}
