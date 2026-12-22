import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, waitFor } from '@testing-library/react'
import { reactivity } from '../core/reactivity'
import type { FramePage } from '../core/frames'
import type { FrameSurface } from '../hooks/useSurface'

vi.mock('@inertiajs/react', () => ({ router: { visit: vi.fn(), on: () => () => {} }, http: { getClient: () => ({ request: vi.fn() }) } }))

const { default: FrameView } = await import('../components/FrameView')
const { pages } = await import('../runtime/registry')

afterEach(() => cleanup())

function frame(first: FramePage) {
    const page = reactivity.cell<FramePage | null>(first)
    const surface = {
        kind: 'modal',
        get page() {
            return page.value
        },
        children: new Set(),
    } as unknown as FrameSurface

    return { surface, show: (next: unknown) => act(() => void (page.value = next as FramePage)) }
}

describe('the page of a frame', () => {
    it('never hands the props of another kind of page to the page before', async () => {
        pages.register('zz/List', ({ list }: { list: { rows: string[] } }) => <p>{list.rows.join(',')}</p>)
        pages.register('zz/Detail', ({ detail }: { detail: { name: string } }) => <p>{detail.name}</p>)
        const { surface, show } = frame({ component: 'zz/List', url: '/zz', props: { list: { rows: ['a'] } } } as unknown as FramePage)
        const view = render(<FrameView surface={surface} />)
        await waitFor(() => expect(view.container.textContent).toBe('a'))

        show({ component: 'zz/Detail', url: '/zz/1', props: { detail: { name: 'Ada' } } })

        await waitFor(() => expect(view.container.textContent).toBe('Ada'))
    })

    it('shows a notice in place of a page that fails, and the next page again', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => {})
        const reported = vi.spyOn(globalThis, 'reportError').mockImplementation(() => {})
        pages.register('zz/Broken', () => {
            throw new Error('broken')
        })
        pages.register('zz/Fine', () => <p>fine</p>)
        const { surface, show } = frame({ component: 'zz/Broken', url: '/zz/broken', props: {} } as unknown as FramePage)
        const view = render(<FrameView surface={surface} />)

        await waitFor(() => expect(view.container.querySelector('[data-noerd-page-error]')).not.toBeNull())
        expect(reported).toHaveBeenCalled()

        show({ component: 'zz/Fine', url: '/zz/fine', props: {} })
        await waitFor(() => expect(view.container.textContent).toBe('fine'))
    })

    it('shows the notice when the file of a page cannot be loaded', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => {})
        vi.spyOn(globalThis, 'reportError').mockImplementation(() => {})
        pages.registerGlob({ '/zz/pages/Gone.tsx': () => Promise.reject(new Error('old chunk')) }, { prefix: 'zz' })
        const view = render(<FrameView surface={frame({ component: 'zz/Gone', url: '/zz/gone', props: {} } as unknown as FramePage).surface} />)

        await waitFor(() => expect(view.container.querySelector('[data-noerd-page-error]')).not.toBeNull())
    })
})
