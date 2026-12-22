import { http } from '@inertiajs/react'
import { useCurrentPage } from '../runtime/host'
import type { ShellData } from './types'

/** The shell of the page being shown; null for a guest. */
export function useShellData(): ShellData | null {
    const page = useCurrentPage()

    return ((page?.props as { shell?: ShellData | null } | undefined)?.shell ?? null) as ShellData | null
}

/** Remember how the person arranged the shell; nothing on the page depends on the answer. */
export function saveShellState(url: string | undefined, state: Record<string, unknown>): void {
    if (!url) {
        return
    }

    void http
        .getClient()
        .request({ method: 'post', url, data: state, headers: { Accept: 'application/json' } })
        .catch(() => undefined)
}
