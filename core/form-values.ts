export type RecordId = string | number

/** The href a rich-text link is stored with: a bare host gets https://, an address of another scheme than the web, mail and phone none. */
export function noerdLinkHref(url: unknown): string {
    const href = String(url ?? '').trim()

    if (href === '') return ''

    if (href.startsWith('//')) return 'https:' + href
    if (/^(\/|#|\?|\.)/.test(href)) return href
    if (/^(mailto|tel):/i.test(href)) return href
    if (/^https?:\/\//i.test(href)) return href
    if (/^[a-z][a-z0-9+.-]*:(?!\d)/i.test(href)) return ''

    return 'https://' + href
}

/** Ids are compared as strings, so UUIDs and ULIDs work alike. */
export function sameId(a: unknown, b: unknown): boolean {
    return String(a) === String(b)
}

export function hasId(ids: RecordId[] | null | undefined, id: unknown): boolean {
    return (ids || []).some((item) => sameId(item, id))
}

export function withoutId(ids: RecordId[] | null | undefined, id: unknown): RecordId[] {
    return (ids || []).filter((item) => !sameId(item, id))
}

/** A numeric id goes back as the number the server sent. */
export function normalizeId(id: RecordId): RecordId {
    return typeof id === 'string' && /^\d+$/.test(id) && id.length < 16 ? Number(id) : id
}

/**
 * The title of a row a picker handed back: its `titleField` when that is plain text, else the title the
 * list showed (a language map in the reader's language), else its name or title, else `#id`.
 */
export function pickedTitle(row: { id: RecordId; values?: Record<string, unknown> | null; title?: string | null }, titleField: string | null = null): string {
    const text = (value: unknown): string | null => (typeof value === 'string' || typeof value === 'number' ? (String(value) === '' ? null : String(value)) : null)
    const values = row.values ?? {}

    return (titleField ? text(values[titleField]) : null) ?? text(row.title) ?? text(values.name) ?? text(values.title) ?? `#${row.id}`
}
