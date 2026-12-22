/** One option as the server sends it: a `{ value, label }` row. */
export interface ChoiceOptionRow {
    value: string | number
    label: string
}

/** Options in every shape a YAML or a presenter hands over: rows, plain strings/numbers, or an object map (its values are the options). */
export type ChoiceOptionsInput = Array<ChoiceOptionRow | string | number> | Record<string, unknown> | null | undefined

/** One option as a control renders it: value and label are strings. */
export interface Choice {
    value: string
    label: string
}

/** A choice becomes searchable with more options than this; the empty choice does not count. */
export const SEARCHABLE_FROM = 10

/** The options as `{ value, label }` with string values; only the label is translated. */
export function normalizeChoices(options: ChoiceOptionsInput, label: (text: string) => string = (text) => text): Choice[] {
    const list: unknown[] = Array.isArray(options) ? options : Object.values(options ?? {})

    return list.map((option) =>
        option !== null && typeof option === 'object' && 'value' in option
            ? { value: String((option as ChoiceOptionRow).value), label: label(String((option as ChoiceOptionRow).label)) }
            : { value: String(option), label: label(String(option)) },
    )
}

/** Is the value "nothing chosen"? null, undefined and '' — never 0 or false. */
export function isEmptyChoice(value: unknown): boolean {
    return value === null || value === undefined || value === ''
}

/** Does the device point with a finger? There the native select stays. */
export function isCoarsePointer(): boolean {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
        return false
    }

    return window.matchMedia('(pointer: coarse)').matches
}

/** Is a choice of these options searchable? `override` decides when set. */
export function isSearchableChoice(choices: Choice[], override: boolean | null | undefined = null): boolean {
    if (override === true || override === false) {
        return override
    }

    const real = choices.filter((choice) => choice.value !== '').length

    return real > SEARCHABLE_FROM && !isCoarsePointer()
}

/** Close a choice's list once the focus has landed outside the field, the trigger and the list. */
export function closeWhenFocusLeaves(event: FocusEvent, close: () => void): void {
    const holder = event.currentTarget
    const next = event.relatedTarget

    if (!(holder instanceof Element) || !(next instanceof Node) || holder.contains(next)) {
        return
    }

    setTimeout(() => {
        const active = document.activeElement
        if (active === null || !holder.contains(active)) {
            close()
        }
    })
}

/** Enter on the closed field of a searchable choice does nothing, as on the native select. */
export function keepEnterFromSubmitting(event: KeyboardEvent): void {
    if (event.key !== 'Enter' || event.defaultPrevented || event.isComposing) {
        return
    }
    if ((event.target as Element | null)?.matches?.('[data-slot="combobox-input"]')) {
        event.preventDefault()
    }
}
