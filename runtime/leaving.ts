import { router as inertia, type router as inertiaRouter } from '@inertiajs/react'
import { leavePage } from '../core/address'
import { createLeaving } from '../core/leaving'
import { ask } from './confirm'
import { remind } from './flash'
import { hasBackgroundVisit, host } from './host'
import { __ } from './i18n'

type Router = typeof inertiaRouter

const sources = new Set<() => boolean>()

/** Name a source of input that is not saved: the browser page, the modal stack. */
export function watchUnsaved(unsaved: () => boolean): void {
    sources.add(unsaved)
}

const KEPT = {
    version: 'A new version of the application is available. Save your input, then reload the page.',
    tenant: 'You now work in another company in another tab. This page keeps your input, but it cannot be saved here any more.',
} as const

const leaving = createLeaving({
    unsaved: () => [...sources].some((unsaved) => unsaved()),
    page: () => host.page().url,
    ask: () => ask(__('Discard the changes?'), { destructive: true }),
    keep: (reason) => remind(__(KEPT[reason]), { action: { text: __('Reload'), run: () => window.location.reload() } }),
    leave: (url) => leavePage(url),
})

export const { mayLeave, leaveUnlessUnsaved, saving, unsaved: hasUnsaved } = leaving

/** Post a step that takes the page away (another tenant or app, signing out), unless the person keeps input that is not saved. */
export async function leaveBy(url: string, data: Record<string, string | number> = {}): Promise<void> {
    if (await mayLeave()) {
        // The person agreed already: the post must not ask again.
        saving(() => inertia.post(url, data))
    }
}

/** Ask before a link, the back button, a reload or a closed tab takes input that is not saved. */
export function guardUnsavedInput(router: Router): void {
    router.on('before', (event) => {
        const { visit } = event.detail

        if (!leaving.allowVisit(visit, () => router.visit(visit.url, visit as Parameters<Router['visit']>[1]))) {
            event.preventDefault()
        }
    })

    // Inertia loads the page anew for new assets and another tenant.
    router.on('location', (event) => {
        if (!leaving.unsaved()) {
            return
        }

        event.preventDefault()
        // A poll that met new assets is no reason to interrupt the person.
        if (!hasBackgroundVisit()) {
            leaveUnlessUnsaved(null, event.detail.versionChange ? 'version' : 'tenant')
        }
    })

    window.addEventListener('beforeunload', leaving.onBeforeUnload)
    window.addEventListener('popstate', leaving.onHistoryStep, true)
}
