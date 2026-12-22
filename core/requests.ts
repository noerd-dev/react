import { isOwnAddress } from './address'
import { FRAME_HEADER, loadFrame, type FrameKind, type FrameOutcome, type FrameResponse, type FrameTransport } from './frames'
import type { Host, HostRequest, Translate } from './host'

/** What a write inside a frame answers, and what a refused one says. */
export interface FrameWriteBody {
    redirect?: string | null
    flash?: { message?: string | null; downloads?: string[] } | null
    /** Whether the frame is done and closes (a dialog page). */
    close?: boolean
    /** Why the server refused the write (a refusal of the domain, a conflict). */
    message?: string
    conflict?: boolean
    /** The page to load in full: the person works in another tenant by now. */
    location?: string
    errors?: Record<string, string[] | string>
    /** What a tool of a custom page answered. */
    data?: unknown
}

export type FrameWriteAnswer = { ok: true; status: number; body: FrameWriteBody } | { ok: false; status: number; body: FrameWriteBody }

export type RequestJson = (method: HostRequest['method'], url: string, data?: unknown, headers?: Record<string, string>) => Promise<FrameWriteAnswer>

export type FrameWrite = (method: HostRequest['method'], url: string, data: unknown, kind: 'page' | FrameKind) => Promise<FrameWriteAnswer>

/** Whether an answer says that the session ended (401) or its token expired (419). */
export function isSessionEnd(status: number): boolean {
    return status === 401 || status === 419
}

/** The JSON of an answer; a body that is no JSON reads as empty. */
export function parseBody(data: unknown): FrameWriteBody {
    try {
        return ((typeof data === 'string' ? JSON.parse(data) : data) ?? {}) as FrameWriteBody
    } catch {
        return {}
    }
}

/** The validation messages of an answer, one per field. */
export function firstErrors(body: FrameWriteBody): Record<string, string> {
    return Object.fromEntries(Object.entries(body.errors ?? {}).map(([key, value]) => [key, Array.isArray(value) ? (value[0] ?? '') : value]))
}

/** What a refused request says: its message, or the first validation error. */
export function refusalOf(body: FrameWriteBody, status: number, translate: Translate): string {
    return (
        Object.values(firstErrors(body)).find((error) => error !== '') || body.message || (status === 403 ? translate('This action is unauthorized.') : translate('The action could not be completed.'))
    )
}

/** How long a JSON request may take before it is given up, in milliseconds. */
export const REQUEST_TIMEOUT = 30_000

/** A request that answers JSON; an ended session, a page of another tenant and a server that does not answer are dealt with here, for every caller. */
export function createRequestJson({
    host,
    sessionEnded,
    leave,
    timeout = () => REQUEST_TIMEOUT,
    translate = (key) => key,
}: {
    host: Host
    sessionEnded: () => void
    leave: (url: string | null, reason: 'version' | 'tenant') => void
    /** Milliseconds; 0 waits for ever. */
    timeout?: () => number
    translate?: Translate
}): RequestJson {
    return async (method, url, data, headers = {}) => {
        const limit = timeout()
        const controller = limit > 0 ? new AbortController() : null
        const timer = controller === null ? null : setTimeout(() => controller.abort(), limit)

        try {
            const response = await host.request({
                method,
                url,
                data: data === undefined ? undefined : JSON.stringify(data),
                headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest', ...headers },
                ...(controller === null ? {} : { signal: controller.signal }),
            })

            // A page instead of data: the request was led somewhere else and nothing says that it was done.
            if (/^text\/html/i.test(response.headers?.['content-type'] ?? '')) {
                return { ok: false, status: 0, body: {} }
            }

            return { ok: true, status: response.status ?? 200, body: parseBody(response.data) }
        } catch (error) {
            // The write may have been stored all the same: the person has to look before trying again.
            if (controller?.signal.aborted) {
                return { ok: false, status: 0, body: { message: translate('The server did not answer in time. Check whether it was done before you try again.') } }
            }

            const response = (error as { response?: { status?: number; data?: unknown } }).response

            if (!response || typeof response.status !== 'number') {
                throw error
            }

            const body = parseBody(response.data)

            if (isSessionEnd(response.status)) {
                sessionEnded()
            }
            if (response.status === 409 && body.location) {
                leave(body.location, 'tenant')
            }

            return { ok: false, status: response.status, body }
        } finally {
            if (timer !== null) {
                clearTimeout(timer)
            }
        }
    }
}

/** The write of a form: a frame names itself, the browser page is answered as data too. */
export function createFrameWrite(requestJson: RequestJson): FrameWrite {
    return (method, url, data, kind) => requestJson(method, url, data, kind === 'page' ? {} : { [FRAME_HEADER]: kind })
}

export interface FormChange {
    field: string
    modelId: string | number | null
    record: Record<string, unknown>
}

/** A related record by its id, as a relation field shows it. */
export interface NamedRelation {
    id: string | number
    title: string
    record?: Record<string, unknown> | null | undefined
}

export interface FormChangeAnswer {
    values: Record<string, unknown>
    /** The records behind filled-in ids, by field. */
    relations?: Record<string, NamedRelation>
}

export type AskFormChange = (url: string, data: FormChange) => Promise<FormChangeAnswer | null>

/** Ask the server what the form fills in after a watched field changed; null when it answers nothing. */
export function createAskFormChange(requestJson: RequestJson): AskFormChange {
    return async (url, data) => {
        const answer = await requestJson('post', url, data).catch(() => null)
        const { values, relations } = (answer?.ok ? answer.body : {}) as Partial<FormChangeAnswer>

        return values ? { values, ...(relations ? { relations } : {}) } : null
    }
}

export type RequestFrame = (url: string, kind: FrameKind, partial?: { only: string[]; component: string }) => Promise<FrameOutcome>

/** Frame requests go through Inertia's HTTP client: the same XSRF handling and interceptors as every visit. */
export function createFrameRequests(host: Host): { transport: FrameTransport; requestFrame: RequestFrame } {
    const transport: FrameTransport = async (request) => {
        try {
            return (await host.request({ method: request.method, url: request.url, headers: request.headers })) as FrameResponse
        } catch (error) {
            const response = (error as { response?: FrameResponse }).response

            if (response && typeof response.status === 'number') {
                return { ...response, data: typeof response.data === 'string' ? response.data : JSON.stringify(response.data) }
            }

            throw error
        }
    }

    let version: string | null = null

    return {
        transport,
        requestFrame: async (url, kind, partial) => {
            // The page of a frame names components and props: never one of another site.
            if (!isOwnAddress(url)) {
                throw new Error(`The address [${url}] is not one of this host.`)
            }

            try {
                // Remembered for calls while no page can be read.
                version = host.page().version ?? version
            } catch {
                // Outside a page: the last known version.
            }

            return loadFrame(transport, { url, kind, version, only: partial?.only, component: partial?.component })
        },
    }
}
