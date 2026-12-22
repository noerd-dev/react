import { router } from '@inertiajs/react'
import { leavePage } from '../core/address'
import { isSessionEnd } from '../core/requests'
import { remind } from './flash'
import { __ } from './i18n'
import { hasUnsaved } from './leaving'

export { isSessionEnd }

/** The session ended: what was entered stays on the page, signing in happens in another tab. */
export function sessionEnded(): void {
    remind(__('Your session has ended. Sign in again in a new tab, then repeat the step here: your input is kept.'), {
        link: { text: __('Sign in'), url: window.location.pathname + window.location.search },
    })
}

/** A write, and every request beside input that is not saved, leaves the page as it is; else the person goes to sign in. */
export function keepPageAfterSessionEnd(): void {
    let last: { method: string; url: string; async: boolean } | null = null

    router.on('start', ({ detail: { visit } }) => {
        last = { method: visit.method, url: String(visit.url), async: visit.async }
    })

    router.on('httpException', (event) => {
        if (!isSessionEnd(event.detail.response.status)) {
            return
        }

        event.preventDefault()

        if (last?.method === 'get' && !hasUnsaved()) {
            leavePage(last.async ? null : last.url)
        } else {
            sessionEnded()
        }
    })
}
