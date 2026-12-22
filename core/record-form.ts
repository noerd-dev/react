import { createFormState, visitAfterWrite } from './form-state'
import type { Host } from './host'
import { cloneValues, conflicts, getPath, mergeRecord, pickFields, sameInput, sameValue, withPath } from './merge'
import type { Messages } from './messages'
import type { Questions } from './questions'
import { reactivity, type Derived } from './reactivity'
import { firstErrors, isSessionEnd, type AskFormChange, type FrameWrite, type NamedRelation } from './requests'
import type { Surface } from './surface'
import type { CurrencyConfig, DetailData } from './types/detail'
import type { ServerValue, ServerValues } from './types/values'
import { claimUnsaved } from './unsaved'

/** The form of a record: a visit of the browser page, or a write of its own in a frame. */
export interface RecordForm {
    /** The values the fields are bound to; `set()` writes them. */
    readonly values: Readonly<ServerValues>
    readonly errors: Record<string, string[]>
    readonly processing: boolean
    /** The last save was refused by the validation. */
    readonly failed: boolean
    /** Why the server refused a write (a record changed meanwhile, a deletion others depend on). */
    readonly refusal: string | null
    /** The save was refused because somebody else changed the record meanwhile. */
    readonly conflict: boolean
    readonly currency: CurrencyConfig
    readonly language: string | null
    get<T = ServerValue>(path: string): T
    set(path: string, value: unknown): void
    /** Whether the fields hold input that is not saved. */
    dirty(): boolean
    /** A field is not ready to be saved (an unreadable amount, a running upload) and why; null once it is. */
    hold(field: string, reason: string | null): void
    /** `confirm` replaces the question of the page (`saveConfirm`) for this save; null asks nothing. */
    save(options?: SaveOptions): Promise<boolean>
    /** Save over the change of somebody else: only what the person changed is sent, every other field keeps the stored value. */
    overwrite(): Promise<boolean>
    destroy(): Promise<boolean>
    /** Fill in what `ask` answers to the values of now; a field the person changed meanwhile keeps its own. */
    fillFrom(ask: (values: ServerValues) => Promise<Record<string, unknown> | null | undefined>): Promise<void>
    /** The related records behind ids that were filled in, by field; a relation field shows the one of its value. */
    readonly relations: Record<string, NamedRelation>
    nameRelations(relations: Record<string, NamedRelation> | null | undefined): void
}

export interface SaveOptions {
    confirm?: string | null
}

/** How long the form waits after the last change of a watched field before it asks the server. */
export const CHANGE_DELAY_MS = 300

export const DEFAULT_CURRENCY: CurrencyConfig = {
    code: 'EUR',
    symbol: '€',
    decimal_separator: ',',
    thousands_separator: '.',
    symbol_position: 'after',
}

export interface RecordFormServices extends Pick<Messages, 'flashFromPage'>, Pick<Questions, 'ask'> {
    host: Host
    frameWrite: FrameWrite
    askFormChange: AskFormChange
}

export interface RecordFormMessages {
    failed: string
    /** The record is stored, but its form could not be loaded again. */
    unread?: string
}

/** The stored values as a map; an empty record may arrive as a JSON list. */
function storedValues(record: unknown): ServerValues {
    return record !== null && typeof record === 'object' && !Array.isArray(record) ? cloneValues(record as ServerValues) : {}
}

