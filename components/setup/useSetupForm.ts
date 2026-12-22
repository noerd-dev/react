import { createSetupForm, type SetupForm as SetupFormState } from '../../core/setup-form'
import type { Surface } from '../../core/surface'
import { flashFromPage } from '../../runtime/flash'
import { frameWrite, refusalText } from '../../runtime/frameWrite'
import { host, useCoreView } from '../../runtime/host'

export type SetupForm<T extends object> = SetupFormState<T>

/** The form of a setup page that is no record; it re-renders when the form changes, with another object after every change. */
export function useSetupForm<T extends object>(initial: T, surface: Surface): SetupForm<T> {
    return useCoreView(() =>
        createSetupForm(initial, surface, {
            host,
            flashFromPage: (data) => flashFromPage(data),
            frameWrite: (...write) => frameWrite(...write),
            refusalText: (...refusal) => refusalText(...refusal),
        }),
    )
}
