import { webAddress } from './address'
import { mergeFramePage, type FrameKind, type FramePage } from './frames'
import type { Host } from './host'
import { reactivity } from './reactivity'
import type { RequestFrame } from './requests'
import type { ServerValues } from './types/values'

/** Where a page is shown: the browser page, a modal or embedded; a page asks its surface without caring which. */
export interface Link {
    url: string
    /** Show the target above this page instead of leaving it. */
    modal?: boolean
    newTab?: boolean
}

/** A row a picker hands back: its id, the record as the API reads it and the title the list shows. */
export interface PickedRow {
    id: string
    values: ServerValues
    title?: string | null
}

export interface OpenOptions {
    size?: 'default' | 'narrow'
    /** The opened page is a list to pick from: called with the chosen row. */
    onSelect?: ((row: PickedRow) => void) | undefined
    /** The opened page is a list to pick several from (`?select=many`): called with the ticked ids and their rows. */
    onSelectMany?: ((ids: string[], rows: PickedRow[]) => void) | undefined
    /** The ids ticked when the list opened to pick several shows (the records already chosen). */
    selected?: (string | number)[]
    /** Called once the opened page closed. */
    onClose?: () => void
}

export interface Surface {
    kind: 'page' | FrameKind
    /** The address shown. */
    readonly url: string
    /** The address asked for last, shown or still loading: the next step builds on it. */
    asked(): string
    /** Whether another state of the page is on its way; no re-render follows it. */
    readonly loading: boolean
    parent: Surface | null
    /** Show another URL of this page (a list sorted differently, the next page); false when it could not be loaded. */
    /** `headers` reach a browser page only; a frame keeps no state on the server. */
    visit(url: string, options?: { only?: string[]; headers?: Record<string, string> }): Promise<boolean>
    /**
     * Read the props again; false when they could not be read.
     * In the background (a poll) it never interrupts what the person started and is skipped while that loads.
     */
    reload(options?: { only?: string[]; background?: boolean }): Promise<boolean>
    /** Follow a link the server resolved. */
    follow(link: Link | null | undefined, options?: OpenOptions): void
    /** Leave: a modal closes, a browser page goes to `fallback`. */
    close(fallback?: string | null): void
    /** Something was written here: everything beneath shows the new data. */
    changed(): Promise<void>
    /** The chosen row of a list opened to pick from; null when it was not. */
    select: ((row: PickedRow) => void) | null
    /** The ticked rows of a list opened to pick several; null when it was not. */
    selectMany: ((ids: string[], rows: PickedRow[]) => void) | null
    /** The ids a list opened to pick several starts with ticked. */
    preselected?: string[] | undefined
    /** Embedded pages inside this one. */
    children: Set<Surface>
    /** A form shown here leaves out its actions, tiles and embedded tabs: the page around it brings them. */
    fieldsOnly?: boolean
    /** Whether the form shown here holds input that is not saved; set by the mounted form alone. */
    unsaved?: (() => boolean) | undefined
    /** Whether something else on the page does (`useUnsaved()`). */
    guards?: Set<() => boolean>
    /** The record shown here was deleted: the page around it decides what follows. Absent: the surface closes. */
    removed?: (() => Promise<void>) | undefined
    /** The parts drawn here whose files are still loading. */
    awaited?: Set<object>
}

export interface FrameSurface extends Surface {
    readonly page: FramePage | null
    /** The status the page could not be loaded with. */
    readonly failed: number | null
    load(url: string): Promise<boolean>
    /** Whether the page was drawn once; set by its view. */
    drawn?: boolean
}

export interface FrameHooks {
    onClose?: () => void
    onUrl?: (url: string) => void
    select?: Surface['select'] | undefined
    selectMany?: Surface['selectMany'] | undefined
    preselected?: string[] | undefined
    fieldsOnly?: boolean
    removed?: Surface['removed'] | undefined
}

export type Opener = (url: string, opener: Surface, options: OpenOptions) => void

export interface SurfaceServices {
    host: Host
    requestFrame: RequestFrame
    /** The browser page has to load anew (new assets, another tenant); null: the address it shows. */
    leave(url: string | null, reason: 'version' | 'tenant'): void
    sessionEnded(): void
}

export interface Surfaces {
    /** The modal stack registers how a page opens above another. */
    setOpener(handler: Opener): void
    createPageSurface(): Surface
    createFrameSurface(kind: FrameKind, parent: Surface, hooks?: FrameHooks): FrameSurface
}

/** Whether a frame shows all it starts with: its page, the files of its parts and the pages embedded in it. */
export function isFullyDrawn(surface: FrameSurface): boolean {
    // A page that failed shows its notice; one in a closed tab was never asked for.
    if (surface.failed !== null || surface.asked() === '') {
        return true
    }

    return !!surface.drawn && !surface.awaited?.size && [...surface.children].every((child) => isFullyDrawn(child as FrameSurface))
}

async function changed(surface: Surface): Promise<void> {
    const reloads: Promise<boolean>[] = []
    let below: Surface | null = surface

    // Every page beneath reads again, with the pages embedded in it that are not on the way down.
    for (let current = surface.parent; current; below = current, current = current.parent) {
        reloads.push(current.reload())
        for (const child of current.children) {
            if (child !== below) {
                reloads.push(child.reload())
            }
        }
    }

    await Promise.allSettled(reloads)
}

