import type { ActionAnswer, PostAction, SendAction } from './actions'
import type { Translate } from './host'
import type { Messages } from './messages'
import type { Questions } from './questions'
import { reactivity } from './reactivity'
import { firstErrors, isSessionEnd, type FrameWriteAnswer, type FrameWriteBody, type RequestJson } from './requests'
import type { Surface } from './surface'

/** Where the page lists and writes a resource; null for what the person may not do. `:id` stands for the record. */
export interface PageResource {
    list: string | null
    create: string | null
    update: string | null
    delete: string | null
    actions: Record<string, { url: string; confirm: string | null; destructive: boolean; dialog: boolean }>
}

export type RecordId = number | string

export interface ResourceWrites {
    readonly mayCreate: boolean
    readonly mayUpdate: boolean
    readonly mayDelete: boolean
    processing: boolean
    /** The validation errors of the last write, by field. */
    errors: Record<string, string>
    /** The validation errors of the last update of one record, by field; a list of records shows them at its row. */
    errorsOf(id: RecordId): Record<string, string>
    /** Whether the person may run the action or open the dialog. */
    offers(action: string): boolean
    create(data: Record<string, unknown>): Promise<boolean>
    /** Whether the last write met a change somebody else made meanwhile. */
    conflict: boolean
    /** Only the fields to change; `quiet` leaves the page as it is, `version` (of the record as it was read) refuses to overwrite a newer one. */
    update(id: RecordId, data: Record<string, unknown>, options?: { quiet?: boolean; version?: string | null }): Promise<boolean>
    /** Asks first; `quiet` leaves the page as it is, e.g. when its own record goes. */
    remove(id: RecordId, options?: { quiet?: boolean }): Promise<boolean>
    /** Run an action (it asks its question) or open a dialog of the resource. */
    run(action: string, id?: RecordId): Promise<boolean>
    /** Let the person pick a record from its list. */
    pick(onPick: (id: RecordId, values: Record<string, unknown>) => void): void
}

/**
 * A method of the custom page marked #[Tool], as the server offers it to the person.
 */
export interface CustomPageTool {
    url: string
    /** Reads only: answers GET, asks nothing and reads the page not again. */
    readOnly: boolean
    /** What it asks first; null asks nothing. */
    confirm: string | null
    destructive: boolean
}

/**
 * The `custom` prop of every custom page: only what the person may do, the tools by their PHP method.
 */
export interface CustomPageProps<TTools extends string = string> {
    /** `right`: its modal is a panel at the right edge (`modalPosition:` of the YAML). */
    modalPosition?: 'center' | 'right'
    /** Where the page lists and writes its resources (usePageResources). */
    resources?: Record<string, PageResource>
    tools: Partial<Record<TTools, CustomPageTool>>
}

export interface ToolState<TResult = unknown> {
    /** Whether the person may call it. */
    readonly available: boolean
    processing: boolean
    /** The validation errors of the last call, by parameter. */
    errors: Record<string, string>
    /** What the last call answered. */
    data: TResult | null
    /** The address of a read-only tool with its parameters, for a link to the file it answers. */
    url(input?: Record<string, string | number | boolean | null | undefined>): string | undefined
    /** Call the method with its parameters by name; null when it did not run. */
    run(input?: Record<string, unknown>): Promise<TResult | null>
}

export type CustomPage<TTools extends Record<string, unknown>> = { readonly [K in keyof TTools]: ToolState<TTools[K]> }

export interface CustomPageServices extends Pick<Messages, 'flash'>, Pick<Questions, 'ask'> {
    postAction: PostAction
    sendAction: SendAction
    requestJson: RequestJson
    refusalText(body: FrameWriteBody, status: number): string
    translate: Translate
}

/** The page reads its props again and with them every page embedded in it (a form showing the changed record). */
export async function reloadWithEmbedded(surface: Surface): Promise<void> {
    await Promise.allSettled([surface.reload(), ...[...surface.children].map((child) => child.reload())])
}

/** Runs one write after the other: a value changed while another is stored is stored too, in the order it was entered. */
function createQueue(): { run<T>(write: () => Promise<T>): Promise<T>; idle(): boolean } {
    let last: Promise<unknown> = Promise.resolve()
    let waiting = 0

    return {
        run: (write) => {
            waiting++
            const result = last.then(write).finally(() => waiting--)
            last = result.catch(() => undefined)

            return result
        },
        idle: () => waiting === 0,
    }
}

/** The state as another object after every change of its page: a memoised component sees that it changed. */
function afterChange<T extends object>(state: T): T {
    return reactivity.view(state, reactivity.version(state))
}

function isScalar(value: unknown): value is string | number | boolean | null | undefined {
    return value === null || value === undefined || ['string', 'number', 'boolean'].includes(typeof value)
}

function withQuery(url: string, input: Record<string, unknown>): string {
    const entries = Object.entries(input).filter(([, value]) => value !== null && value !== undefined)
    const query = new URLSearchParams(entries.map(([key, value]) => [key, String(value)])).toString()

    return query === '' ? url : `${url}${url.includes('?') ? '&' : '?'}${query}`
}

