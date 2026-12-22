import { createContext, createElement, useContext, useMemo, useState, type ReactNode } from 'react'
import { reactivity } from '../core/reactivity'

/** The client state of a page's chrome: the open tab, the tabs a refused save marked, and whether it failed. */
export interface PageChromeState {
    /** The key of the open tab. */
    currentTab: string
    errorTabs: string[]
    saveFailed: boolean
    /** The page is the outermost page of a modal (takes the modal chrome). */
    isModal: boolean
    /** The page sits inside another page (a list in a tab). */
    isNestedPage: boolean
    selectTab(tab: string): void
    /** How the tab bar and panels of this chrome point at each other; stable while the chrome lives. */
    wiring: TabWiring
}

export const PageChromeContext = createContext<PageChromeState | null>(null)

/** The chrome of the page for everything below; the provider keeps one tab wiring for its lifetime. */
export function PageChromeProvider({ value, children }: { value: Omit<PageChromeState, 'wiring'>; children?: ReactNode }) {
    const [wiring] = useState(createTabWiring)
    const chrome = useMemo(() => ({ ...value, wiring }), [value, wiring])

    return createElement(PageChromeContext.Provider, { value: chrome }, children)
}

export function usePageChrome(): PageChromeState | null {
    return useContext(PageChromeContext)
}

/** A tab state for chrome rendered outside any page. */
export function useStandalonePageChrome(): PageChromeState {
    const [currentTab, selectTab] = useState('')
    const [wiring] = useState(createTabWiring)

    return useMemo(() => ({ currentTab, errorTabs: [], saveFailed: false, isModal: false, isNestedPage: false, selectTab, wiring }), [currentTab, wiring])
}

/** How the tab bar and panels of one page point at each other, kept per chrome so two forms never share an id. */
export interface TabWiring {
    /** The id of the tab of `key` in the bar. */
    tabId(key: string): string
    /** The id of the panel of `key`. */
    panelId(key: string): string
    /** The keys the bar shows as tabs; a link that leads away is none. */
    tabs: KeyRegister
    /** The keys of the panels on screen. */
    panels: KeyRegister
}

export interface KeyRegister {
    /** Read it with `useWatched()`. */
    readonly keys: readonly string[]
    add(key: string): void
    remove(key: string): void
    /** Exactly these keys, nothing else. */
    replace(keys: readonly string[]): void
}

function createKeyRegister(): KeyRegister {
    const keys = reactivity.cell<readonly string[]>([])

    return {
        get keys() {
            return keys.value
        },
        add: (key) => {
            if (!keys.value.includes(key)) {
                keys.value = [...keys.value, key]
            }
        },
        remove: (key) => {
            if (keys.value.includes(key)) {
                keys.value = keys.value.filter((known) => known !== key)
            }
        },
        replace: (next) => {
            if (next.join('\n') !== keys.value.join('\n')) {
                keys.value = next
            }
        },
    }
}

let pageCount = 0

function createTabWiring(): TabWiring {
    const prefix = `noerd-tabs-${++pageCount}`
    const part = (key: string): string => key.replace(/[^\w-]/g, '_')

    return {
        tabId: (key) => `${prefix}-tab-${part(key)}`,
        panelId: (key) => `${prefix}-panel-${part(key)}`,
        tabs: createKeyRegister(),
        panels: createKeyRegister(),
    }
}