export function createSurfaces(services: SurfaceServices): Surfaces {
    const { host } = services
    let opener: Opener = () => undefined

    function follow(surface: Surface, link: Link | null | undefined, options: OpenOptions = {}): void {
        if (!link?.url) {
            return
        }
        if (link.newTab) {
            const target = webAddress(link.url)

            if (target !== null) {
                window.open(target, '_blank', 'noopener')
            }
        } else if (link.modal) {
            opener(link.url, surface, options)
        } else {
            host.visit(link.url)
        }
    }

    /** The browser page: visits and reloads are Inertia's. */
    function createPageSurface(): Surface {
        const page = host.page()
        const loading = reactivity.cell(false)
        let asked: string | null = null

        const visit = (url: string, options: { only?: string[]; headers?: Record<string, string> } = {}, preserveUrl = false): Promise<boolean> =>
            new Promise((resolve) => {
                let loaded = false
                asked = url
                loading.value = true
                host.visit(url, {
                    only: options.only ?? [],
                    ...(options.headers ? { headers: options.headers } : {}),
                    preserveState: true,
                    preserveScroll: true,
                    // No history entry and no `navigate` event: the modals above stay open.
                    replace: true,
                    preserveUrl,
                    onSuccess: () => {
                        loaded = true
                    },
                    onFinish: () => {
                        // A visit that interrupted this one is still under way.
                        if (asked === url) {
                            asked = null
                            loading.value = false
                        }
                        resolve(loaded)
                    },
                })
            })

        const reloadInBackground = (only: string[] = []): Promise<boolean> =>
            new Promise((resolve) => {
                if (loading.value) {
                    resolve(true)

                    return
                }

                let loaded = false
                host.visit(page.url, {
                    only,
                    preserveState: true,
                    preserveScroll: true,
                    replace: true,
                    preserveUrl: true,
                    background: true,
                    onSuccess: () => {
                        loaded = true
                    },
                    onFinish: () => resolve(loaded),
                })
            })

        const surface: Surface = {
            kind: 'page',
            get url() {
                return page.url
            },
            asked: () => asked ?? page.url,
            get loading() {
                return loading.value
            },
            parent: null,
            visit: (url, options) => visit(url, options),
            // The address bar may name a modal above: reload the page beneath and leave the address alone.
            reload: (options) => (options?.background ? reloadInBackground(options.only) : visit(asked ?? page.url, options, asked === null || asked === page.url)),
            follow: (link, options) => follow(surface, link, options),
            close: (fallback) => {
                if (fallback) {
                    host.visit(fallback)
                }
            },
            changed: () => Promise.resolve(),
            select: null,
            selectMany: null,
            children: new Set(),
        }

        return surface
    }

    /** A page in a frame: its page object is fetched and kept here. */
    function createFrameSurface(kind: FrameKind, parent: Surface, hooks: FrameHooks = {}): FrameSurface {
        const page = reactivity.cell<FramePage | null>(null)
        const loading = reactivity.cell(false)
        const failed = reactivity.cell<number | null>(null)
        let current = ''
        let asked: string | null = null
        let sequence = 0

        async function request(url: string, only?: string[], background = false): Promise<boolean> {
            const ticket = ++sequence
            asked = url
            loading.value = true

            try {
                const partial = only && only.length > 0 && page.value ? { only, component: page.value.component } : undefined
                const outcome = await services.requestFrame(url, kind, partial)

                // A newer request overtook this one: its answer counts.
                if (ticket !== sequence) {
                    return true
                }
                if (outcome.type === 'expired') {
                    services.sessionEnded()

                    return false
                }
                if (outcome.type === 'leave') {
                    // A poll never takes the page away from the person.
                    if (!background) {
                        services.leave(outcome.url, outcome.reason)
                    }

                    return false
                }

                // The form of another page says nothing about this one.
                if (page.value?.component !== outcome.page.component) {
                    surface.unsaved = undefined
                }

                page.value = mergeFramePage(page.value, outcome.page, !!partial)
                failed.value = null
                if (current !== url) {
                    current = url
                    hooks.onUrl?.(url)
                }

                return true
            } catch (error) {
                if (ticket === sequence) {
                    failed.value = (error as { status?: number }).status ?? 0
                }

                return false
            } finally {
                if (ticket === sequence) {
                    asked = null
                    loading.value = false
                }
            }
        }

        const surface: FrameSurface = {
            kind,
            get url() {
                return page.value?.url ?? current
            },
            asked: () => asked ?? page.value?.url ?? current,
            get loading() {
                return loading.value
            },
            parent,
            get page() {
                return page.value
            },
            get failed() {
                return failed.value
            },
            load: (url) => request(url),
            visit: (url, options) => request(url, options?.only),
            // A request started later overtakes a background one; while one loads the background waits.
            reload: async (options) => current === '' || (!!options?.background && loading.value) || request(asked ?? current, options?.only, options?.background),
            follow: (link, options) => follow(surface, link, options),
            close: () => hooks.onClose?.(),
            changed: () => changed(surface),
            select: hooks.select ?? null,
            selectMany: hooks.selectMany ?? null,
            preselected: hooks.preselected ?? [],
            children: new Set(),
            awaited: new Set(),
            fieldsOnly: hooks.fieldsOnly ?? false,
            removed: hooks.removed,
        }

        return surface
    }

    return {
        setOpener: (handler) => {
            opener = handler
        },
        createPageSurface,
        createFrameSurface,
    }
}
