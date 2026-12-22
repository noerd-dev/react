/** A frame asks for a page with the Inertia protocol plus one header. */

export type FrameKind = 'modal' | 'embed'

export const FRAME_HEADER = 'X-Noerd-Frame'

/** The part of an Inertia page object a frame needs. */
export interface FramePage {
    component: string
    props: Record<string, unknown>
    url: string
    version: string | null
}

export interface FrameResponse {
    status: number
    data: string
    headers: Record<string, string | undefined>
}

/** Sends one request; answers with the response whatever its status. */
export type FrameTransport = (request: { method: 'get'; url: string; headers: Record<string, string> }) => Promise<FrameResponse>

export interface FrameRequest {
    url: string
    kind: FrameKind
    /** The asset version of the page beneath (`usePage().version`). */
    version: string | null
    /** A partial reload: the props to ask for, of the page `component`. */
    only?: string[] | undefined
    component?: string | undefined
}

/** The page, `leave` when the whole browser page has to load anew (`url` null: the address it shows), `expired` when the session ended. */
export type FrameOutcome = { type: 'page'; page: FramePage } | { type: 'leave'; url: string | null; reason: 'version' | 'tenant' } | { type: 'expired' }

export class FrameError extends Error {
    constructor(
        public status: number,
        public body: string,
    ) {
        super(`The frame request failed with status ${status}.`)
    }
}

export function frameHeaders(request: FrameRequest): Record<string, string> {
    const headers: Record<string, string> = {
        Accept: 'text/html, application/xhtml+xml',
        'X-Requested-With': 'XMLHttpRequest',
        'X-Inertia': 'true',
        [FRAME_HEADER]: request.kind,
    }

    if (request.version) {
        headers['X-Inertia-Version'] = request.version
    }

    if (request.only && request.only.length > 0 && request.component) {
        headers['X-Inertia-Partial-Component'] = request.component
        headers['X-Inertia-Partial-Data'] = request.only.join(',')
    }

    return headers
}

function header(response: FrameResponse, name: string): string | undefined {
    const wanted = name.toLowerCase()
    const key = Object.keys(response.headers).find((candidate) => candidate.toLowerCase() === wanted)

    return key ? response.headers[key] : undefined
}

export async function loadFrame(transport: FrameTransport, request: FrameRequest): Promise<FrameOutcome> {
    const response = await transport({ method: 'get', url: request.url, headers: frameHeaders(request) })

    // Inertia answers 409 and names the page to load in full: with its version for new assets, else for another tenant.
    if (response.status === 409) {
        return { type: 'leave', url: header(response, 'X-Inertia-Location') ?? null, reason: header(response, 'X-Inertia-Version') === undefined ? 'tenant' : 'version' }
    }

    // The session ended (401) or its token expired (419): the page beneath keeps its input.
    if (response.status === 401 || response.status === 419) {
        return { type: 'expired' }
    }

    if (response.status < 200 || response.status >= 300 || !header(response, 'X-Inertia')) {
        throw new FrameError(response.status, response.data)
    }

    return { type: 'page', page: JSON.parse(response.data) as FramePage }
}

/** The props of a partial reload laid over the ones the frame shows. */
export function mergeFramePage(current: FramePage | null, next: FramePage, partial: boolean): FramePage {
    return partial && current && current.component === next.component ? { ...next, props: { ...current.props, ...next.props } } : next
}

/** What a write inside a frame answers: the controller's redirect as data. */
export interface FrameWriteResult {
    /** Where the controller redirects to; null when it sends back (`back()`): stay and read again. */
    redirect: string | null
    /** What the controller flashed. */
    flash?: { message?: string | null; downloads?: string[] } | null
}