export function createRecordForm(detail: Derived<DetailData>, surface: Surface, messages: RecordFormMessages, services: RecordFormServices): RecordForm {
    const { ask, flashFromPage } = services
    const form = reactivity.object({ record: storedValues(detail.value.record), version: detail.value.version ?? null })
    const state = createFormState()
    const { sending } = state
    const failed = reactivity.cell(false)
    const refusal = reactivity.cell<string | null>(null)
    const conflict = reactivity.cell(false)
    let baseline = cloneValues(form.record)
    /** The person changed a field somebody else changed meanwhile: the version stays the old one, so a save meets the conflict. */
    let conflicted = false
    /** What the server accepted while the stored record is not here yet. */
    let accepted: ServerValues | null = null
    /** Reads the form of a stored record again after that failed; a save does this first instead of storing twice. */
    let readAgain: (() => Promise<boolean>) | null = null
    let running = false
    const held = new Map<string, string>()

    const sent = (): { record: ServerValues; version: DetailData['version'] } => ({ record: cloneValues(pickFields(form.record, detail.value.form.fields)), version: form.version })

    /** What the person changed, without a version; a related record (`address.city`) is sent whole, as the server stores it whole. */
    function changes(): { record: ServerValues } {
        const { fields } = detail.value.form
        const part = (field: string): string => (field.startsWith('custom_attributes.') ? field : field.split('.')[0]!)
        const changed = new Set(fields.filter((field) => !sameInput(getPath(form.record, field), getPath(baseline, field))).map(part))

        return {
            record: cloneValues(
                pickFields(
                    form.record,
                    fields.filter((field) => changed.has(part(field))),
                ),
            ),
        }
    }

    /** The record is read again: what changes in the form is no change of the person's. */
    let reading = false

    function showStored(record: ServerValues): void {
        reading = true
        form.record = record
        reading = false
    }

    /** The form is in step with the stored record again; what was entered since `submitted` stays. */
    function takeStored(submitted: ServerValues): void {
        const stored = storedValues(detail.value.record)
        showStored(mergeRecord(form.record, submitted, stored))
        form.version = detail.value.version ?? null
        baseline = cloneValues(stored)
        accepted = null
        conflicted = false
    }

    /** The server accepted what was sent; `before` is the record shown then. */
    function adopt(submitted: ServerValues, before: unknown): void {
        if (detail.value.record === before) {
            baseline = submitted
            accepted = submitted
        } else {
            takeStored(submitted)
        }
    }

    /** The record was deleted: nothing is left to save. */
    let gone = false

    function dirty(): boolean {
        return !gone && detail.value.form.fields.some((field) => !sameInput(getPath(form.record, field), getPath(baseline, field)))
    }

    claimUnsaved(surface, dirty)

    // A reread record keeps the person's own input; everything else follows the server.
    reactivity.watch(
        () => detail.value.record,
        (record) => {
            if (accepted) {
                takeStored(accepted)

                return
            }

            const stored = storedValues(record)
            conflicted ||= conflicts(form.record, baseline, stored)
            showStored(mergeRecord(form.record, baseline, stored))
            form.version = conflicted ? form.version : (detail.value.version ?? null)
            baseline = cloneValues(stored)
        },
    )

    /** The server is filling in fields: no change of the person's. */
    let filling = false

    // A field the person corrects loses the message of the server about it; the next save asks again.
    reactivity.watch(
        () => detail.value.form.fields.map((field) => JSON.stringify(getPath(form.record, field) ?? null)),
        (now, before) => {
            if (filling || before === undefined || Object.keys(state.errors.value).length === 0) {
                return
            }

            const changed = detail.value.form.fields.filter((field, index) => now[index] !== before[index])
            const remaining = Object.entries(state.errors.value).filter(([name]) => !changed.some((field) => name === field || name.startsWith(`${field}.`)))

            if (changed.length > 0 && remaining.length !== Object.keys(state.errors.value).length) {
                state.refuse(Object.fromEntries(remaining))

                // No marked field is left: the notice above the buttons goes with the last message.
                if (remaining.length === 0) {
                    failed.value = false
                }
            }
        },
    )

    // A watched field changed: the server answers what to fill in, once the typing paused.
    const pending = new Map<string, ReturnType<typeof setTimeout>>()
    const asked = new Map<string, number>()
    const fills = new Set<Promise<void>>()

    function askFor(field: string): void {
        const filled = fillAfterChange(field).finally(() => fills.delete(filled))
        fills.add(filled)
    }

    /** A save waits for what the server still fills in. */
    async function filledIn(): Promise<void> {
        await reactivity.settled()

        for (const [field, timer] of [...pending]) {
            clearTimeout(timer)
            askFor(field)
        }

        while (fills.size > 0) {
            await Promise.all(fills)
        }
    }

    reactivity.watch(
        () => (detail.value.form.watch ?? []).map((field) => JSON.stringify(getPath(form.record, field) ?? null)),
        (now, before) => {
            if (filling || reading || !detail.value.urls.change) {
                return
            }

            ;(detail.value.form.watch ?? []).forEach((field, index) => {
                if (before !== undefined && now[index] !== before[index]) {
                    clearTimeout(pending.get(field))
                    pending.set(
                        field,
                        setTimeout(() => askFor(field), CHANGE_DELAY_MS),
                    )
                }
            })
        },
    )

    const relations = reactivity.cell<Record<string, NamedRelation>>({})

    function nameRelations(named: Record<string, NamedRelation> | null | undefined): void {
        relations.value = { ...relations.value, ...named }
    }

    /** A changed value gives everything around it another identity, so what memoises sees it. */
    function write(path: string, value: unknown): void {
        if (!Object.is(getPath(form.record, path), value)) {
            form.record = withPath(form.record, path, value)
        }
    }

    function fillIn(values: Record<string, unknown>, before: ServerValues): void {
        for (const [path, value] of Object.entries(values)) {
            if (sameValue(getPath(form.record, path), getPath(before, path))) {
                write(path, value)
            }
        }
    }

    async function fillAfterChange(field: string): Promise<void> {
        pending.delete(field)
        const url = detail.value.urls.change

        if (!url) {
            return
        }

        const ticket = (asked.get(field) ?? 0) + 1
        asked.set(field, ticket)
        const before = cloneValues(form.record)
        const answer = await services.askFormChange(url, { field, modelId: detail.value.page.modelId, record: pickFields(form.record, detail.value.form.fields) })

        // The field changed again meanwhile: the answer to come counts.
        if (!answer || asked.get(field) !== ticket || pending.has(field)) {
            return
        }

        filling = true
        nameRelations(answer.relations)
        fillIn(answer.values, before)
        await reactivity.settled()
        filling = false
    }

    /** One write at a time: a second key press or click while one is under way does nothing. */
    async function once(write: () => Promise<boolean>): Promise<boolean> {
        if (running) {
            return false
        }

        running = true

        try {
            return await write()
        } finally {
            running = false
        }
    }

    /** The messages of what is not ready; false when a field holds the save back. */
    function ready(): boolean {
        if (held.size > 0) {
            state.refuse(Object.fromEntries(held))
            failed.value = true
        }

        return held.size === 0
    }

    function hold(field: string, reason: string | null): void {
        if (reason !== null) {
            held.set(field, reason)
        } else if (held.has(field)) {
            const told = held.get(field)!
            held.delete(field)

            // The message of the server for the field is none of ours.
            if (state.errors.value[field]?.[0] === told) {
                state.refuse(Object.fromEntries(Object.entries(state.errors.value).filter(([name]) => name !== field)))

                if (Object.keys(state.errors.value).length === 0) {
                    failed.value = false
                }
            }
        }
    }

    /** The stored record in the form; a failure keeps the input and is made up for by the next save. */
    async function readStored(read: () => Promise<boolean>, submitted: ServerValues, before: unknown): Promise<boolean> {
        const loaded = (await read()) !== false

        if (loaded) {
            readAgain = null
            adopt(submitted, before)
        } else {
            readAgain = () => readStored(read, submitted, before)
            refusal.value = messages.unread ?? messages.failed
        }

        return loaded
    }

    async function save(options: SaveOptions = {}, overwriting = false): Promise<boolean> {
        failed.value = false
        refusal.value = null
        conflict.value = false

        if (readAgain) {
            sending.value = true

            try {
                if (!(await readAgain())) {
                    return false
                }
            } finally {
                sending.value = false
            }

            if (!dirty()) {
                return true
            }
        }

        if (!ready()) {
            return false
        }

        const url = detail.value.urls.save
        const method = detail.value.urls.method ?? (detail.value.page.modelId === null ? 'post' : 'put')

        // A record to read has nothing to save.
        if (!url) {
            return false
        }

        // The dialog of an action that confirms asks before it is sent.
        if (!overwriting && !(await ask(options.confirm !== undefined ? options.confirm : detail.value.page.saveConfirm))) {
            return false
        }

        sending.value = true
        state.clearErrors()
        await filledIn()

        const submitted = cloneValues(form.record)
        const before = detail.value.record

        try {
            const answer = await services.frameWrite(method, url, overwriting ? changes() : sent(), surface.kind)

            if (!answer.ok) {
                if (answer.status === 422 && Object.keys(answer.body.errors ?? {}).length > 0) {
                    state.refuse(firstErrors(answer.body))
                    failed.value = true
                } else if (!isSessionEnd(answer.status)) {
                    // A refusal of the domain or a version conflict names its reason.
                    refusal.value = answer.body.message || messages.failed
                    conflict.value = answer.body.conflict === true
                }

                return false
            }

            // What was sent is stored, whether or not it can be read again.
            accepted = submitted
            baseline = submitted

            // A dialog the server is done with closes; the pages beneath read again.
            if (answer.body.close && surface.kind !== 'page') {
                adopt(submitted, before)
                flashFromPage(answer.body.flash)
                await surface.changed()
                // A frame goes on to the record the step names, else it closes.
                if (answer.body.redirect) {
                    await surface.visit(answer.body.redirect)
                } else {
                    surface.close()
                }

                return true
            }

            // On to where the controller redirects to: the form of the stored record.
            const redirect = answer.body.redirect
            const loaded = await readStored(() => visitAfterWrite(surface, services.host, redirect), submitted, before)

            if (loaded) {
                flashFromPage(answer.body.flash)
            }
            await surface.changed()

            return loaded
        } catch {
            refusal.value = messages.failed

            return false
        } finally {
            sending.value = false
        }
    }

    async function destroy(): Promise<boolean> {
        const url = detail.value.urls.destroy
        refusal.value = null
        conflict.value = false

        if (!url) {
            return false
        }

        sending.value = true

        try {
            const answer = await services.frameWrite('delete', url, undefined, surface.kind)

            if (!answer.ok) {
                if (!isSessionEnd(answer.status)) {
                    refusal.value = answer.body.message || messages.failed
                }

                return false
            }

            flashFromPage(answer.body.flash)
            gone = true

            if (surface.kind === 'page') {
                await visitAfterWrite(surface, services.host, answer.body.redirect, { preserveState: false, preserveScroll: false })
            } else if (surface.removed) {
                await surface.removed()
            } else {
                await surface.changed()
                surface.close()
            }

            return true
        } catch {
            refusal.value = messages.failed

            return false
        } finally {
            sending.value = false
        }
    }

    return {
        get values() {
            return form.record
        },
        get errors() {
            return state.errors.value
        },
        get processing() {
            return sending.value
        },
        get failed() {
            return failed.value
        },
        get refusal() {
            return refusal.value
        },
        get conflict() {
            return conflict.value
        },
        get currency() {
            return detail.value.form.currency ?? DEFAULT_CURRENCY
        },
        get language() {
            return detail.value.form.language ?? null
        },
        get relations() {
            return relations.value
        },
        get: <T>(path: string) => getPath(form.record, path) as T,
        set: write,
        dirty,
        hold,
        save: (options) => once(() => save(options)),
        overwrite: () => once(() => save({}, true)),
        destroy: () => once(destroy),
        nameRelations,
        fillFrom: async (ask) => {
            const before = cloneValues(form.record)
            fillIn((await ask(cloneValues(before))) ?? {}, before)
        },
    }
}
