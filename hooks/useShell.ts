import { useView } from '../runtime/host'
import { reactivity } from '../core/reactivity'

/** One shared shell state, so the layout, sidebar, app bar and top bar read and write the same. */
const DESKTOP_BREAKPOINT = 1024

function viewportIsDesktop(): boolean {
    return typeof window === 'undefined' ? true : window.innerWidth >= DESKTOP_BREAKPOINT
}

export const shell = reactivity.object({
    isDesktop: viewportIsDesktop(),
    showSidebar: true,
    showAppbar: true,
    /** Whether the installation offers the app bar at all (not when noerd.sidebar.hide_app_bar). */
    appbarEnabled: true,
    /** The desktop layout, restored when the viewport grows back to desktop. */
    desktopSidebar: true,
    desktopAppbar: true,
    seeded: false,
})

export type ShellState = typeof shell

/** Seed from the session once per page load; on mobile both columns start hidden. */
export function seedShell(state: { showSidebar?: boolean; showAppbar?: boolean; appBarEnabled?: boolean }): void {
    if (shell.seeded) {
        return
    }

    shell.isDesktop = viewportIsDesktop()
    shell.appbarEnabled = state.appBarEnabled ?? true
    shell.desktopSidebar = state.showSidebar ?? true
    shell.desktopAppbar = shell.appbarEnabled && (state.showAppbar ?? true)
    shell.showSidebar = shell.isDesktop ? shell.desktopSidebar : false
    shell.showAppbar = shell.isDesktop ? shell.desktopAppbar : false
    shell.seeded = true
}

/** For a layout without the sidebar of the backend: its arrangement stays as the person left it. */
export function followViewport(): void {
    shell.isDesktop = viewportIsDesktop()
}

export function handleResize(): void {
    const desktop = viewportIsDesktop()

    if (desktop === shell.isDesktop) {
        return
    }

    shell.isDesktop = desktop

    if (desktop) {
        shell.showSidebar = shell.desktopSidebar
        shell.showAppbar = shell.desktopAppbar
    } else {
        shell.desktopSidebar = shell.showSidebar
        shell.desktopAppbar = shell.showAppbar
        shell.showSidebar = false
        shell.showAppbar = false
    }
}

/** On mobile the navigation is hidden again after every page change. */
export function closeMobileNavigation(): void {
    if (!shell.isDesktop) {
        shell.showSidebar = false
        shell.showAppbar = false
    }
}

export function closeSidebarOnMobile(): void {
    if (!shell.isDesktop) {
        shell.showSidebar = false
    }
}

/** The left offset of the main column and the top bar for a shell state, '' on mobile. */
export function shellOffset(state: ShellState, hasNavigation: boolean): string {
    if (!state.isDesktop) {
        return ''
    }

    if (hasNavigation) {
        if (state.showSidebar) {
            return state.showAppbar ? 'var(--sidebar-total-width)' : 'var(--sidebar-nav-width)'
        }

        return state.showAppbar ? 'var(--sidebar-apps-width)' : ''
    }

    return state.showAppbar ? 'var(--sidebar-apps-width)' : ''
}

export function setRootCssVar(name: string, value: string): void {
    if (typeof document !== 'undefined') {
        document.documentElement.style.setProperty(name, value)
    }
}

/** The shell state; the component re-renders when it changes. */
export function useShell(): ShellState {
    return useView(shell)
}
