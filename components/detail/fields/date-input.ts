import type { RecordForm } from '../../../hooks/useDetailForm'

/** The HTML input type of a field type: `datetime` is the browser's `datetime-local`. */
export function inputType(type: string): string {
    return type === 'datetime' ? 'datetime-local' : type
}

/**
 * The bounds of a date or datetime control: a four-digit year. Without `max` a browser takes up to six
 * digits in the year segment, so a typed date runs on into the year ("18.03.122026").
 */
export function dateBounds(type: string): { min?: string; max?: string } {
    if (type === 'date') {
        return { min: '1000-01-01', max: '9999-12-31' }
    }

    return type === 'datetime' ? { min: '1000-01-01T00:00', max: '9999-12-31T23:59' } : {}
}

/** The part of a value the date or time control can show; every other value as it is. */
export function dateValue(value: unknown, type: string): unknown {
    const length = type === 'date' ? 10 : type === 'time' ? 5 : type === 'datetime' ? 16 : null
    if (length === null || typeof value !== 'string') {
        return value
    }

    return type === 'datetime' ? value.substring(0, length).replace(' ', 'T') : value.substring(0, length)
}

/** Writes the value of a date or time field to the form the way its control shows it. */
export function trimDateValue(form: Pick<RecordForm, 'get' | 'set'>, name: string, type: string): void {
    if (!name) {
        return
    }

    const value = form.get(name)
    const trimmed = dateValue(value, type)
    if (trimmed !== value) {
        form.set(name, trimmed)
    }
}
