import { createFrameWrite, createRequestJson, REQUEST_TIMEOUT, refusalOf, type FrameWriteBody } from '../core/requests'
import { host } from './host'
import { __ } from './i18n'
import { sessionEnded } from './session'
import { leave } from './transport'

export { firstErrors, parseBody } from '../core/requests'
export type { FrameWriteAnswer, FrameWriteBody } from '../core/requests'

let requestTimeout = REQUEST_TIMEOUT

/** How long a request of a form, list or step may take, in milliseconds; 0 waits for ever. */
export function setRequestTimeout(milliseconds: number): void {
    requestTimeout = Math.max(0, milliseconds)
}

export const requestJson = createRequestJson({
    host,
    sessionEnded: () => sessionEnded(),
    leave: (url, reason) => leave(url, reason),
    timeout: () => requestTimeout,
    translate: (key) => __(key),
})

export const frameWrite = createFrameWrite(requestJson)

/** What a refused request says: its message, or the first validation error. */
export function refusalText(body: FrameWriteBody, status: number): string {
    return refusalOf(body, status, __)
}
