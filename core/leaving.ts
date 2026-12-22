/** The part of a visit of Inertia that tells whether it takes the page away. */
export interface LeavingVisit {
    url: URL | string
    method: string
    async?: boolean
    prefetch?: boolean
    preserveState?: unknown
}

export interface LeavingServices {
    /** Whether any page, modal or embedded page holds input that is not saved. */
    unsaved(): boolean
    /** The address of the browser page. */
    page(): string
    /** Whether the person agrees to lose it. */
    ask(): Promise<boolean>
    /** Tell that the page stays although it has to load anew: new assets, or another tenant. */
    keep(reason: 'version' | 'tenant'): void
    leave(url: string | null): void
}

export interface Leaving {
    unsaved(): boolean
    /** Ask before input is lost; true when nothing is lost or the person agrees. */
    mayLeave(): Promise<boolean>
    /** Whether the visit may run now; else `again` runs once the person agreed. */
    allowVisit(visit: LeavingVisit, again: () => void): boolean
    /** Run the submit of the input that is not saved: the visits it starts never ask to discard it. */
    saving<T>(submit: () => T): T
    /** Load the browser page anew, unless that would lose input. */
    leaveUnlessUnsaved(url: string | null, reason: 'version' | 'tenant'): void
    onBeforeUnload(event: Event): void
    /** The back button: the page comes back until the person agreed. */
    onHistoryStep(event: PopStateEvent): void
}

interface NavigationEntries extends EventTarget {
    currentEntry: { index: number } | null
}

/** Whether the visit may show another page: a GET that keeps the state is a step of the page itself, the server may answer any other one with another page. */
function takesThePageAway(visit: LeavingVisit): boolean {
    if (visit.async || visit.prefetch) {
        return false
    }

    return visit.method !== 'get' || !visit.preserveState
}

/** The one place that stands between input that is not saved and everything that would take it away. */
export function createLeaving(services: LeavingServices): Leaving {
    let agreed = false
    let submits = 0
    /** Coming back to the page the person is asked about, and going on once they agreed. */
    let step: 'back' | 'on' | null = null
    let leftIndex: number | null = null

    // Where the browser has no such API, a step through the history is taken for the back button.
    const navigation = typeof window === 'undefined' ? undefined : (window as unknown as { navigation?: NavigationEntries }).navigation
    navigation?.addEventListener('currententrychange', (event) => {
        leftIndex = (event as unknown as { from?: { index: number } }).from?.index ?? null
    })

    function wayBack(): number {
        const index = navigation?.currentEntry?.index

        return leftIndex === null || index === undefined || leftIndex === index ? 1 : leftIndex - index
    }

    const withoutHash = (url: string): string => url.split('#')[0] ?? ''

    async function mayLeave(): Promise<boolean> {
        return !services.unsaved() || services.ask()
    }

    return {
        unsaved: () => services.unsaved(),
        mayLeave,
        allowVisit: (visit, again) => {
            if (agreed || submits > 0 || !takesThePageAway(visit) || !services.unsaved()) {
                return true
            }

            void services.ask().then((yes) => {
                if (!yes) {
                    return
                }

                agreed = true

                try {
                    again()
                } finally {
                    agreed = false
                }
            })

            return false
        },
        saving: (submit) => {
            submits += 1

            try {
                return submit()
            } finally {
                submits -= 1
            }
        },
        leaveUnlessUnsaved: (url, reason) => {
            if (services.unsaved()) {
                services.keep(reason)
            } else {
                services.leave(url)
            }
        },
        onBeforeUnload: (event) => {
            if (services.unsaved()) {
                event.preventDefault()
            }
        },
        onHistoryStep: (event) => {
            if (step === 'on') {
                step = null

                return
            }

            const { pathname, search } = window.location

            if (step === null && (!services.unsaved() || withoutHash(services.page()) === pathname + search)) {
                return
            }

            // Inertia would show the other page at once.
            event.stopImmediatePropagation()

            if (step === 'back') {
                return
            }

            const distance = wayBack()
            step = 'back'
            window.history.go(distance)
            void services.ask().then((yes) => {
                step = yes ? 'on' : null

                if (yes) {
                    window.history.go(-distance)
                }
            })
        },
    }
}
