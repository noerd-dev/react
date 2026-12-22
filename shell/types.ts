import type { Link } from '../hooks/useSurface'

export interface ShellApp {
    id: number
    name: string
    title: string
    icon: string | null
    isActive: boolean
    /** POST target that opens the app. */
    url: string
}

export interface NavigationEntry {
    key: string
    title: string
    icon: string | null
    external: boolean
    isActive: boolean
    link: Link | null
    /** The "+" next to the entry: the form of a new record. */
    create: Link | null
    /** The figure of `count:`; null while it is nothing. */
    count?: string | null
}

export interface NavigationBlock {
    key: string
    title: string
    rawTitle: string
    icon: string | null
    style: 'list' | 'buttons'
    isSubmenu: boolean
    expanded: boolean
    entries: NavigationEntry[]
    entry: NavigationEntry | null
}

export interface ShellData {
    showSidebar: boolean
    showAppbar: boolean
    /** False when the installation hides the app bar for good (noerd.sidebar.hide_app_bar). */
    appBarEnabled: boolean
    navigationWidth: string | null
    appsWidth: string | null
    homeApp: string
    selectedApp: string | null
    apps: ShellApp[]
    navigation: { blocks: NavigationBlock[]; openSubmenu: string | null } | null
    user: { initials: string; isAdmin: boolean; profileUrl: string | null; setupUrl: string | null }
    tenants: { items: Array<{ id: number; name: string }>; selectedId: number | null; currentName: string; showSearch: boolean; createUrl: string | null } | null
    quickMenu: Array<{ key: string; props: Record<string, unknown> }>
    /** Entries of the top bar itself (a bell), by the key a module registered in `api.shell`. */
    topBar?: Array<{ key: string; props: Record<string, unknown> }>
    banners: { environment: { environment: string; label: string } | null; impersonation: { userName: string; stopUrl?: string | null } | null }
    urls: { home: string; logout: string; state: string; tenant: string }
}
