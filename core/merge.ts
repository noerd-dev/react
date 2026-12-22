/** A field the person touched keeps their input when the record is read again; an untouched one takes the stored value. */

type Values = Record<string, unknown>

function isPlain(value: unknown): value is Values {
    return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function sameValue(a: unknown, b: unknown): boolean {
    if (a === b) {
        return true
    }
    // An empty input and a missing value are the same answer.
    if ((a === null || a === undefined || a === '') && (b === null || b === undefined || b === '')) {
        return true
    }
    if (typeof a === 'object' && typeof b === 'object' && a !== null && b !== null) {
        return JSON.stringify(a) === JSON.stringify(b)
    }

    return false
}

/** Whether two values read the same in a form: a control may write `12.5` for a stored `"12.50"`, or cut a date to the part it shows. */
export function sameInput(a: unknown, b: unknown): boolean {
    if (sameValue(a, b)) {
        return true
    }
    if (isPlain(a) && isPlain(b)) {
        return [...new Set([...Object.keys(a), ...Object.keys(b)])].every((key) => sameInput(a[key], b[key]))
    }
    if (isNumeric(a) && isNumeric(b)) {
        return Number(a) === Number(b)
    }

    return typeof a === 'string' && typeof b === 'string' && isDate(a) && isDate(b) && sameStart(a.replace(' ', 'T'), b.replace(' ', 'T'))
}

/** A leading zero makes a code (`01067`), never a number. */
function isNumeric(value: unknown): boolean {
    return typeof value === 'number' || (typeof value === 'string' && /^-?(0|[1-9]\d*)(\.\d+)?$/.test(value))
}

function isDate(value: string): boolean {
    return /^(\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}.*)?|\d{2}:\d{2}(:\d{2})?)$/.test(value)
}

function sameStart(a: string, b: string): boolean {
    return a.startsWith(b) || b.startsWith(a)
}

/** Whether the server changed a field the person changed too, to something else. */
export function conflicts(current: Values, baseline: Values, stored: Values): boolean {
    return Object.keys(current).some((key) => {
        if (isPlain(current[key]) && isPlain(stored[key])) {
            return conflicts(current[key], isPlain(baseline[key]) ? baseline[key] : {}, stored[key])
        }

        return key in stored && !sameInput(current[key], baseline[key]) && !sameInput(stored[key], baseline[key]) && !sameInput(current[key], stored[key])
    })
}

/**
 * @param current  what the form holds
 * @param baseline what the form held when it was last in step with the server
 * @param stored   the record as the server reads it now
 */
export function mergeRecord(current: Values, baseline: Values, stored: Values): Values {
    const merged: Values = {}

    for (const key of new Set([...Object.keys(current), ...Object.keys(stored)])) {
        if (isPlain(current[key]) && isPlain(stored[key])) {
            merged[key] = mergeRecord(current[key], isPlain(baseline[key]) ? baseline[key] : {}, stored[key])
        } else if (key in current && !sameValue(current[key], baseline[key])) {
            merged[key] = current[key]
        } else {
            merged[key] = key in stored ? stored[key] : current[key]
        }
    }

    return merged
}

export function cloneValues<T>(values: T): T {
    return values === undefined ? values : (JSON.parse(JSON.stringify(values)) as T)
}

export function getPath(source: unknown, path: string): unknown {
    return path.split('.').reduce<unknown>((value, key) => (value !== null && typeof value === 'object' ? (value as Values)[key] : undefined), source)
}

export function setPath(target: Values, path: string, value: unknown): void {
    const keys = path.split('.')
    const last = keys.pop()!
    let node = target

    for (const key of keys) {
        // `positions.0.description` walks through the list instead of replacing it.
        if (node[key] === null || typeof node[key] !== 'object') {
            node[key] = {}
        }
        node = node[key] as Values
    }

    node[last] = value
}

/** `source` with another value at `path`; only what lies on the path is copied. */
export function withPath(source: Values, path: string, value: unknown): Values {
    const [key, ...rest] = path.split('.') as [string, ...string[]]
    const copy = (Array.isArray(source) ? [...source] : { ...source }) as Values
    const inner = copy[key]
    copy[key] = rest.length === 0 ? value : withPath(inner !== null && typeof inner === 'object' ? (inner as Values) : {}, rest.join('.'), value)

    return copy
}

/** The values of `fields` (dot paths) out of `values`: what a form sends. */
export function pickFields(values: Values, fields: string[]): Values {
    const picked: Values = {}

    for (const field of fields) {
        const value = getPath(values, field)
        if (value !== undefined) {
            setPath(picked, field, value)
        }
    }

    return picked
}
