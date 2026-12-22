import type { Host } from './host'
import type { Messages } from './messages'
import { firstErrors, isSessionEnd, type FrameWriteAnswer, type FrameWriteBody, type RequestJson } from './requests'

/** An action answers what to tell the person; the calling page decides what to read again. */
export interface ActionAnswer {
    ok: boolean
    redirect: string | null
    /** The answer: `close: false` keeps a dialog open on `redirect` (its answer or the dialog that follows). */
    body: FrameWriteBody
    /** With `fieldErrors`: the validation errors by field, shown at the fields instead of as a message. */
    errors: Record<string, string>
}

export interface ActionOptions {
    /** Hand validation errors back by field instead of flashing the first one. */
    fieldErrors?: boolean
    /** Visit `redirect` of the answer (default); off, the caller decides. */
    follow?: boolean
}

export type SendAction = (method: 'post' | 'put' | 'patch' | 'delete', url: string, data?: Record<string, unknown>, options?: ActionOptions) => Promise<ActionAnswer>

export type PostAction = (url: string, data?: Record<string, unknown>, options?: ActionOptions) => Promise<ActionAnswer>

export interface ActionServices extends Pick<Messages, 'flash' | 'flashFromPage'> {
    host: Host
    requestJson: RequestJson
    refusalText(body: FrameWriteBody, status: number): string
}

export function createSendAction(services: ActionServices): SendAction {
    /** A double click gets the answer of the request that is under way. */
    const running = new Map<string, Promise<ActionAnswer>>()

    const send: SendAction = async (method, url, data = {}, options = {}) => {
        const answer = await services.requestJson(method, url, data).catch((): FrameWriteAnswer => ({ ok: false, status: 0, body: {} }))
        const body = answer.body

        if (answer.ok) {
            services.flashFromPage(body.flash)

            if (body.redirect && options.follow !== false) {
                services.host.visit(body.redirect)
            }

            return { ok: true, redirect: body.redirect ?? null, body, errors: {} }
        }

        const errors = options.fieldErrors && answer.status === 422 ? firstErrors(body) : {}

        if (Object.keys(errors).length === 0 && !isSessionEnd(answer.status) && !body.location) {
            services.flash(services.refusalText(body, answer.status), 'error')
        }

        return { ok: false, redirect: null, body, errors }
    }

    return (method, url, data, options) => {
        const key = JSON.stringify([method, url, data ?? {}])
        const answer = running.get(key) ?? send(method, url, data, options).finally(() => running.delete(key))
        running.set(key, answer)

        return answer
    }
}
