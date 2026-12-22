import { beforeEach, describe, expect, it } from 'vitest'
import { handleResize, seedShell, shell } from '../hooks/useShell'

/*
 | The app bar switch of the installation (noerd.sidebar.hide_app_bar): hidden,
 | it stays hidden, whatever the session remembered.
 */
function resetShell(): void {
    Object.assign(shell, {
        isDesktop: true,
        showSidebar: true,
        showAppbar: true,
        appbarEnabled: true,
        desktopSidebar: true,
        desktopAppbar: true,
        seeded: false,
    })
}

function setViewport(width: number): void {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: width })
}

describe('the app bar', () => {
    beforeEach(() => {
        resetShell()
        setViewport(1280)
    })

    it('shows by default', () => {
        seedShell({ showSidebar: true, showAppbar: true })

        expect(shell.appbarEnabled).toBe(true)
        expect(shell.showAppbar).toBe(true)
    })

    it('stays hidden when the installation turns it off', () => {
        seedShell({ showSidebar: true, showAppbar: true, appBarEnabled: false })

        expect(shell.appbarEnabled).toBe(false)
        expect(shell.showAppbar).toBe(false)
    })

    it('does not come back when the viewport grows to desktop again', () => {
        seedShell({ showSidebar: true, showAppbar: true, appBarEnabled: false })

        setViewport(600)
        handleResize()
        setViewport(1280)
        handleResize()

        expect(shell.showAppbar).toBe(false)
    })
})