/**
 * The tools of the custom page by the name of their PHP method: `page.addNote.run({ note })`.
 * A tool that writes asks its question, shows errors at the parameters and reads the page and the
 * pages embedded in it again; a read-only one only answers.
 */
export function createPageTools<TTools extends Record<string, unknown> = Record<string, unknown>>(
    custom: () => CustomPageProps | undefined,
    surface: Surface,
    services: CustomPageServices,
): CustomPage<TTools> {
    const { ask, flash, postAction, requestJson, refusalText } = services
    const states = new Map<string, ToolState>()
    const queue = createQueue()
    /** The last question of each read-only tool: an answer overtaken by a newer one is dropped. */
    const asked = new Map<string, number>()
    /** A double click gets the answer of the call that is under way. */
    const running = new Map<string, Promise<unknown>>()

    function toolOf(name: string): CustomPageTool | undefined {
        return custom()?.tools[name]
    }

    async function read(name: string, tool: CustomPageTool, state: ToolState, input: Record<string, unknown>): Promise<unknown> {
        const ticket = (asked.get(name) ?? 0) + 1
        asked.set(name, ticket)
        state.processing = true

        const answer = await readAnswer(tool, input)

        if (asked.get(name) !== ticket) {
            return null
        }

        state.processing = false
        state.errors = answer.errors

        if (answer.refusal !== null) {
            flash(answer.refusal, 'error')
        }

        state.data = answer.data

        return answer.data
    }

    async function readAnswer(tool: CustomPageTool, input: Record<string, unknown>): Promise<{ data: unknown; errors: Record<string, string>; refusal: string | null }> {
        const entries = Object.entries(input).filter(([, value]) => value !== null && value !== undefined)

        if (!entries.every(([, value]) => isScalar(value))) {
            const answer = await postAction(tool.url, input, { fieldErrors: true, follow: false })
            return { data: answer.ok ? (answer.body.data ?? null) : null, errors: answer.errors, refusal: null }
        }

        const answer = await requestJson('get', withQuery(tool.url, input)).catch((): FrameWriteAnswer => ({ ok: false, status: 0, body: {} }))
        const errors = answer.status === 422 ? firstErrors(answer.body) : {}
        const refused = !answer.ok && Object.keys(errors).length === 0 && !isSessionEnd(answer.status)

        return { data: answer.ok ? (answer.body.data ?? null) : null, errors, refusal: refused ? refusalText(answer.body, answer.status) : null }
    }

    async function write(tool: CustomPageTool, state: ToolState, input: Record<string, unknown>): Promise<unknown> {
        state.processing = true

        try {
            const answer = await postAction(tool.url, input, { fieldErrors: true, follow: false })
            state.errors = answer.errors

            if (!answer.ok) {
                return null
            }

            state.data = answer.body.data ?? null

            // A tool that answered a page goes on to it; else the page reads again.
            if (answer.redirect) {
                surface.follow({ url: answer.redirect })
            } else {
                await reloadWithEmbedded(surface)
            }

            return state.data
        } finally {
            state.processing = false
        }
    }

    function stateOf(name: string): ToolState {
        let state = states.get(name)

        if (state) {
            return state
        }

        state = reactivity.within(pageTools, () =>
            reactivity.object({
                get available() {
                    return toolOf(name) !== undefined
                },
                processing: false,
                errors: {},
                data: null,
                url(input: Record<string, unknown> = {}): string | undefined {
                    const tool = toolOf(name)

                    return tool ? withQuery(tool.url, input) : undefined
                },
                async run(input: Record<string, unknown> = {}): Promise<unknown> {
                    const tool = toolOf(name)
                    const self = stateOf(name)

                    if (!tool) {
                        return null
                    }

                    const key = JSON.stringify([name, input])
                    const under = running.get(key)

                    if (under) {
                        return under
                    }

                    const call = (async () => {
                        if (!(await ask(tool.confirm, { destructive: tool.destructive }))) {
                            return null
                        }

                        return tool.readOnly ? read(name, tool, self, input) : queue.run(() => write(tool, self, input))
                    })().finally(() => running.delete(key))
                    running.set(key, call)

                    return call
                },
            }),
        ) as ToolState
        states.set(name, state)

        return state
    }

    const pageTools = new Proxy({} as CustomPage<TTools>, {
        get: (_target, name) => (typeof name === 'string' ? afterChange(stateOf(name)) : undefined),
    })

    return pageTools
}

/**
 * The resources a custom page names, by key: `resources.invoice_position.create({ … })`.
 * Every write goes through the routes of the resource and reads the page again.
 */
