import { createFormState, visitAfterWrite } from './form-state'
import type { Host } from './host'
import { cloneValues, sameInput } from './merge'
import type { Messages } from './messages'
import { reactivity } from './reactivity'
import { firstErrors, isSessionEnd, type FrameWrite, type FrameWriteBody } from './requests'
import type { Surface } from './surface'
import { claimUnsaved } from './unsaved'

export interface SetupForm<T extends object> {
    readonly data: Readonly<T>
    readonly errors: Record<string, string[]>
    readonly processing: boolean
    /** Why the server refused the write, when it was no validation message. */
    readonly refusal: string | null
    set<K extends keyof T>(name: K, value: T[K]): void
    send(method: 'post' | 'put' | 'delete', url: string): Promise<boolean>
    reset(): void
}

export interface SetupFormServices extends Pick<Messages, 'flashFromPage'> {
    host: Host
    frameWrite: FrameWrite
    refusalText(body: FrameWriteBody, status: number): string
}

/** The form of a setup page that is no record; in a frame it sends the request itself, so a domain refusal keeps its reason. */
export function createSetupForm<T extends object>(initial: T, surface: Surface, services: SetupFormServices): SetupForm<T> {
    const { host } = services
    const data = reactivity.cell<T>(cloneValues(initial))
    const state = createFormState()
    const { sending } = state
    const refusal = reactivity.cell<string | null>(null)
    let stored = cloneValues(data.value)
    let running = false

    // A form without fields (a delete button) holds nothing to lose, nor does an emptied one.
    if (Object.keys(initial).length > 0) {
        claimUnsaved(surface, () => !sameInput(data.value, stored) && !sameInput(data.value, initial))
    }

    // A field the person corrects loses its message, as on a record form; a confirmation field also the one it confirms.
    const keys = Object.keys(initial)
    reactivity.watch(
        () => keys.map((key) => JSON.stringify((data.value as Record<string, unknown>)[key] ?? null)),
        (now, before) => {
            const errors = state.errors.value

            if (before === undefined || Object.keys(errors).length === 0) {
                return
            }

            const changed = keys.filter((_, index) => now[index] !== before[index]).flatMap((key) => [key, key.replace(/_confirmation$/, '')])
            const remaining = Object.entries(errors).filter(([name]) => !changed.some((key) => name === key || name.startsWith(`${key}.`)))

            if (remaining.length !== Object.keys(errors).length) {
                state.refuse(Object.fromEntries(remaining))
            }
        },
    )

    async function send(method: 'post' | 'put' | 'delete', url: string): Promise<boolean> {
        if (running) {
            return false
        }

        running = true
        const sent = cloneValues(data.value)

        try {
            return await write(method, url, () => {
                stored = sent
            })
        } finally {
            running = false
        }
    }

    async function write(method: 'post' | 'put' | 'delete', url: string, accepted: () => void): Promise<boolean> {
        refusal.value = null

        sending.value = true
        state.clearErrors()

        try {
            const answer = await services.frameWrite(method, url, cloneValues(data.value), surface.kind)

            if (!answer.ok) {
                if (answer.status === 422 && Object.keys(answer.body.errors ?? {}).length > 0) {
                    state.refuse(firstErrors(answer.body))
                } else if (!isSessionEnd(answer.status)) {
                    // A refusal of the domain names its reason (`message`); anything else gets the generic text.
                    refusal.value = services.refusalText(answer.body, answer.status)
                }

                return false
            }

            accepted()
            services.flashFromPage(answer.body.flash)

            if (surface.kind === 'page') {
                await visitAfterWrite(surface, host, answer.body.redirect)
            } else if (answer.body.redirect && answer.body.close) {
                // What the frame stood above is gone or changed for good: the browser page moves on.
                host.visit(answer.body.redirect)
            } else {
                await surface.changed()
                if (answer.body.close) {
                    surface.close()
                } else if (answer.body.redirect) {
                    await surface.visit(answer.body.redirect)
                } else {
                    await surface.reload()
                }
            }

            return true
        } catch {
            refusal.value = services.refusalText({}, 0)

            return false
        } finally {
            sending.value = false
        }
    }

    return {
        get data() {
            return data.value
        },
        get errors() {
            return state.errors.value
        },
        get processing() {
            return sending.value
        },
        get refusal() {
            return refusal.value
        },
        set: (name, value) => {
            data.value = { ...data.value, [name]: value }
        },
        send,
        reset: () => {
            data.value = cloneValues(initial)
        },
    }
}
