import { useEffect } from 'react'
import { useLatest } from '../runtime/host'

/** The longest wait between two runs after failures, in seconds. */
export const MAX_POLL_BACKOFF_SECONDS = 300

/**
 * Run `task` every `seconds` while the tab is visible and `active()` holds; null or 0 seconds polls nothing, a run still going skips the next tick.
 * A run that throws or answers false (a `surface.reload()` that could not read) doubles the wait up to MAX_POLL_BACKOFF_SECONDS, the next one that succeeds returns to `seconds`.
 */
export function usePolling(task: () => unknown, seconds: number | null | undefined, active: () => boolean = () => true): void {
    const latest = useLatest({ task, active })

    useEffect(() => {
        if (!seconds || seconds <= 0) {
            return
        }

        let running = false
        let failures = 0
        let waitUntil = 0

        const tick = async (): Promise<void> => {
            if (running || Date.now() < waitUntil || document.visibilityState === 'hidden' || !latest.current.active()) {
                return
            }

            running = true

            const failed = (): void => {
                failures++
                waitUntil = Date.now() + Math.min(seconds * 2 ** failures, Math.max(seconds, MAX_POLL_BACKOFF_SECONDS)) * 1000 - 1
            }

            try {
                if ((await latest.current.task()) === false) {
                    failed()
                } else {
                    failures = 0
                    waitUntil = 0
                }
            } catch {
                failed()
            } finally {
                running = false
            }
        }
        const timer = setInterval(() => void tick(), seconds * 1000)

        return () => clearInterval(timer)
    }, [latest, seconds])
}
