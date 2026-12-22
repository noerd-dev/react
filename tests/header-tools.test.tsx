import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render } from '@testing-library/react'
import type { HeaderTool } from '../components/detail/types'
import type { Surface } from '../hooks/useSurface'

vi.mock('@inertiajs/react', () => ({
    router: { visit: vi.fn() },
    usePage: () => ({ props: {}, url: '/' }),
}))

const { default: HeaderTools } = await import('../components/ui/HeaderTools')
const { shell } = await import('../runtime/registry')
const { SurfaceProvider } = await import('../hooks/useSurface')

/*
 | The icon buttons modules add to the header of every list and form
 | (components/ui/HeaderTools.tsx): one labelled button per tool, a click
 | opens its link through the surface or saves the file it answers.
 */

afterEach(() => cleanup())

function renderTools(tools: HeaderTool[]) {
    const follow = vi.fn()
    const surface = { follow } as unknown as Surface
    const view = render(
        <SurfaceProvider surface={surface}>
            <HeaderTools tools={tools} />
        </SurfaceProvider>,
    )

    return { view, follow }
}

describe('the header tools', () => {
    it('render a labelled icon button per tool that opens its link', () => {
        const columns = { url: '/reports/columns/setup/users-list', modal: true, newTab: false }
        const { view, follow } = renderTools([
            { key: 'reports.columns', label: 'Choose columns', icon: 'columns-3', link: columns },
            { key: 'reports.share', label: 'Share report', icon: null, link: { url: '/reports/share', modal: true, newTab: false } },
        ])

        const buttons = [...view.container.querySelectorAll('[data-header-tool]')]
        expect(buttons.map((button) => button.getAttribute('aria-label'))).toEqual(['Choose columns', 'Share report'])

        fireEvent.click(buttons[0])
        expect(follow).toHaveBeenCalledWith(columns)
    })

    it('save the file of a download and stay on the page', () => {
        const saved: string[] = []
        const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
            saved.push(this.href)
        })
        const { view, follow } = renderTools([{ key: 'reports.file', label: 'Export', icon: 'download', link: { url: '/reports/file?search=a', modal: false, newTab: false }, download: true }])

        fireEvent.click(view.container.querySelector('[data-header-tool]')!)
        click.mockRestore()

        expect(saved).toEqual([`${window.location.origin}/reports/file?search=a`])
        expect(follow).not.toHaveBeenCalled()
    })

    it('draw the component a module registered, and nothing for one nobody did', () => {
        shell.register('zz.drawn', ({ text }: { text: string }) => <b data-drawn>{text}</b>)

        const { view } = renderTools([
            { key: 'zz.drawn', props: { text: 'Three filters' } },
            { key: 'zz.unknown', props: {} },
        ])

        expect(view.container.querySelector('[data-drawn]')!.textContent).toBe('Three filters')
        expect(view.container.querySelectorAll('[data-header-tool]')).toHaveLength(0)
    })

    it('render nothing without tools', () => {
        expect(renderTools([]).view.container.querySelector('[data-header-tool]')).toBeNull()
    })
})
