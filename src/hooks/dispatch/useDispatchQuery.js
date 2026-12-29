import { useEffect, useRef, useState } from 'react'

/** Rows from `read()`, which resolves to `{ data, error }`. Read again when `queryKey`, what is asked for, or
 *  `refreshKey` changes; an empty `queryKey` asks for nothing. A failed refresh keeps the rows it has.
 *  `isLoading` is true until the first answer, `isStale` while the rows still answer the question before. */
export default function useDispatchQuery(read, queryKey, refreshKey) {
    const [state, setState] = useState({ failed: false, isLoading: true, queryKey: null, rows: [] })
    const readRef = useRef(read)
    readRef.current = read

    useEffect(() => {
        let cancelled = false
        async function load() {
            const { data, error } = queryKey ? await readRef.current() : { data: [] }
            if (cancelled) return
            setState((held) => {
                if (!error) return { failed: false, isLoading: false, queryKey, rows: data || [] }
                if (held.queryKey === queryKey) return { ...held, isLoading: false }
                return { failed: true, isLoading: false, queryKey, rows: [] }
            })
        }
        load()
        return () => {
            cancelled = true
        }
    }, [queryKey, refreshKey])

    return { ...state, isStale: state.queryKey !== queryKey }
}
