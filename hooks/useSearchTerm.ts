import { useEffect, useRef, useState } from 'react'
import { useLatest } from '../runtime/host'

/** How long a search waits after the last key press. */
export const SEARCH_DELAY_MS = 300

/**
 * The text of a search field over a term the page answers: `search` is asked once the typing paused.
 * What is typed while an answer loads stays; a term that comes from elsewhere (the back button, a cleared filter) shows.
 */
export function useSearchTerm(answered: string, search: (term: string) => void, delay = SEARCH_DELAY_MS): [string, (term: string) => void] {
    /** The typed text and the term last asked for; null while the field shows what the page answers. */
    const [typed, setTyped] = useState<{ text: string; asked: string; before: string } | null>(null)
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
    const latest = useLatest({ answered, search })

    const latestTyped = useLatest(typed)

    if (typed) {
        const same = (a: string, b: string): boolean => a.trim() === b.trim()
        const settled = answered === typed.text && same(answered, typed.asked)
        const foreign = !same(answered, typed.before) && !same(answered, typed.asked)

        if (settled || foreign) {
            setTyped(null)
        }
    }

    useEffect(
        () => () => {
            if (timer.current) {
                clearTimeout(timer.current)
            }
        },
        [],
    )

    function type(text: string): void {
        setTyped((current) => ({ text, asked: current?.asked ?? latest.current.answered, before: current?.before ?? latest.current.answered }))

        if (timer.current) {
            clearTimeout(timer.current)
        }

        timer.current = setTimeout(() => {
            timer.current = null

            if (text.trim() === (latestTyped.current?.asked ?? latest.current.answered).trim()) {
                return
            }

            setTyped((current) => (current ? { text: current.text, asked: text, before: latest.current.answered } : current))
            latest.current.search(text)
        }, delay)
    }

    return [typed?.text ?? answered, type]
}