export function createPageResources<TKey extends string = string>(
    custom: () => { resources?: Partial<Record<TKey, PageResource>> } | undefined,
    surface: Surface,
    services: CustomPageServices,
): Record<TKey, ResourceWrites> {
    const { ask, postAction, sendAction, translate } = services
    const states = new Map<string, ResourceWrites>()
    /** One queue for the page: an action waits for the values entered before it. */
    const queue = createQueue()
    let stale = false
    let refused = 0

    function writesOf(key: string): ResourceWrites {
        const existing = states.get(key)

        if (existing) {
            return existing
        }

        const resource = (): PageResource | undefined => custom()?.resources?.[key as TKey]
        const address = (template: string, id?: RecordId): string => template.replace(/:id|%3Aid/i, String(id ?? ''))

        /** Whether one of the steps that must not run twice (create, delete, an action) is under way. */
        let stepping = false

        async function send(write: () => Promise<ActionAnswer>, { quiet = false, id }: { quiet?: boolean | undefined; id?: RecordId } = {}): Promise<boolean> {
            waiting++
            state.processing = true

            try {
                return await queue.run(async () => {
                    const answer = await write()
                    state.errors = answer.errors
                    state.conflict = answer.body.conflict === true

                    if (id !== undefined) {
                        errorsById[String(id)] = answer.errors
                    }
                    if (!answer.ok) {
                        refused++
                    }
                    if (answer.ok && !quiet) {
                        stale = true
                    }

                    return answer.ok
                })
            } finally {
                waiting--

                // Read once for all writes that waited, so no older answer replaces what is still to be stored.
                if (queue.idle() && stale) {
                    stale = false
                    await reloadWithEmbedded(surface)
                }
                state.processing = waiting > 0
            }
        }

        async function once(step: () => Promise<boolean>): Promise<boolean> {
            if (stepping) {
                return false
            }

            stepping = true

            try {
                return await step()
            } finally {
                stepping = false
            }
        }

        let waiting = 0
        const errorsById = reactivity.within(pageResources, () => reactivity.object<Record<string, Record<string, string>>>({}))
        const state: ResourceWrites = reactivity.within(pageResources, () =>
            reactivity.object({
                get mayCreate() {
                    return !!resource()?.create
                },
                get mayUpdate() {
                    return !!resource()?.update
                },
                get mayDelete() {
                    return !!resource()?.delete
                },
                processing: false,
                conflict: false,
                errors: {},
                errorsOf: (id: RecordId) => errorsById[String(id)] ?? {},
                offers: (action: string) => resource()?.actions[action] !== undefined,
                async create(data: Record<string, unknown>) {
                    const url = resource()?.create

                    return url ? once(() => send(() => postAction(url, { record: data }, { fieldErrors: true, follow: false }))) : false
                },
                async update(id: RecordId, data: Record<string, unknown>, options: { quiet?: boolean | undefined; version?: string | null | undefined } = {}) {
                    const url = resource()?.update
                    const body = options.version ? { record: data, version: options.version } : { record: data }

                    return url ? send(() => sendAction('put', address(url, id), body, { fieldErrors: true, follow: false }), { quiet: options.quiet, id }) : false
                },
                async remove(id: RecordId, options: { quiet?: boolean | undefined } = {}) {
                    const url = resource()?.delete

                    if (!url || !(await ask(translate('Really delete?'), { destructive: true }))) {
                        return false
                    }

                    return once(() => send(() => sendAction('delete', address(url, id), {}, { follow: false }), options))
                },
                async run(action: string, id?: RecordId) {
                    const step = resource()?.actions[action]

                    if (!step) {
                        return false
                    }
                    if (step.dialog) {
                        surface.follow({ url: address(step.url, id), modal: true }, { onClose: () => void reloadWithEmbedded(surface) })

                        return true
                    }
                    // An action never runs on values of which the server just refused one.
                    const refusedBefore = refused

                    if (!(await ask(step.confirm, { destructive: step.destructive }))) {
                        return false
                    }

                    let redirect: string | null = null
                    const ran = await once(() =>
                        send(
                            async () => {
                                if (refused !== refusedBefore) {
                                    return { ok: false, redirect: null, body: {}, errors: {} }
                                }

                                const answer = await postAction(address(step.url, id), { data: {} }, { follow: false })
                                redirect = answer.redirect

                                return answer
                            },
                            { quiet: true },
                        ),
                    )

                    if (redirect) {
                        surface.follow({ url: redirect })
                    } else if (ran) {
                        await reloadWithEmbedded(surface)
                    }

                    return ran
                },
                pick(onPick: (id: RecordId, values: Record<string, unknown>) => void) {
                    const url = resource()?.list

                    if (url) {
                        surface.follow(
                            { url: `${url}${url.includes('?') ? '&' : '?'}select=1`, modal: true },
                            { onSelect: (row) => onPick(/^\d+$/.test(String(row.id)) ? Number(row.id) : String(row.id), row.values) },
                        )
                    }
                },
            }),
        ) as ResourceWrites
        states.set(key, state)

        return state
    }

    const pageResources = new Proxy({} as Record<TKey, ResourceWrites>, {
        get: (_target, name) => (typeof name === 'string' ? afterChange(writesOf(name)) : undefined),
    })

    return pageResources
}
