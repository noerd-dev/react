import { useCallback, useState, type Dispatch, type SetStateAction } from 'react'

/** State the person edits on top of `stored`; another `stored` starts it over. */
export function useDraft<T>(stored: T): [T, Dispatch<SetStateAction<T>>] {
    const [draft, setDraft] = useState({ stored, value: stored })
    const current = Object.is(draft.stored, stored) ? draft : { stored, value: stored }

    if (current !== draft) {
        setDraft(current)
    }

    const change = useCallback((next: SetStateAction<T>) => setDraft((last) => ({ ...last, value: typeof next === 'function' ? (next as (value: T) => T)(last.value) : next })), [])

    return [current.value, change]
}
