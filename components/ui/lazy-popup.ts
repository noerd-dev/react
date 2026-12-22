import { useSyncExternalStore, type ComponentType, type FocusEvent, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react'

/** The UI library's half of a popup, loaded when first needed, so the top bar's menu keeps the library out of every page's bundle. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface LazyPopup<P = any> {
    /** The loaded component, null until it arrived. */
    readonly component: ComponentType<P> | null
    /** The chunk could not be loaded (offline, a stale deployment); the next request tries again. */
    readonly failed: boolean
    subscribe(listener: () => void): () => void
    load(): Promise<void>
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function lazyPopup<P = any>(loader: () => Promise<{ default: ComponentType<P> }>): LazyPopup<P> {
    let component: ComponentType<P> | null = null
    let failed = false
    let request: Promise<void> | null = null
    const listeners = new Set<() => void>()
    const notify = (): void => listeners.forEach((listener) => listener())

    return {
        get component() {
            return component
        },
        get failed() {
            return failed
        },
        subscribe(listener) {
            listeners.add(listener)

            return () => void listeners.delete(listener)
        },
        load(): Promise<void> {
            request ??= loader().then(
                (module) => {
                    failed = false
                    component = module.default
                    notify()
                },
                () => {
                    failed = true
                    request = null
                    notify()
                },
            )

            return request
        },
    }
}

/** The loaded half of a popup, re-rendering once it arrived. */
export function useLoadedPopup<P>(popup: LazyPopup<P>): ComponentType<P> | null {
    return useSyncExternalStore(
        popup.subscribe,
        () => popup.component,
        () => popup.component,
    )
}

/** The action menu's library half (Menu). */
export const actionMenuPopup = lazyPopup(() => import('./ActionMenuPopup'))

/** The choice menu's library half (Combobox with its search field in the popup). */
export const choiceMenuPopup = lazyPopup(() => import('./ChoiceMenuPopup'))

/** The popover's library half (Popover): a panel of the caller's own content — a filter form, a date picker. */
export const popoverPopup = lazyPopup(() => import('./PopoverPopup'))

/** The searchable choice's library half (Combobox). */
export const choiceCombobox = lazyPopup(() => import('./ChoiceCombobox'))

/** The multiple choice's library half (Combobox with chips), shared with ChoiceCombobox's combobox code. */
export const choiceMultipleCombobox = lazyPopup(() => import('./ChoiceMultipleCombobox'))

/** Loads the half once the browser has nothing else to do, so the first press opens the popup at once. */
export function loadWhenIdle(popup: LazyPopup): void {
    if (typeof window === 'undefined' || popup.component) {
        return
    }

    const idle = (window as Window & { requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number }).requestIdleCallback
    if (typeof idle === 'function') {
        idle(() => void popup.load(), { timeout: 3000 })
    } else {
        setTimeout(() => void popup.load(), 1500)
    }
}

/** How a person asked the popup to open: by keyboard (focus goes to the first entry) or with a pointer. */
export type OpenIntent = 'keyboard' | 'pointer'

/** The props of the stand-in trigger: pointing at it loads the half, a press also asks to open it. */
export function standInTriggerProps(haspopup: 'menu' | 'listbox' | 'dialog', request: (intent: OpenIntent | null) => void): Record<string, unknown> {
    return {
        type: 'button',
        'aria-haspopup': haspopup,
        'aria-expanded': 'false',
        'data-noerd-popup-trigger': 'loading',
        onPointerEnter: () => request(null),
        onFocus: (_event: FocusEvent) => request(null),
        onClick: (event: MouseEvent) => request(event.detail === 0 ? 'keyboard' : 'pointer'),
        onKeyDown: (event: KeyboardEvent) => {
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                request('keyboard')
            }
        },
    }
}

/** The `trigger` render prop of a popup: its open state and the props to bind to the element that opens it. */
export type PopupTrigger = (scope: { open: boolean; props: Record<string, unknown> }) => ReactNode

/** Renders only the `trigger` until the library's half has loaded. */
export function PopupStandIn({ triggerProps, trigger }: { triggerProps: Record<string, unknown>; trigger?: PopupTrigger }): ReactNode {
    return trigger?.({ open: false, props: triggerProps }) ?? null
}
