type ClassValue = string | false | null | undefined | Record<string, unknown> | ClassValue[]

/** Joins strings, arrays and `{ class: condition }` objects into one class string. */
export function cx(...values: ClassValue[]): string {
    const classes: string[] = []

    for (const value of values) {
        if (!value) {
            continue
        }
        if (typeof value === 'string') {
            classes.push(value)
        } else if (Array.isArray(value)) {
            classes.push(cx(...value))
        } else {
            for (const [name, on] of Object.entries(value)) {
                if (on) {
                    classes.push(name)
                }
            }
        }
    }

    return classes.filter(Boolean).join(' ')
}
