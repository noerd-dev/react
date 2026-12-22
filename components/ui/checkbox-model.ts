import type { KeyboardEvent as ReactKeyboardEvent } from 'react'

/** The checked state of a checkbox bound to a boolean or to an array of values. */
export function isChecked(model: unknown, value: unknown): boolean {
    if (Array.isArray(model)) {
        return model.some((entry) => entry == value)
    }

    return !!model
}

export function nextModel(model: unknown, value: unknown, checked: boolean): unknown {
    if (Array.isArray(model)) {
        return checked ? [...model, value] : model.filter((entry) => entry != value)
    }

    return checked
}

let counter = 0

export function randomId(prefix: string): string {
    counter += 1

    return `${prefix}-${Math.random().toString(36).slice(2, 8)}${counter}`
}

/** Enter on the library's checkbox acts as on a native one: it never toggles and submits only a form with a submit button. */
export function keepNativeEnter(event: KeyboardEvent | ReactKeyboardEvent<HTMLElement>): void {
    if (event.key !== 'Enter') {
        return
    }

    const form = (event.currentTarget as HTMLButtonElement | null)?.form ?? null
    const hasSubmitButton = Array.from(form?.elements ?? []).some(
        (element) => (element instanceof HTMLButtonElement || element instanceof HTMLInputElement) && (element.type === 'submit' || element.type === 'image'),
    )

    if (!hasSubmitButton) {
        event.preventDefault()
    }
}
