import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { http, router, type usePage } from '@inertiajs/react'
import type { Host } from '../core/host'
import { reactivity, type Cell, type Derived } from '../core/reactivity'

type Page = ReturnType<typeof usePage>

let currentPage: Page | null = null
const pageListeners = new Set<() => void>()

/** The Inertia page being shown; set by createNoerdApp and by every visit. */
export function setCurrentPage(page: Page): void {
    currentPage = page
    pageListeners.forEach((listener) => listener())
}

export function getCurrentPage(): Page | null {
    return currentPage
}

function subscribePage(listener: () => void): () => void {
    pageListeners.add(listener)

    return () => void pageListeners.delete(listener)
}

/** The Inertia page, outside a component too (`usePage()` of Inertia only works in one). */
export function useCurrentPage(): Page | null {
    return useSyncExternalStore(subscribePage, getCurrentPage, getCurrentPage)
}

/** The events that name a changed page; a list visited with `replace` fires no `navigate`. */
const PAGE_EVENTS = ['navigate', 'success', 'error', 'clientVisit'] as const

/** Keeps the page in step with every visit of Inertia. */
export function followPage(inertia: Pick<typeof router, 'on'>, initialPage: Page): void {
    setCurrentPage(initialPage)

    PAGE_EVENTS.forEach((name) => inertia.on(name, (event) => setCurrentPage((event as CustomEvent<{ page: Page }>).detail.page)))
}

/** The browser page as the core reads it: one object whose fields always name the page shown now. */
const livePage = {
    get url(): string {
        return currentPage?.url ?? (typeof window === 'undefined' ? '/' : window.location.pathname + window.location.search)
    },
    get version(): string | null {
        return (currentPage?.version as string | null | undefined) ?? null
    },
}

type VisitOptions = NonNullable<Parameters<typeof router.visit>[1]>
type CancelToken = { cancel: () => void }

const backgroundVisits = new Set<CancelToken>()
let watchesVisits = false

/** Whether the answer arriving now may be one of a background visit. */
export function hasBackgroundVisit(): boolean {
    return backgroundVisits.size > 0
}

/**
 * An async visit of Inertia, cancelled by the next visit that is not async: Inertia would let its older
 * answer replace the page that visit loaded.
 */
function visitInBackground(url: string, { background: _background, onFinish, ...options }: NonNullable<Parameters<Host['visit']>[1]>): void {
    if (!watchesVisits) {
        watchesVisits = true
        router.on('before', (event) => {
            if (!(event as CustomEvent<{ visit: { async?: boolean } }>).detail.visit.async) {
                backgroundVisits.forEach((token) => token.cancel())
                backgroundVisits.clear()
            }
        })
    }

    let token: CancelToken | null = null

    router.visit(url, {
        ...(options as VisitOptions),
        async: true,
        showProgress: false,
        onCancelToken: (cancelToken: CancelToken) => {
            token = cancelToken
            backgroundVisits.add(cancelToken)
        },
        onFinish: () => {
            if (token) {
                backgroundVisits.delete(token)
            }
            onFinish?.()
        },
    })
}

/** Inertia behind the core. */
export const host: Host = {
    request: async (request) => (await http.getClient().request(request as Parameters<ReturnType<typeof http.getClient>['request']>[0])) as Awaited<ReturnType<Host['request']>>,
    visit: (url, options) => {
        if (options?.background) {
            visitInBackground(url, options)
        } else if (options) {
            router.visit(url, options as VisitOptions)
        } else {
            router.visit(url)
        }
    },
    page: () => livePage,
}

/** Re-render when any state of the core changed, or only `state`, made by `useCore()` or a scope of the core. */
export function useReactive(state?: object): number {
    const read = () => reactivity.version(state)

    return useSyncExternalStore(reactivity.subscribe, read, read)
}

/** A followed list or object of the core; the component re-renders when it changes, with another object after every change. */
export function useView<T extends object>(state: T): T {
    const version = useReactive(state)

    return reactivity.view(state, version)
}

/** One value of the core; re-renders only when it is another one, so `read` answers a value, not a new object. */
export function useWatched<T>(read: () => T): T {
    return useSyncExternalStore(reactivity.subscribe, read, read)
}

/**
 * State of the core made once per component, which re-renders when it changes; its watchers end when the component goes.
 * `follows` are cells made outside whose changes count as its own.
 */
export function useCore<T>(create: () => T, follows: object[] = []): T {
    const [[state, stop, resume]] = useState(() => {
        const scoped = reactivity.scope(create)
        follows.forEach((cell) => reactivity.adopt(cell, scoped[0] as object))
        // StrictMode makes the state twice and drops one: only a mounted one watches.
        scoped[1]()

        return scoped
    })

    useEffect(() => {
        resume()

        return stop
    }, [stop, resume])
    useReactive(state as object)

    return state
}

/** Like `useCore()`, with another object after every change, so what memoises by identity sees it; never a dependency of an effect. */
export function useCoreView<T extends object>(create: () => T, follows: object[] = []): T {
    return useView(useCore(create, follows))
}

/** A value of the props the core follows: a cell kept in step with every render. */
export function usePropCell<T>(value: T): Cell<T> {
    const [cell] = useState(() => reactivity.cell(value))

    useLayoutEffect(() => {
        cell.value = value
    }, [cell, value])

    return cell
}

/** A derived value read from the latest props, for a factory of the core that takes `Derived`. */
export function usePropDerived<T>(value: T): Derived<T> {
    return usePropCell(value)
}

/** The latest value in a ref, for callbacks that outlive a render. */
export function useLatest<T>(value: T): { readonly current: T } {
    const ref = useRef(value)
    ref.current = value

    return ref
}

/** A cell of the core read as React state: `[value, set]`. */
export function useCell<T>(cell: Cell<T>): [T, (next: T) => void] {
    const value = useWatched(() => cell.value)

    return [value, (next) => void (cell.value = next)]
}
