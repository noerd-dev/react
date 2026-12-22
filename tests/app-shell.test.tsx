import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'

/* The frame of a layout of its own, like a portal beside the backend. */

vi.mock('@inertiajs/react', () => ({ usePage: () => ({ props: {} }), router: { on: () => () => undefined } }))

const { shell } = await import('../hooks/useShell')
const { default: AppShell } = await import('../components/AppShell')

afterEach(cleanup)

describe('AppShell', () => {
    it('gives the backend its navigation back when the layout is left', () => {
        Object.assign(shell, { isDesktop: true, desktopSidebar: true, desktopAppbar: true })
        const { unmount, container } = render(<AppShell page={<p>Inhalt</p>}>{({ content }) => content}</AppShell>)

        expect(container.textContent).toBe('Inhalt')
        expect([shell.showAppbar, shell.showSidebar]).toEqual([true, false])

        unmount()

        expect([shell.showAppbar, shell.showSidebar]).toEqual([true, true])
    })

    it('opens the apps above the page on a phone like a dialog', () => {
        vi.stubGlobal('innerWidth', 400)
        render(
            <AppShell page={null}>
                {({ toggleApps }) => (
                    <button type="button" onClick={toggleApps}>
                        Open
                    </button>
                )}
            </AppShell>,
        )
        const opener = screen.getByText('Open')

        opener.focus()
        act(() => opener.click())
        const dialog = screen.getByRole('dialog')

        expect(document.activeElement).toBe(dialog)
        expect(opener.closest('[data-noerd-layer]')!.hasAttribute('inert')).toBe(true)

        fireEvent.keyDown(dialog, { key: 'Escape' })

        expect(screen.queryByRole('dialog')).toBeNull()
        expect(opener.closest('[data-noerd-layer]')!.hasAttribute('inert')).toBe(false)
        expect(document.activeElement).toBe(opener)
        vi.unstubAllGlobals()
    })
})
