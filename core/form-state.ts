import type { Host, HostVisit } from './host'
import { reactivity, type Cell } from './reactivity'
import type { Surface } from './surface'

/** What every form keeps besides its values: the messages of the validation and whether it is being sent. */
export interface FormState {
    errors: Cell<Record<string, string[]>>
    sending: Cell<boolean>
    refuse(errors: Record<string, string | string[]>): void
    clearErrors(): void
}

export function createFormState(): FormState {
    const errors = reactivity.cell<Record<string, string[]>>({})

    return {
        errors,
        sending: reactivity.cell(false),
        refuse: (messages) => {
            errors.value = Object.fromEntries(Object.entries(messages).map(([key, value]) => [key, Array.isArray(value) ? value : [value]]))
        },
        clearErrors: () => {
            errors.value = {}
        },
    }
}

/** Go on to where a write leads, or read the page again; false when that could not be loaded. */
export function visitAfterWrite(surface: Surface, host: Host, redirect: string | null | undefined, options: Pick<HostVisit, 'preserveState' | 'preserveScroll'> = {}): Promise<boolean> {
    if (!redirect) {
        return surface.reload()
    }
    if (surface.kind !== 'page') {
        return surface.visit(redirect)
    }

    // The browser page moves on with an entry of its own in the history; the form stays mounted.
    return new Promise((resolve) => {
        let loaded = false
        host.visit(redirect, {
            preserveState: true,
            preserveScroll: true,
            ...options,
            onSuccess: () => {
                loaded = true
            },
            onFinish: () => resolve(loaded),
        })
    })
}
