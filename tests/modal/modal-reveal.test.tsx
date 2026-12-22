import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render } from '@testing-library/react'
import { lazy, Suspense } from 'react'
import { createModalStack } from '../../core/modal-stack'
import { createSurfaces, type Surface } from '../../core/surface'

const requestFrame = vi.fn()

vi.mock('@inertiajs/react', () => ({ router: { visit: vi.fn(), on: () => () => {} }, usePage: () => ({ props: {} }), http: { getClient: () => ({ request: vi.fn() }) } }))
vi.mock('../../runtime/transport', () => ({ requestFrame: (...request: unknown[]) => requestFrame(...request), leave: vi.fn() }))

const { default: FrameView } = await import('../../components/FrameView')
const { default: EmbeddedPage } = await import('../../components/EmbeddedPage')
const { default: PartLoading } = await import('../../components/PartLoading')
const { pages } = await import('../../runtime/registry')

const { createFrameSurface } = createSurfaces({ host: {} as never, requestFrame: ((...request: unknown[]) => requestFrame(...request)) as never, leave: vi.fn(), sessionEnded: vi.fn() })
const opener = { kind: 'page', children: new Set() } as unknown as Surface

const page = (component: string) => ({ type: 'page', page: { component, url: `/${component}`, props: {}, version: null } })
/** In small steps: React draws at the end of each `act()`. */
async function wait(time: number): Promise<void> {
    for (let passed = 0; passed < time; passed += 10) {
        await act(async () => void (await vi.advanceTimersByTimeAsync(10)))
    }
}

beforeEach(() => void vi.useFakeTimers())
afterEach(() => {
    cleanup()
    vi.useRealTimers()
    requestFrame.mockReset()
})

async function openAndDraw() {
    const stack = createModalStack({ createFrameSurface, flash: vi.fn(), ask: vi.fn() } as never)
    const entry = (await stack.openModal('/zz', opener))!
    render(<FrameView surface={entry.surface} />)

    return { stack, modal: () => stack.modals[0]! }
}

describe('a modal shows once its page is drawn', () => {
    it('waits for the pages embedded in it, but not for one in a closed tab', async () => {
        pages.register('zz/Outer', () => (
            <>
                <EmbeddedPage url="/zz/inner" />
                <EmbeddedPage url="/zz/closed-tab" active={false} />
            </>
        ))
        pages.register('zz/Inner', () => <p>inner</p>)
        let answer!: (value: unknown) => void
        requestFrame.mockImplementation((url: string) => (url === '/zz' ? Promise.resolve(page('zz/Outer')) : new Promise((resolve) => (answer = resolve))))

        const { stack, modal } = await openAndDraw()
        await wait(200)
        expect(modal().open).toBe(false)
        expect(stack.modalLoading.value).toBe(true)

        answer(page('zz/Inner'))
        await wait(50)
        expect(modal().open).toBe(true)
        expect(stack.modalLoading.value).toBe(false)
        expect(requestFrame).toHaveBeenCalledTimes(2)
    })

    it('waits for the file of a part', async () => {
        let loaded!: (module: { default: () => null }) => void
        const Part = lazy(() => new Promise<{ default: () => null }>((resolve) => (loaded = resolve)))
        pages.register('zz/Parts', () => (
            <Suspense fallback={<PartLoading />}>
                <Part />
            </Suspense>
        ))
        requestFrame.mockResolvedValue(page('zz/Parts'))

        const { modal } = await openAndDraw()
        await wait(100)
        expect(modal().open).toBe(false)

        loaded({ default: () => null })
        await wait(390)
        expect(modal().open).toBe(true)
    })

    it('shows after half a second whatever is still missing', async () => {
        pages.register('zz/Slow', () => <EmbeddedPage url="/zz/never" />)
        requestFrame.mockImplementation((url: string) => (url === '/zz' ? Promise.resolve(page('zz/Slow')) : new Promise(() => {})))

        const { modal } = await openAndDraw()
        await wait(450)
        expect(modal().open).toBe(false)
        await wait(100)
        expect(modal().open).toBe(true)
    })

    it('does not wait for an embedded page that failed', async () => {
        pages.register('zz/Failing', () => <EmbeddedPage url="/zz/failing" />)
        requestFrame.mockImplementation((url: string) => (url === '/zz' ? Promise.resolve(page('zz/Failing')) : Promise.reject(Object.assign(new Error('failed'), { status: 500 }))))

        const { modal } = await openAndDraw()
        await wait(50)
        expect(modal().open).toBe(true)
    })

    it('stays closed when it was closed before it showed, and opens again', async () => {
        requestFrame.mockImplementation((url: string) => (url === '/zz' ? Promise.resolve(page('zz/Slow')) : new Promise(() => {})))

        const { stack, modal } = await openAndDraw()
        stack.closeModal(modal().key)
        await wait(250)
        expect(stack.modals).toHaveLength(0)
        expect(stack.modalLoading.value).toBe(false)

        expect(await stack.openModal('/zz', opener)).not.toBeNull()
    })
})
