/** The state of a list lives in its URL. */

export type QueryChange = Record<string, string | number | null | undefined | Record<string, string | null>>

/** `url` with the changed parameters; in an object, null removes a pair and '' keeps it empty, so a dropdown does not fall back to its default. */
export function withQuery(url: string, change: QueryChange): string {
    const parsed = new URL(url, 'http://noerd.local')

    for (const [name, value] of Object.entries(change)) {
        if (value !== null && typeof value === 'object') {
            for (const [key, entry] of Object.entries(value)) {
                parsed.searchParams.delete(`${name}[${key}]`)
                if (entry !== null) {
                    parsed.searchParams.set(`${name}[${key}]`, entry)
                }
            }
            continue
        }

        parsed.searchParams.delete(name)
        if (value !== null && value !== undefined && value !== '') {
            parsed.searchParams.set(name, String(value))
        }
    }

    return parsed.pathname + parsed.search + parsed.hash
}

/** Drop every `name[…]` parameter (all column filters). */
export function withoutGroup(url: string, name: string): string {
    const parsed = new URL(url, 'http://noerd.local')

    for (const key of Array.from(parsed.searchParams.keys())) {
        if (key === name || key.startsWith(`${name}[`)) {
            parsed.searchParams.delete(key)
        }
    }

    return parsed.pathname + parsed.search + parsed.hash
}
