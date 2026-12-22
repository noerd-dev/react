/** Laravel's __(): English text as key, `:name` replacements. */
export function translate(translations: Record<string, string>, key: string | null | undefined, replace: Record<string, string | number> = {}): string {
    if (key === null || key === undefined) {
        return ''
    }

    let line = translations[key] ?? key

    // The longest name first, so `:name` never takes the start of `:names`.
    for (const [name, value] of Object.entries(replace).sort(([a], [b]) => b.length - a.length)) {
        line = line.replaceAll(`:${name}`, String(value)).replaceAll(`:${name.charAt(0).toUpperCase()}${name.slice(1)}`, String(value).charAt(0).toUpperCase() + String(value).slice(1))
    }

    return line
}

/** The form of a `one|many` line for the count. */
export function choose(line: string, count: number): string {
    const parts = line.split('|')

    return (parts.length > 1 && count !== 1 ? parts[1] : parts[0]) ?? ''
}
