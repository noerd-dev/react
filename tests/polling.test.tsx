import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import type { ListData } from '../components/list/types'
import type { Surface } from '../hooks/useSurface'

vi.mock('@inertiajs/react', () => ({
    Head: () => null,
    Link: 'a',
    router: { visit: vi.fn(), on: () => () => {} },
    usePage: () => ({ props: {}, url: '/' }),
    http: { getClient: () => ({ request: vi.fn() }) },
}))

const { usePolling } = await import('../hooks/usePolling')
const { default: NoerdList } = await import('../components/list/NoerdList')
const { SurfaceProvider } = await import('../hooks/useSurface')

/* `usePolling()` and `poll:` of a list: read again on a timer, never while the tab is hidden. */

let hidden = false

beforeEach(() => {
    vi.useFakeTimers()
    hidden = false
    vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => (hidden ? 'hidden' : 'visible'))
})

afterEach(() => {
    cleanup()
    vi.useRealTimers()
    vi.restoreAllMocks()
})

const tick = (seconds: number) => act(async () => void (await vi.advanceTimersByTimeAsync(seconds * 1000)))

describe('usePolling', () => {
    it('runs the task every few seconds while the tab is visible', async () => {
        const task = vi.fn()
        renderHook(() => usePolling(task, 5))

        await tick(5)
        expect(task).toHaveBeenCalledTimes(1)

        hidden = true
        await tick(5)
        expect(task).toHaveBeenCalledTimes(1)

        hidden = false
        await tick(5)
        expect(task).toHaveBeenCalledTimes(2)
    })

    it('waits while it is not active, and polls nothing without seconds', async () => {
        const task = vi.fn()
        let active = false
        renderHook(() => usePolling(task, 5, () => active))
        const idle = vi.fn()
        renderHook(() => usePolling(idle, null))

        await tick(5)
        expect(task).not.toHaveBeenCalled()

        active = true
        await tick(5)
        expect(task).toHaveBeenCalledOnce()
        expect(idle).not.toHaveBeenCalled()
    })

    it('skips a tick while the last run is still going', async () => {
        let finish: () => void = () => {}
        const task = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)))
        renderHook(() => usePolling(task, 5))

        await tick(10)
        expect(task).toHaveBeenCalledOnce()

        await act(async () => finish())
        await tick(5)
        expect(task).toHaveBeenCalledTimes(2)
    })

    it.each([
        ['answers false, as a reload that could not read does', async (failing: boolean) => !failing],
        [
            'throws',
            async (failing: boolean) => {
                if (failing) {
                    throw new Error('offline')
                }
            },
        ],
    ])('waits longer after every run that %s and returns to its pace after one that succeeds', async (_, run) => {
        let failing = true
        const task = vi.fn(() => run(failing))
        renderHook(() => usePolling(task, 5))

        await tick(5)
        expect(task).toHaveBeenCalledTimes(1)

        await tick(5)
        expect(task).toHaveBeenCalledTimes(1)
        await tick(5)
        expect(task).toHaveBeenCalledTimes(2)

        await tick(15)
        expect(task).toHaveBeenCalledTimes(2)
        failing = false
        await tick(5)
        expect(task).toHaveBeenCalledTimes(3)

        await tick(5)
        expect(task).toHaveBeenCalledTimes(4)
    })

    it('stops once the component is gone', async () => {
        const task = vi.fn()
        const { unmount } = renderHook(() => usePolling(task, 5))

        unmount()
        await tick(10)
        expect(task).not.toHaveBeenCalled()
    })
})

describe('a list with poll', () => {
    function fakeSurface() {
        return {
            kind: 'page',
            url: '/things',
            loading: false,
            children: new Set(),
            visit: vi.fn(async () => true),
            reload: vi.fn(async () => true),
            changed: vi.fn(async () => {}),
            follow: vi.fn(),
            close: vi.fn(),
            select: null,
            selectMany: null,
        } as unknown as Surface
    }

    function listData(poll: number | null): ListData {
        return { listId: 'zz', title: 'Things', columns: [], rows: [], multiSelect: false, header: null, summary: null, poll } as unknown as ListData
    }

    const on = (surface: Surface, children: ReactNode) => <SurfaceProvider surface={surface}>{children}</SurfaceProvider>

    it('reads its rows again every so many seconds', async () => {
        const surface = fakeSurface()
        render(on(surface, <NoerdList list={listData(15)} />))

        await tick(14)
        expect(surface.reload).not.toHaveBeenCalled()

        await tick(1)
        expect(surface.reload).toHaveBeenCalledWith({ only: ['list'], background: true })
    })

    it('reads them once without poll', async () => {
        const surface = fakeSurface()
        render(on(surface, <NoerdList list={listData(null)} />))

        await tick(60)
        expect(surface.reload).not.toHaveBeenCalled()
    })
})
