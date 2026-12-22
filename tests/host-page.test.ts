import { router, type usePage } from '@inertiajs/react'
import { describe, expect, it, vi } from 'vitest'
import { host, setCurrentPage } from '../runtime/host'

vi.mock('@inertiajs/react', () => {
    const listeners: Record<string, ((event: unknown) => void)[]> = {}

    return {
        http: { getClient: () => ({ request: vi.fn() }) },
        router: {
            visit: vi.fn(),
            on: vi.fn((name: string, listener: (event: unknown) => void) => (listeners[name] ??= []).push(listener)),
            fire: (name: string, detail: unknown) => (listeners[name] ?? []).forEach((listener) => listener({ detail })),
        },
    }
})

type Page = ReturnType<typeof usePage>

describe('host.page()', () => {
    it('names the page shown now, also when it was read before a visit', () => {
        setCurrentPage({ component: 'noerd/Apps', url: '/noerd/apps', props: {}, version: 'a' } as unknown as Page)
        const page = host.page()

        setCurrentPage({ component: 'noerd/NoerdUsersList', url: '/noerd/setup/users', props: {}, version: 'b' } as unknown as Page)

        expect(page.url).toBe('/noerd/setup/users')
        expect(page.version).toBe('b')
    })
})

describe('host.visit() in the background', () => {
    it('visits async and gives way to the next visit of the person', () => {
        const cancel = vi.fn()
        const finished = vi.fn()
        const fire = (router as unknown as { fire: (name: string, detail: unknown) => void }).fire

        host.visit('/customers', { only: ['list'], background: true, onFinish: finished })
        const options = vi.mocked(router.visit).mock.calls[0][1] as { async: boolean; background?: boolean; onCancelToken: (token: { cancel: () => void }) => void }
        options.onCancelToken({ cancel })

        expect(options.async).toBe(true)
        expect(options.background).toBeUndefined()

        fire('before', { visit: { async: true } })
        expect(cancel).not.toHaveBeenCalled()

        fire('before', { visit: { async: false } })
        expect(cancel).toHaveBeenCalledOnce()

        ;(options as unknown as { onFinish: () => void }).onFinish()
        expect(finished).toHaveBeenCalledOnce()
    })
})
